import {remote,refreshPanels,updateTotal} from './packages.js'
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
const failures=new Set()
export async function packages(games){
 const root=document.querySelector('#packages')
 if(!root)return
 try{
  const sizes=await json('guides/sizes.json')
  let total=0
  const rows=await Promise.all(games.map(async g=>{
   const keys=[g.id,'dex-'+g.id].filter(k=>sizes[k])
   if(!remote&&!keys.length)return ''
   const controls=await Promise.all(keys.map(async k=>{
    const on=await cached(k)
    if(on)total+=sizes[k]
    const state=failures.has(k)?(on?'Falha na remoção':'Falha no download'):on?'Disponível offline':'Não baixado'
    return '<div class="split package"><span>'+(k===g.id?'Detonado e imagens':'Base de dados Pokémon')+' · '+(sizes[k]/1024).toFixed(1).replace('.',',')+' KiB<small>'+state+'</small></span><button class="soft" data-pack="'+k+'" data-ready="'+on+'">'+(on?'Remover':'Baixar')+'</button></div>'
   }))
   return '<section class="panel"><strong>'+g.title+'</strong>'+(sizes[g.id]?'':'<small>Detonado não disponível para este jogo</small>')+controls.join('')+(remote?'<div data-package="'+g.id+'"></div>':'')+'</section>'
  }))
  root.innerHTML='<p>Conteúdo instalado · <b id="packTotal" data-local="'+total+'">Calculando…</b><small>Estimativa dos pacotes, incluindo recursos compartilhados uma só vez. Exclui a interface e o espaço adicional do navegador.</small></p>'+rows.join('')
  if(!remote)updateTotal([])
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
   failures.delete(k)
   el.parentElement.querySelector('small').textContent=remove?'Removendo…':'Download em andamento'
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
   }catch{failures.add(k);notice('Falha ao alterar o pacote. Confira a conexão e o espaço livre.')}
   finally{await packages(games)}
  }
  if(remove)confirmAction('Remover cópia offline?','O progresso, a equipe e as notas serão mantidos. Abrir o conteúdo com conexão baixa outra cópia.','Remover',run)
  else run()
 })
}
