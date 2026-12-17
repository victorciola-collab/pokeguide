import {connectPackages,refreshPanels,remote} from './packages.js'
import {areaView} from './encounters.js'
import {forgetDex} from './dex.js'
import {packages,connectOffline} from './offline.js'
let updateText='',build,dexEnabled=true
import {toolView,connect,pages} from './tools.js'
import {assert,initial,json,verifyGuide,matches,validateState,parseBackup,backup,write,checkGoal,setStage,visuals,start,jump} from './core.js'
import {icon,esc,button,close,home,library,guideView,settings,chapters,enlarged,fold} from './views.js'
const $=s=>document.querySelector(s), main=$('main'), dialog=$('dialog')
const key='pokeguide:state:v1'
let data=initial(),schema,guide,games,steps,version,screen='',blocked=false,stored=false,offline='Verificando disponibilidade offline…',timer,scrollTimer,restoring=false
let active='emerald',guideSchema,lookup,sequence=0
const loaded=new Map()
const player=()=>data.games.find(p=>p.gameId===active)
async function openGuide(id){
 if(!loaded.has(id)){
  const game=games.find(g=>g.id===id&&g.status==='available')
  assert(game)
  const g=await json(game.guidePath)
  verifyGuide(g,guideSchema)
  assert(g.gameId===id)
  loaded.set(id,{guide:g,steps:g.chapters.flatMap((c,chapter)=>c.category==='campaign'?c.steps.map(s=>({...s,chapter,category:c.category})):[])})
 }
 return loaded.get(id)
}
const index=()=>Math.max(0,steps.findIndex(s=>s.id===player()?.currentStepId))
const context=()=>({data,dexEnabled,gameId:active,lookup,guide,games,steps,version,index:index(),p:player(),...data.settings})
const isGuide=()=>screen==='guide'
function notice(message){
 clearTimeout(timer)
 $('#notice').textContent=message
 timer=setTimeout(()=>$('#notice').textContent='',4200)
}
function indicator(){
 if($('#saved'))$('#saved').innerHTML=stored?icon('circle-check')+' Progresso salvo':''
}
function warning(){
 stored=false
 $('#warning').textContent=blocked?'Dados locais incompatíveis. A gravação está suspensa para preservar o original. Importe um backup válido em Ajustes.':'Não foi possível salvar neste navegador. Exporte seu progresso antes de sair.'
 indicator()
}
function save(next=data){
 if(blocked&&next===data){warning();return false}
 try{
  validateState(next,schema)
  write(localStorage,key,next)
  data=next
  blocked=false
  stored=true
  $('#warning').textContent=''
  indicator()
  return true
 }catch{warning();return false}
}
function remember(){
 clearTimeout(scrollTimer)
 if(!isGuide()||restoring||!player())return
 const el=[...main.querySelectorAll('article')].find(a=>a.getBoundingClientRect().bottom>0)
 const pos={anchor:el?.id||'',offset:el?.getBoundingClientRect().top||0,y:Math.max(0,scrollY)}
 if(JSON.stringify(pos)!==JSON.stringify(player().position)){player().position=pos;save()}
}
function restore(){
 restoring=true
 const pos=isGuide()?player().position:null
 const anchor=pos?.anchor&&document.getElementById(pos.anchor)
 const y=anchor&&pos.anchor.startsWith('goal-')?scrollY+anchor.getBoundingClientRect().top-pos.offset:pos?.y||0
 scrollTo(0,Math.max(0,y))
 restoring=false
}
function render(){
 const ctx=context()
 main.classList.remove('full-matrix')
 document.documentElement.dataset.theme=ctx.theme
 $('#quick').innerHTML=button('theme',icon(ctx.theme==='dark'?'sun':'moon'),'plain','aria-label="Alternar tema"')
 $('nav').innerHTML=[['','house','Início'],['guide/'+active,'book-open','Guia'],dexEnabled?['team','library','Equipe']:['book','flag','Favoritos'],['tools','compass','Ferramentas'],['settings','settings','Ajustes']].map(([path,i,t])=>
  `<a href="#/${path}" ${(pages.includes(screen)&&screen!=='team'&&(dexEnabled||screen!=='book')?'tools':screen)===path.split('/')[0]?'aria-current="page"':''}>${icon(i)}${t}</a>`).join('')
 main.innerHTML=pages.includes(screen)?toolView(screen,ctx):isGuide()?guideView(ctx):screen==='library'?'<h1>Biblioteca</h1><p>2 guias disponíveis · 7 planejados</p>'+library(ctx):screen==='settings'?settings(ctx):home(ctx)
 document.title=(main.querySelector('h1')?.textContent||'Início')+' · PokéGuide'
 if($('#offline'))$('#offline').textContent=offline
 if($('#update'))$('#update').textContent=updateText
 if(screen==='settings')packages(games)
 refreshPanels()
 const area=main.querySelector('[data-area]')
 if(area)areaView(area,active,steps[index()])
 indicator()
 restore()
}
function select(i,complete=false){
 if(!player())data.games.push(start(active,steps[i].id))
 data.lastGame=active
 jump(player(),steps,i,complete)
 save()
 screen='guide'
 const hash='#/guide/'+active+'/'+steps[i].id
 if(location.hash!==hash)history.pushState(null,'',hash)
 render()
 main.focus({preventScroll:true})
}
async function route(){
 const token=++sequence
 remember()
 dialog.close()
 let [,page,game,id]=location.hash.split('/')
 const legacy=page==='calc'
 if(legacy)page='types'
 main.classList.remove('full-matrix')
 screen=['library','settings',...pages].includes(page)?page:''
 const target=page==='guide'&&games.some(g=>g.id===game&&g.status==='available')?game:data.lastGame||'emerald'
 active=target
 guide=loaded.get(active)?.guide
 steps=loaded.get(active)?.steps||[]
 if(page!=='guide'&&!screen&&!guide&&navigator.serviceWorker?.controller&&'caches' in window){
  try{
   const cached=await caches.match('guides/'+target+'/guide.json')
   if(token!==sequence)return
   if(!cached){screen='library';render();return}
  }catch{}
 }
 if(page==='guide'||!screen){
  try{
   const content=await openGuide(target)
   if(token!==sequence)return
   guide=content.guide
   steps=content.steps
  }catch{
   if(token!==sequence)return
   screen='library'
   render();notice('Guia indisponível. Conecte-se e baixe o jogo em Ajustes.');return
  }
 }
 if(page==='guide'){
  const i=steps.findIndex(s=>s.id===id)
  if(i<0)history.replaceState(null,'','#/guide/'+active+'/'+steps[index()].id)
  return select(i<0?index():i)
 }
 render()
 if(legacy){history.replaceState(null,'','#/types');$('#combination')?.scrollIntoView()}
 main.focus({preventScroll:true})
}
function modal(title,body){
 dialog.classList.toggle('navigator',body.includes('id="chapterSearch"'))
 dialog.classList.toggle('viewer',body.startsWith('<div class="picture"'))
 dialog.innerHTML='<div class="split"><h2 id="heading">'+title+'</h2>'+close()+'</div>'+body
 if(!dialog.open)dialog.showModal()
}
function filterIndex(){
 const term=fold($('#chapterSearch').value)
 for(const section of dialog.querySelectorAll('.chapter')){
  const heading=section.querySelector('summary').textContent
  section.open=true
  for(const row of section.querySelectorAll('.row'))row.hidden=!fold(heading+' '+row.textContent).includes(term)
  section.hidden=!section.querySelector('.row:not([hidden])')
 }
 $('#indexEmpty').hidden=!!dialog.querySelector('.chapter:not([hidden])')
}
function centerIndex(){
 $('#chapterSearch').value=''
 filterIndex()
 dialog.querySelector('[aria-current=step]')?.scrollIntoView({block:'center'})
}
function locate(){
 modal('Estou aqui',`<p>Busque por local ou número da etapa. Os resultados não mostram equipes nem instruções.</p>
 <input id="search" type="search" placeholder="Buscar cidade ou rota" aria-label="Buscar cidade ou rota">
 <div id="results"></div>`)
 results()
 $('#search').focus()
}
function results(showAll=false){
 const term=fold($('#search').value)
 if(!showAll&&!term&&data.settings.safe){
  $('#results').innerHTML='<p>Digite para localizar sua etapa ou escolha ver os nomes de todos os locais.</p>'+button('list-locations','Mostrar locais','soft')
  return
 }
 $('#results').innerHTML=steps.map((s,i)=>(/^\d+$/.test(term)?i+1===Number(term)||s.location.name.includes(term):fold(s.location.name).includes(term))?
 button('pick',icon('map-pin')+esc(s.location.name)+'<span>Etapa '+(i+1)+'</span>','row','data-id="'+s.id+'"'):'').join('')||'<p>Nenhum local encontrado.</p>'
}
let pending
function confirmAction(title,text,label,fn,extra=''){
 pending=fn
 modal(title,'<p>'+text+'</p>'+extra+'<div class="actions">'+button('close','Cancelar')+button('confirm',label,'primary')+'</div>')
}
function changeSetting(name){
 remember()
 if(name==='theme')data.settings.theme=data.settings.theme==='dark'?'light':'dark'
 else{data.settings.safe=!data.settings.safe;data.settings.spoilerChoice=true}
 save();render()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]')
 if(!b||!steps)return
 const {action,id}=b.dataset,i=steps.findIndex(s=>s.id===id)
 const p=player()
 switch(action){
 case 'openGame':location.hash='#/guide/'+id;break
 case 'continue':select(index());break
 case 'chapters':modal('Índice',chapters(context()));centerIndex();break
 case 'current':centerIndex();break
 case 'finish':case 'undo':
  remember()
  setStage(p,steps[index()],action==='finish')
  if(action==='finish'&&index()<steps.length-1)select(index()+1)
  else{save();render()}
  break
 case 'locate':locate();break
 case 'list-locations':results(true);break
 case 'close':dialog.close();break
 case 'zoom':{
  const m=visuals(steps[index()]).find(m=>m.id===id)
  if(m&&(!data.settings.safe||!m.spoiler||p.revealed.includes(id))){
   modal(esc(m.caption||'Imagem do guia'),enlarged(m,guide))
   dialog.scrollTop=0
  }
  break
 }
 case 'scale':{
  const large=dialog.querySelector('.picture').classList.toggle('large')
  b.setAttribute('aria-pressed',String(large))
  b.innerHTML=icon('search')+(large?'Ajustar à tela':'Ampliar 2×')
  break
 }
 case 'confirm':dialog.close();pending();break
 case 'pick':
  confirmAction('Estou aqui','Ir para '+esc(steps[i].location.name)+'? Os opcionais e itens ficam como estão.','Confirmar',()=>select(i,!!$('#prior')?.checked),
   i?'<label class="prior"><input type="checkbox" id="prior">Concluir também os objetivos obrigatórios das etapas anteriores</label>':'')
  break
 case 'goto':dialog.close();select(i);break
 case 'prev':select(index()-1);break
 case 'next':select(index()+1);break
 case 'reveal':
  remember()
  // Ao abrir uma ficha acima do checklist, preserve a posição do botão.
  if(b.classList.contains('field-link'))p.position={anchor:'',offset:0,y:Math.max(0,scrollY)}
  if(!p.revealed.includes(id))p.revealed.push(id)
  save()
  if(dialog.open){
   modal('Capítulos',chapters(context()))
   const target=dialog.querySelector('[data-id="'+id+'"]')
   target.closest('details').open=true
   target.focus()
  }
  else render()
  break
 case 'theme':case 'safe':changeSetting(action);break
 case 'export':{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([backup(data)],{type:'application/json'}))
  a.download='pokeguide-'+new Date().toISOString().slice(0,10)+'.json'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  break
 }
 case 'import':$('#file').click();break
 case 'reset':case 'resetAll':
  confirmAction('Redefinir progresso?',action==='reset'?'Apagar o checklist de '+games.find(g=>g.id===active).title+'?':'Redefinir a leitura e os objetivos dos dois guias? Equipes, notas, favoritos e preferências serão mantidos.','Redefinir',()=>{
   if(blocked)return warning()
   const games=action==='reset'?data.games.filter(p=>p.gameId!==active):[]
   if(save({...data,games,lastGame:games[0]?.gameId||''})){route();notice('Progresso redefinido.')}
  });break
 }
})
document.addEventListener('input',e=>{if(e.target.id==='search')results();if(e.target.id==='chapterSearch')filterIndex()})
main.addEventListener('change',async e=>{
 const el=e.target
 if(el.id==='starter'){
  main.querySelectorAll('.matchup').forEach((row,i)=>row.hidden=el.value!==''&&+el.value!==i)
 }else if(el.dataset.goal){
  remember()
  checkGoal(player(),el.dataset.goal)
  save();render()
  main.querySelector('[data-goal="'+el.dataset.goal+'"]').focus({preventScroll:true})
 }else if(el.id==='file'&&el.files.length){
  const file=el.files[0];el.value=''
  try{
   assert(file.size>0&&file.size<=10000000&&/\.json$/i.test(file.name),'Escolha um arquivo .json de até 10 MB.')
   const raw=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())
   const next=parseBackup(raw,schema,lookup)
   confirmAction('Importar progresso?',next.games.length+' jogo(s), '+next.games.reduce((a,p)=>a+p.completed.length,0)+' objetivo(s) concluído(s). Isso substituirá guias, equipes, notas, favoritos e preferências locais.','Importar',()=>{
    if(save(next)){route();notice('Backup importado.')}
   })
  }catch(err){notice(err instanceof SyntaxError||err instanceof TypeError?'Arquivo JSON inválido.':err.message)}
 }
})
history.scrollRestoration='manual'
addEventListener('scroll',()=>{clearTimeout(scrollTimer);scrollTimer=setTimeout(remember,120)},{passive:true})
addEventListener('pagehide',remember)
document.addEventListener('visibilitychange',()=>{if(document.hidden)remember()})
async function pwa(){
 try{
  const controlledAtBoot=navigator.serviceWorker.controller
  const reg=await navigator.serviceWorker.register('./sw.js?build='+encodeURIComponent(build)+'&v='+encodeURIComponent(version))
  const ready=await Promise.race([navigator.serviceWorker.ready,new Promise(resolve=>setTimeout(resolve,10000))])
  assert(ready?.active)
  offline='Disponível offline'
  const update=()=>{
   updateText=reg.waiting?'Atualização pronta. Feche as abas e reabra o PokéGuide.':reg.installing?'Preparando atualização…':'Nenhuma atualização pendente.'
   if(reg.waiting)notice(updateText)
   if($('#update'))$('#update').textContent=updateText
  }
  if(screen==='settings')packages(games)
  if(!controlledAtBoot){
   const [,page,id]=location.hash.split('/')
   if(active==='platinum'&&loaded.has(active))json('guides/platinum/guide.json').catch(()=>notice('Guia sem cópia offline.'))
   if(!remote&&dexEnabled&&['team','dex'].includes(page))json('guides/'+(games.some(g=>g.id===id)?id:active)+'/dex.json').catch(()=>notice('Pokédex sem cópia offline.'))
  }
  update()
  reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',update))
 }catch{offline='Modo offline indisponível. Verifique a conexão e recarregue.'}
 if($('#offline'))$('#offline').textContent=offline
}
async function boot(){
 const [catalog,idx,cs,gs,ps,v]=await Promise.all(['guides/catalog.json','guides/index.json',...['catalog','guide','progress'].map(n=>'guides/schemas/'+n+'.schema.json'),'version.json'].map(json))
 assert(matches(catalog,cs)&&new Set(catalog.games.map(x=>x.id)).size===catalog.games.length)
 games=catalog.games;guideSchema=gs;schema=ps;version=v.version;build=v.build;dexEnabled=v.dex!==false
 lookup=new Map(Object.entries(idx).map(([id,list])=>[id,list.map(([id,goals,count,images,battles,encounters,n])=>({
  id,objectives:goals.map((id,i)=>({id,required:i<count})),count,images:images.map(id=>({id})),battles,encounters,spoilers:Array(n).fill('')
 }))]))
 try{
  const raw=localStorage.getItem(key)
  if(raw!==null){
   try{data=parseBackup(backup(JSON.parse(raw)),schema,lookup);stored=true}
   catch{blocked=true;warning()}
  }
 }catch{warning()}
 connectPackages(v.dex==='download',{main,render,forget:forgetDex,confirmAction})
 connectOffline({main,games,loaded,notice,confirmAction})
 connect({main,render,context,save,notice,confirmAction})
 addEventListener('hashchange',route)
 route();pwa()
}
boot().catch(()=>{main.textContent='Não foi possível abrir os dados do guia. Confira os arquivos e a conexão e recarregue a página.'})
