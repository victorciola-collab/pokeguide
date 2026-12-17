import {remote} from './packages.js'
import {book,fav,note} from './book.js'
import {portHint} from './port.js'
import {progress,visible,complete} from './core.js'
export const icon=name=>`<svg aria-hidden="true"><use href="./assets/icons.svg#${name}"/></svg>`
export const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll("'",'&#39;').replaceAll('>','&gt;')
export const button=(action,label,cls='soft',extra='')=>`<button class="${cls}" data-action="${action}" ${extra}>${label}</button>`
export const close=()=>button('close',icon('x'),'plain','aria-label="Fechar"')
export const bar=n=>`<progress aria-label="Progresso da campanha" max="100" value="${n}"></progress>`
const pill=t=>`<span class="pill">${t}</span>`
export function library({games,data,lookup},limit=9){
 return '<div class="grid">'+games.slice(0,limit).map((g,i)=>{
  const planned=g.status==='planned'
  const tag=planned?'div':'button'
  const p=data.games.find(a=>a.gameId===g.id)
  const total=lookup.get(g.id)?.reduce((n,s)=>n+s.count,0)
  const status=planned?'Planejado':!p?'Disponível':p.completed.length>=total&&lookup.get(g.id).every(s=>s.objectives.filter(o=>o.required).every(o=>p.completed.includes(o.id)))?'Campanha concluída':'Em andamento'
  return `<${tag} class="game panel" style="--accent:${g.accentColor};--h:${[0,213,100,266,123,78,50,199,252][i]}deg" ${planned?'':'data-action="openGame" data-id="'+g.id+'"'}>
   <span class="art"><img alt="" src="./assets/crystal.svg"></span>
   <span><strong>${esc(g.title)}</strong><small class="${planned?'':'green'}">${status}</small></span>
   ${icon(planned?'lock':'chevron-right')}</${tag}>`
 }).join('')+'</div>'
}
export function home(ctx){
 const {p,steps,index}=ctx
 const {percent}=progress(steps,p)
 return `<h1>Sua aventura</h1>
 <section class="hero">
 <div class="heroBody">
 <div class="eyebrow"><i></i> ${p?(percent===100?'Campanha concluída':'Em andamento'):'Guia disponível'}</div>
 <h2>${esc(ctx.games.find(g=>g.id===ctx.gameId).title)}</h2>
 <div class="where">${icon('map-pin')}${esc(steps[index].location.name)} <b>·</b> Capítulo ${steps[index].chapter+1}</div>
 <div class="split"><span>Progresso da campanha</span><strong>${percent}%</strong></div>
 ${bar(percent)}
 <div class="actions">${button('continue', (p?'Continuar':'Iniciar')+' aventura '+icon('arrow-right'),'primary')}${button('locate',icon('locate-fixed')+' Estou aqui','glass')}</div>
 </div></section>
 <div class="split section"><h2>Biblioteca</h2><a href="#/library">Ver todos ${icon('chevron-right')}</a></div>
 ${library(ctx,3)}`
}
function portNotes(notes=[],safe){
 return notes.map(n=>n.spoiler&&safe?`<details><summary>Revelar nota de versão</summary><p>${esc(n.portId)} · ${esc(n.text)}</p></details>`:`<p>${esc(n.portId)} · ${esc(n.text)}</p>`).join('')
}
function imageTag(m){
 const pixel=m.pixelated??['character-sprite','pokemon-sprite','item-icon'].includes(m.kind)
 return `<img src="${m.src}" alt="${esc(m.alt)}" width="${m.width}" height="${m.height}" class="${pixel?'pixel':''}">`
}
export function media(owner,p,safe){
 return (owner.images||[]).map(m=>{
  if(safe&&m.spoiler&&!p.revealed.includes(m.id))return button('reveal',icon('eye')+' Revelar imagem','soft','data-id="'+m.id+'"')
  return `<figure><button data-action="zoom" data-id="${m.id}" aria-label="Ampliar imagem · ${esc(m.alt)}">${imageTag(m)}
   <span>${icon('search')}${esc(m.caption||'Ampliar imagem')}</span></button></figure>`
 }).join('')
}
export function enlarged(m,guide){
 const sources=m.sources.map(id=>guide.references.find(r=>r.id===id))
 return `<div class="picture" tabindex="0">${imageTag(m)}</div>
 ${button('scale',icon('search')+' Ampliar 2×','soft','aria-pressed="false"')}
 <p>${esc(m.alt)}</p><small>${esc(m.author)} · ${esc(m.license)}</small>
 ${sources.map(r=>`<a target="_blank" rel="noopener noreferrer" href="${esc(r.url)}">${esc(r.title)} ↗</a>`).join('')}`
}
function goal(o,{p,safe}){
 if(safe&&o.spoiler&&!p.revealed.includes(o.id))return button('reveal',icon('eye')+' Revelar objetivo','soft','data-id="'+o.id+'"')
 const title=esc(o.summary)
 const heading=o.required?title:'<label><input type="checkbox" data-goal="'+o.id+'" '+(p.completed.includes(o.id)?'checked':'')+'>'+title+'</label>'
 return '<article id="goal-'+o.id+'" class="passage"><h3>'+heading+'</h3>'+
 (o.details?'<p>'+esc(o.details)+'</p>':'')+(o.notes?'<p class="note">'+esc(o.notes)+'</p>':'')+
 media(o,p,safe)+portNotes(o.portNotes,safe)+'</article>'
}
function battleList(battles){
 const shared=battles.length>1&&battles.every(b=>b.strategy===battles[0].strategy)
 const variants=battles.every(b=>b.boss.startsWith('Se você escolheu '))
 return (variants?'<label>Seu inicial <select id="starter"><option value="">Comparar todos</option>'+battles.map((b,i)=>'<option value="'+i+'">'+esc(b.boss.replace('Se você escolheu ',''))+'</option>').join('')+'</select></label>':'')+
 battles.map(b=>'<div class="matchup"><b>'+esc(b.boss)+(b.specialty?' · '+esc(b.specialty):'')+'</b><p>'+b.members.map(esc).join(' · ')+'</p>'+(shared?'':'<p>'+esc(b.strategy)+'</p>')+'</div>').join('')+
 (shared?'<p>'+esc(battles[0].strategy)+'</p>':'')
}
function field(s,key,title,ctx,body){
 const id=s.id+'-'+key
 return ctx.safe&&!ctx.p.revealed.includes(id)?button('reveal',icon('eye-off')+' Revelar '+title.toLowerCase(),'soft field-link','data-id="'+id+'"'):
 '<section class="passage"><h2>'+title+'</h2>'+body()+'</section>'
}
export function guideView(ctx){
 const {index,steps,p,safe,guide}=ctx,s=steps[index],last=index===steps.length-1
 const b=book(ctx.data||{},ctx.gameId||guide.gameId)
 const optional=s.objectives.filter(o=>!o.required),done=complete(s,p)
 const stats=progress(steps,p)
 const previous=steps[index-1],next=steps[index+1]
 const showExit=!safe||!next||visible(next,p,safe)
 const sourceIds=new Set(guide.chapters[s.chapter].steps.flatMap(a=>a.objectives.flatMap(o=>o.references||[])))
 const refs=guide.references.filter(r=>sourceIds.has(r.id))
 return `<div class="reader adventure">
 <div class="split tools">${button('chapters',icon('list')+' Índice')}${button('locate',icon('locate-fixed')+' Estou aqui')}</div>
 <div class="banner"><div class="eyebrow">Pokémon ${guide.gameId==='platinum'?'Platinum':'Emerald'} · Capítulo ${s.chapter+1}</div>
 <h1>${esc(s.location.name)}</h1><div>Etapa ${index+1} de ${steps.length} ${safe?'':'· '+esc(guide.chapters[s.chapter].title)}</div></div>
 <div class="split meta">${button('safe',icon(safe?'eye-off':'eye')+(safe?'Mostrar spoilers':'Ocultar spoilers'),'plain','aria-pressed="'+safe+'"')}<span id="saved" role="status"></span></div>
 <p class="arrival">${esc(s.description)}</p>
 ${portHint(ctx.gameId,ctx.data?.settings.port,s.id)}${media(s,p,safe)}
 ${s.objectives.filter(o=>o.required).map(o=>goal(o,ctx)).join('')}
 ${showExit?'<p>'+esc(s.departure)+'</p>':button('reveal','Revelar próximo destino','soft','data-id="'+next.id+'"')}
 ${s.battles?field(s,'battles','Batalhas',ctx,()=>battleList(s.battles)):''}
 ${portNotes(s.portNotes,safe)}
 ${s.spoilers.map((t,i)=>safe&&!p.revealed.includes(s.id+'-'+i)?button('reveal',icon('eye')+' Revelar dica com spoiler','soft','data-id="'+s.id+'-'+i+'"'):'<p class="note">'+esc(t)+'</p>').join('')}
 ${optional.length?'<h2 class="section">Opcionais</h2>'+optional.map(o=>goal(o,ctx)).join(''):''}
 ${s.encounters||(remote&&ctx.lookup?.get(guide.gameId)?.[index]?.encounters)?field(s,'encounters','Pokémon da área',ctx,()=>'<div data-area></div>'):''}
 <div class="chips">${fav(b,'step',s.id,'Etapa '+(index+1))}${fav(b,'place',s.id,s.location.name)} <a class="green" href="#/team/${guide.gameId}">Equipe</a> · <a class="green" href="#/dex/${guide.gameId}">Pokédex</a></div>
 ${note(b,'step:'+s.id,'Anotações da etapa')}
 ${!safe&&refs.length?'<details class="sources"><summary>Fontes do capítulo</summary>'+refs.map(r=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(r.url)+'">'+esc(r.title)+' ↗</a>').join('')+'</details>':''}
 <section class="departure">
 <div class="split"><span>${done?'Etapa concluída':'Campanha principal'}</span><strong class="green">${stats.percent}%</strong></div>${bar(stats.percent)}
 ${button(done?'undo':'finish',icon('circle-check')+(done?'Desfazer conclusão':last?'Concluir campanha':'Concluir e avançar'),done?'soft':'primary')}</section>
 <div class="actions bottom">${button('prev',icon('chevron-left')+' Anterior','soft',previous?'':'disabled')}
 ${last?'<a class="primary" href="#/">Voltar ao início</a>':button('next','Próxima '+icon('chevron-right'),'soft')}</div></div>`
}
export const fold=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
export function chapters({steps,p,safe,guide,index}){
 return '<div class="indexbar"><input type="search" id="chapterSearch" aria-label="Buscar no índice" placeholder="Cidade, rota ou capítulo">'+button('current','Etapa atual','soft')+'</div><div id="chapterList">'+guide.chapters.map((c,n)=>{
 const list=steps.filter(s=>s.chapter===n)
 const heading='Capítulo '+(n+1)+(!safe||list.every(s=>visible(s,p,true))?' · '+esc(c.title):'')
 return '<details class="chapter" open><summary>'+heading+icon('chevron-down')+'</summary>'+list.map(s=>{
 const i=steps.indexOf(s),show=visible(s,p,safe)
 return button(show?'goto':'reveal',(complete(s,p)?icon('circle-check')+'<span class="sr">Concluída</span>':'')+(show?(i+1)+' · '+esc(s.location.name):'Etapa '+(i+1)+' · Revelar local')+(index===i?' <span>Atual</span>':''),'row','data-id="'+s.id+'" '+(index===i?'aria-current="step"':''))
 }).join('')+'</details>'
 }).join('')+'</div><p id="indexEmpty" hidden>Nenhuma etapa encontrada.</p>'
}
export function settings({safe,theme,version,p,gameId}){
 const row=(action,symbol,label,value='')=>button(action,icon(symbol)+label+'<span>'+value+'</span>','row')
 return `<div class="reader"><h1>Ajustes</h1><h3>Preferências</h3><div class="panel">
 ${row('theme',theme==='dark'?'moon':'sun','Tema',theme==='dark'?'Escuro':'Claro')}
 ${row('safe','eye-off','Modo sem spoilers',safe?'Ativado':'Desativado')}</div>
 <h3>Dados e progresso</h3><div class="panel">
 ${row('export','download','Exportar progresso')}${row('import','upload','Importar progresso')}
 ${p?row('reset','trash-2','Redefinir guia de '+(gameId==='platinum'?'Platinum':'Emerald')):''}${row('resetAll','trash-2','Redefinir todos os jogos')}</div>
 <input hidden type="file" accept=".json,application/json" id="file">
 <p>O progresso fica neste navegador. Exporte uma cópia antes de limpar os dados ou trocar de dispositivo.</p>
 <details class="panel field" id="downloads"><summary>Conteúdo disponível offline ${icon('chevron-down')}</summary><p><b>Detonado e imagens</b> · Campanha e diagramas de Emerald e Platinum. Abrir o guia também baixa esse pacote.</p><p><b>Base de dados Pokémon</b> · Pokédex, Minha Equipe, evoluções, golpes, atributos, encontros e análises estratégicas. ${remote?'O download é opcional e usa tabelas compartilhadas.':'Abrir uma ficha ou consultar encontros carrega a base da edição.'}</p><div id="packages">Consultando cópias…</div></details>
 <h3>Sobre</h3><div class="panel about">PokéGuide v${esc(version)}<small id="offline"></small><small id="update"></small><small>Projeto independente de fãs. Guias de Emerald e Platinum.</small></div></div>`
}
