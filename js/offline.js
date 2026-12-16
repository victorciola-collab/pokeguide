import {remote,refreshPanels} from './packages.js'
import {json} from './core.js'
import {forgetDex} from './dex.js'

const path=key=>'guides/'+key.replace(/^dex-/,'')+'/'+(key.startsWith('dex-')?'dex':'guide')+'.json'
function current(){
 const worker=navigator.serviceWorker?.controller
 if(!worker)throw Error('Aguarde a instalação e reabra os Ajustes.')
 const url=new URL(worker.scriptURL)
 return 'pokeguide:'+new URL('./',url).href+':build:'+url.searchParams.get('build')+':release:'+url.searchParams.get('v')+':'
}
async function cached(key){
 const name=current()+key
 return await caches.has(name)&&!!await (await caches.open(name)).match(path(key))
}
export async function packages(games){
 const root=document.querySelector('#packages')
 if(!root)return
 try{
  const sizes=await json('guides/sizes.json')
  const rows=await Promise.all(games.map(async g=>{
   const keys=[g.id,'dex-'+g.id].filter(k=>sizes[k])
   if(!remote&&!keys.length)return ''
   const controls=await Promise.all(keys.map(async k=>{
    const on=await cached(k)
    return '<div class="split package"><span>'+(k===g.id?'Guia e imagens':'Pokédex')+' · '+(sizes[k]/1024).toFixed(1).replace('.',',')+' KiB<small>'+(on?'Salvo offline':'Sem cópia local')+'</small></span><button class="soft" data-pack="'+k+'" data-ready="'+on+'">'+(on?'Remover':'Baixar')+'</button></div>'
   }))
   return '<section class="panel"><strong>'+g.title+'</strong>'+controls.join('')+(remote?'<div data-package="'+g.id+'"></div>':'')+'</section>'
  }))
  root.innerHTML=rows.join('')
  refreshPanels()
 }catch(e){root.textContent='Não foi possível verificar os pacotes. Aguarde a instalação ou reconecte-se.'}
}
export function connectOffline({main,games,loaded,notice,confirmAction}){
 main.addEventListener('click',e=>{
  const el=e.target.closest('[data-pack]')
  if(!el)return
  const k=el.dataset.pack,remove=el.dataset.ready==='true'
  async function run(){
   el.disabled=true
   try{
    if(remove){
     await caches.delete(current()+k)
     if(k.startsWith('dex-'))forgetDex(k.slice(4))
     else loaded.delete(k)
    }else{
     if(!navigator.serviceWorker.controller)throw Error()
     await json(path(k))
    }
    if(!!await cached(k)===remove)throw Error()
    notice(remove?'Cópia removida. Progresso mantido.':'Pacote disponível offline.')
   }catch{notice('Falha ao alterar o pacote. Confira a conexão e o espaço livre.')}
   finally{await packages(games)}
  }
  if(remove)confirmAction('Remover cópia offline?','O progresso, a equipe e as notas serão mantidos. Abrir o conteúdo com conexão baixa outra cópia.','Remover',run)
  else run()
 })
}
