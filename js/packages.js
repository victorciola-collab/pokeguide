import {keys,removeGame,sourceKey,stored} from './storage.js'
import {expected,tables} from './data-source.js'

export let remote=false
let job,epoch=0
const messages=new Map()
const button=(action,text)=>'<button class="soft" data-download="'+action+'">'+text+'</button>'
const errors={
 network:'Serviço indisponível ou conexão interrompida. Confira a rede e retome.',
 quota:'Espaço insuficiente. Libere armazenamento antes de retomar.',
 integrity:'Os dados não correspondem à revisão verificada. Pacote recusado.',
 limit:'Limite de consultas atingido. Aguarde antes de tentar novamente.'
}
export function contentBytes(local,all){
 const present=new Set(all)
 let total=local
 for(const [name,[size]] of Object.entries(tables))if(present.has(sourceKey+name))total+=size
 for(const [game,[size]] of Object.entries(expected))if(present.has('game:'+game))total+=size
 return total
}
export function updateTotal(all){
 const el=document.querySelector('#packTotal')
 if(el)el.textContent=(contentBytes(Number(el.dataset.local),all)/1048576).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+' MiB'
}
export async function refreshPanels(){
 const token=++epoch
 const panels=document.querySelectorAll('[data-package]')
 if(!remote||!panels.length)return
 try{
  const all=await keys()
  if(token!==epoch)return
  updateTotal(all)
  const missing=Object.entries(tables).reduce((n,[key,[size]])=>n+(all.includes(sourceKey+key)?0:size),0)
  for(const el of panels){
   const id=el.dataset.package
   const ready=all.includes('game:'+id),partial=all.includes('pending:'+id)
   let info=ready?'Pacote anterior mantido':partial?'Download interrompido':'Não baixado'
   if(ready&&!job){
    try{await stored(id);info='Disponível offline'}
    catch{info='Pacote inválido. Atualize para reparar.'}
    if(token!==epoch)return
   }
   const estimate=missing?(missing/1e6).toFixed(2).replace('.',',')+' MB antes da compressão':'apenas a verificação da edição'
   const status=messages.get(id)||''
   const title='<strong>Base de dados Pokémon · '+(expected[id][0]/1024).toFixed(0)+' KiB</strong><p>'+info+'</p>'
   let content
   if(job?.id===id){
    content='<p>Download em andamento</p><progress max="26" value="'+job.count+'"></progress><p role="status">'+(job.count===26?'Conferindo dados…':job.count+' de 26 fontes verificadas')+'</p>'+button('stop','Cancelar')
   }else if(job)content='<p>Aguarde o download em andamento.</p>'
   else content='<p role="status">'+status+'</p><small>Conecta à PokéAPI e, se necessário, ao GitHub para obter tabelas compartilhadas. Estimativa de rede · '+estimate+'. Até 16,15 MB compartilhados no dispositivo. A atualização usa a revisão conferida nesta versão.</small><p>'+button('get',partial?'Retomar':ready?'Atualizar':'Baixar dados deste jogo')+' '+(ready||partial?button('remove','Remover'):'')+'</p>'
   el.innerHTML=ready&&info==='Disponível offline'&&!partial&&!status&&!job?'<details><summary>Base de dados Pokémon · '+info+' · Gerenciar dados</summary>'+content+'</details>':title+content
  }
 }catch{const total=document.querySelector('#packTotal');if(total)total.textContent='indisponível';for(const el of panels)el.textContent='Armazenamento IndexedDB indisponível. Confira as permissões do navegador.'}
}
export function connectPackages(enabled,{main,render,forget,confirmAction}){
 remote=enabled
 if(!remote)return
 main.addEventListener('click',async e=>{
  const action=e.target.closest('[data-download]')?.dataset.download
  if(!action)return
  const id=e.target.closest('[data-package]').dataset.package
  if(!Object.hasOwn(expected,id))return
  function finish(text,success=false){
   job?.worker.terminate()
   job=null
   messages.set(id,text)
   if(success){forget(id);render()}
   refreshPanels()
  }
  if(action==='stop'&&job?.id===id)return finish('Cancelado. As fontes já conferidas foram mantidas.')
  if(job)return
  if(action==='remove')return confirmAction('Remover dados baixados?','Sua equipe, favoritos, notas e progresso serão mantidos. As tabelas compartilhadas saem com o último pacote.','Remover',async()=>{
   try{
    const run=()=>removeGame(id)
    if(navigator.locks)await navigator.locks.request('pokeguide-packages',run)
    else await run()
    forget(id);messages.delete(id);render()
   }catch{messages.set(id,'Não foi possível remover o pacote.');refreshPanels()}
  })
  try{
   const worker=new Worker(new URL('./download.js',import.meta.url),{type:'module'})
   job={id,worker,count:0}
   worker.onerror=()=>finish('Falha no download. '+errors.network)
   worker.onmessage=({data})=>{
    if(job?.worker!==worker)return
    if(data.error)return finish('Falha no download. '+errors[data.error])
    if(data.done)return finish('',true)
    job.count=data.count
    refreshPanels()
   }
   worker.postMessage({game:id,refresh:e.target.textContent==='Atualizar'})
   refreshPanels()
  }catch{finish(errors.network)}
 })
}
