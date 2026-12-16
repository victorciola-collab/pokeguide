import {games,compile} from './compile.js'
import {revision,tables} from './data-source.js'
import {checked,digest,read,put,access,sourceKey} from './storage.js'

// Este worker só recebe o código público da edição e a opção de atualização.
const send=status=>self.postMessage(status)
export async function request(url,limit,get=fetch){
 const r=await get(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(60000)})
 if(!r.ok)throw Error(r.status===429?'limit':'network')
 const reader=r.body.getReader(),buffer=new Uint8Array(limit)
 let pos=0
 while(true){
  const {done,value}=await reader.read()
  if(done)break
  if(pos+value.length>limit){await reader.cancel();throw Error('integrity')}
  buffer.set(value,pos)
  pos+=value.length
 }
 return pos===limit?buffer:buffer.slice(0,pos)
}
function rows(name,bytes,v,vg){
 const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)
 const result=[]
 // Filtrar antes de alocar colunas de centenas de milhares de linhas.
 const group=name==='pokemon_moves'?vg:name==='encounters'?v:null
 let start=text.indexOf('\n')+1
 while(start<text.length){
  let end=text.indexOf('\n',start)
  if(end<0)end=text.length
  const line=text.slice(start,end).trimEnd()
  if(line&&(!group||line.startsWith(group+',',line.indexOf(',')+1)))result.push(line.split(','))
  start=end+1
 }
 return result
}
async function install(game,refresh){
 if(!Object.hasOwn(games,game))throw Error('integrity')
 const [v,vg]=games[game],data={}
 await put('pending:'+game,true)
 if(refresh||await read('version:'+game)!==sourceKey){
  const bytes=await request('https://pokeapi.co/api/v2/version/'+v+'/',32768)
  const info=JSON.parse(new TextDecoder().decode(bytes))
  if(info.id!==v||info.version_group?.url!=='https://pokeapi.co/api/v2/version-group/'+vg+'/')throw Error('integrity')
  await put('version:'+game,sourceKey)
 }
 let count=1
 send({count})
 for(const [name,[size,hash]] of Object.entries(tables)){
  const key=sourceKey+name
  let bytes=await read(key)
  if(bytes?.byteLength!==size||await digest(bytes)!==hash){
   bytes=await request('https://raw.githubusercontent.com/PokeAPI/pokeapi/'+revision+'/data/v2/csv/'+name+'.csv',size)
   if(bytes.length!==size||await digest(bytes)!==hash)throw Error('integrity')
   await put(key,bytes)
  }
  data[name]=rows(name,bytes,v,vg)
  send({count:++count})
 }
 const bytes=new TextEncoder().encode(JSON.stringify(compile(game,data)))
 await checked(game,bytes)
 await access(s=>{s.put(bytes,'game:'+game);s.delete('pending:'+game)},true)
 send({done:true})
}
if(typeof document==='undefined')self.onmessage=({data})=>{
 const run=()=>install(data.game,data.refresh)
 const job=navigator.locks?navigator.locks.request('pokeguide-packages',run):run()
 job.catch(e=>send({error:e.name==='QuotaExceededError'?'quota':e.message==='integrity'?'integrity':e.message==='limit'?'limit':'network'}))
}
