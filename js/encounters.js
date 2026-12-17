import {games} from './compile.js'
import {cachedRows as rows} from './storage.js'
import {esc} from './views.js'
import {badge} from './types.js'
import {remote,refreshPanels} from './packages.js'
import {loadDex} from './dex.js'

// Reaproveita apenas as tabelas conferidas da instalação, sem nova consulta.
const cache=new WeakMap()

async function ranges(d){
 const [version]=games[d.game],out=new Map()
 const index=async(name,k,lang=false)=>new Map((await rows(name)).map(r=>r.split(',')).filter(r=>!lang||r[1]==='9').map(r=>[r[0],r[k]]))
 const locations=await index('location_names',2,true),areas=await index('location_areas',1),slots=await index('encounter_slots',2)
 const names={1:'A pé',2:'Old Rod',3:'Good Rod',4:'Super Rod',5:'Surf',6:'Rock Smash',18:'Presente',19:'Ovo',20:'Encontro fixo',26:'Wailmer Pail',27:'Algas',28:'Itinerante na grama',29:'Itinerante na água',30:'Devon Scope',31:'Pesca em casas específicas',36:'Troca com personagem'}
 for(const row of await rows('encounters')){
  const [,v,a,s,p,l,h]=row.split(',')
  if(+v!==version||!names[slots.get(s)]||+l<1)continue
  const key=p+'|'+locations.get(areas.get(a))+' · '+names[slots.get(s)]
  if(!out.has(key))out.set(key,new Set())
  out.get(key).add(l===h?l:l+'–'+h)
 }
 return out
}
export async function areaView(root,game,step){
 let d
 try{d=await loadDex(game)}catch{
  if(remote){
   root.innerHTML='<p>Baixe uma vez para consultar os encontros offline.</p><div data-package="'+game+'"></div>'
   refreshPanels()
  }else root.textContent='Dados locais indisponíveis.'
  return
 }
 if(remote&&!cache.has(d))cache.set(d,ranges(d).catch(()=>new Map()))
 const levels=await cache.get(d)
 const places=step.location.name.split(/ · | \/ | — /).flatMap(part=>
  /^Routes? [\d, e]+$/.test(part)?part.match(/\d+/g).map(n=>'Route '+n):[part])
 const html=encounterTable(d,step,places,levels)
 if(!html){root.parentElement.hidden=true;return}
 root.innerHTML=html+'<small>Área agregada. Horário, subárea e requisitos podem variar. Sem taxas confirmadas.</small>'
}
const order=['A pé','Deserto','Surf','Old Rod','Good Rod','Super Rod']
function rank(method){
 const i=order.indexOf(method)
 return i<0?order.length:i
}
export function encounterTable(d,step,places,levels){
 const areas=new Map([...new Set(places)].map(place=>[place,new Map()]))
 function add(place,p,method){
  const group=areas.get(place)
  if(!group.has(p))group.set(p,new Set())
  group.get(p).add(method)
 }
 for(const p of d.list)for(const row of p.where){
  const [place,method]=row.split(' · ')
  if(areas.has(place))add(place,p,method)
 }
 for(const entry of step.encounters||[]){
  const [place,method,names]=entry.split(/ · | — /)
  if(!names)continue
  if(!areas.has(place))areas.set(place,new Map())
  for(const name of names.split(', ')){
   const p=d.list.find(x=>x.name===name)
   if(!p)continue
   const seen=areas.get(place).get(p)
   if(method==='Pesca'&&[...seen||[]].some(m=>m.endsWith(' Rod')))continue
   add(place,p,method)
  }
 }
 let html=''
 for(const [place,group] of areas){
  if(!group.size)continue
  const list=[...group].map(([p,set])=>[p,[...set].sort((a,b)=>rank(a)-rank(b))])
  list.sort((a,b)=>rank(a[1][0])-rank(b[1][0])||a[0].id-b[0].id)
  const values=(p,m)=>[...levels?.get(p.id+'|'+place+' · '+m)||[]].sort((a,b)=>parseInt(a)-parseInt(b)).join(', ')
  const show=list.some(([p,ms])=>ms.some(m=>values(p,m)))
  html+='<table class="wild"><caption>'+esc(place)+'</caption><thead><tr><th>Pokémon</th><th>Tipo</th><th>Método</th>'+(show?'<th>Nv.</th>':'')+'</tr></thead>'
  for(const [p,ms] of list){
   const span=' rowspan="'+ms.length+'"'
   html+='<tbody>'+ms.map((m,i)=>{
    const tag=/Presente|Ovo|fixo|Troca/.test(m)?'Especial':/Scope|Pail|Itinerante|Honey|específicas/.test(m)?'Condicional':''
    return '<tr>'+(i?'':'<th scope="rowgroup"'+span+'><a href="#/dex/'+d.game+'/'+p.id+'">'+esc(p.name)+'</a></th><td'+span+'>'+p.types.map(badge).join(' ')+'</td>')+
    '<td>'+esc(m)+(tag?'<small>'+tag+'</small>':'')+'</td>'+(show?'<td>'+esc(values(p,m)||'—')+'</td>':'')+'</tr>'
   }).join('')+'</tbody>'
  }
  html+='</table>'
 }
 return html
}
