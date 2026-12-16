import {remote} from './packages.js'
import {book,fav,note} from './book.js'
import {portHint} from './port.js'
import {progress,visible,isOpen} from './core.js'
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
function goal(o,{guide,p,safe}){
 const done=p.completed.includes(o.id)
 if(safe&&o.spoiler&&!p.revealed.includes(o.id))return button('reveal',icon('eye')+' Revelar objetivo','soft','data-id="'+o.id+'"')
 const refs=(o.references||[]).map(id=>guide.references.find(r=>r.id===id))
 return `<article id="goal-${o.id}" class="panel goal">
 <label><input type="checkbox" data-goal="${o.id}" ${done?'checked':''}><span>${esc(o.summary)}</span></label>
 <details data-detail="${o.id}" ${isOpen(p,o.id)?'open':''}>
 <summary>Detalhes ${icon('chevron-down')}</summary>
 ${o.details?'<p>'+esc(o.details)+'</p>':''}${o.notes?'<p class="note">'+esc(o.notes)+'</p>':''}
 ${media(o,p,safe)}${portNotes(o.portNotes,safe)}
 ${refs.map(r=>`<a target="_blank" rel="noopener noreferrer" href="${esc(r.url)}">${esc(r.title)} ↗</a>`).join('')}
 </details></article>`
}
function fieldNotes(s,{safe,p,guide}){
 const panel=(key,title,symbol,content)=>{
  const id=s.id+'-'+key
  const show=!safe||p.revealed.includes(id)
  return show?'<details class="panel field" open><summary>'+icon(symbol)+title+icon('chevron-down')+'</summary>'+content()+'</details>':
   button('reveal',icon('eye-off')+' Revelar '+title.toLowerCase(),'soft field-link','data-id="'+id+'"')
 }
 const source=id=>{
  const ref=guide.references.find(r=>r.id===id)
  return ref?`<a target="_blank" rel="noopener noreferrer" href="${esc(ref.url)}">${esc(ref.title)} ↗</a>`:''
 }
 const entries=items=>'<ul>'+items.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>'
 const battles=s.battles?panel('battles','Equipes e estratégia','flag',()=>
  s.battles.map(b=>`<h3>${esc(b.boss)}${b.specialty?' · '+esc(b.specialty):''}</h3>${entries(b.members)}<p>${esc(b.strategy)}</p>`).join('')+
  source(guide.gameId==='platinum'&&s.location.name.startsWith('Pokémon League')?'league':'teams')+source('types')):''
 const encounters=s.encounters?panel('encounters','Pokémon da área','compass',()=>
  entries(s.encounters)+'<p>Encontros por método. Algumas áreas e varas só ficam acessíveis depois. A pesca reúne as diferentes varas.</p>'+source('wild')):''
 return battles+encounters+(remote?panel('encounters','Pokémon da área','compass',()=>'<div data-area></div><small>PokéAPI · área agregada, incluindo métodos condicionais. Cobertura parcial.</small> <a class="green" href="#/dex/'+guide.gameId+'">Pokédex</a>'):'')
}
export function guideView(ctx){
 const {index,steps,p,safe,guide}=ctx,s=steps[index]
 const b=book(ctx.data||{},ctx.gameId||guide.gameId)
 const group=(required,title)=>{
  const list=s.objectives.filter(o=>o.required===required)
  return list.length?`<div class="split section"><h2>${title}</h2>${pill(list.filter(o=>p.completed.includes(o.id)).length+' de '+list.length)}</div>${list.map(o=>goal(o,ctx)).join('')}`:''
 }
 return `<div class="reader">
 <div class="split tools">${button('chapters',icon('list')+' Capítulos')}${button('locate',icon('locate-fixed')+' Estou aqui')}</div>
 <div class="banner"><div class="eyebrow">Pokémon ${guide.gameId==='platinum'?'Platinum':'Emerald'} · Capítulo ${s.chapter+1}</div>
 <h1>${esc(s.location.name)}</h1><div>Etapa ${index+1} de ${steps.length} · ${esc(guide.chapters[s.chapter].title)}</div></div>
 <div class="split meta">${button('safe',icon(safe?'eye-off':'eye')+(safe?'Sem spoilers':'Spoilers visíveis'),'plain','aria-pressed="'+safe+'"')}<span id="saved" role="status"></span></div>
 <p>${esc(s.description)}</p>
 ${portHint(ctx.gameId,ctx.data?.settings.port,s.id)}${media(s,p,safe)}${fieldNotes(s,ctx)}
 ${group(true,'Objetivos')}${group(false,'Opcionais')}
 ${portNotes(s.portNotes,safe)}
 ${s.spoilers.map((t,i)=>safe&&!p.revealed.includes(s.id+'-'+i)?button('reveal',icon('eye')+' Revelar dica com spoiler','soft','data-id="'+s.id+'-'+i+'"'):'<p class="panel note">'+esc(t)+'</p>').join('')}
 <p>${ctx.dexEnabled===false?'<a class="green" href="#/book/'+guide.gameId+'">Favoritos e notas</a>':`<a class="green" href="#/team/${guide.gameId}">Minha equipe</a> · <a class="green" href="#/dex/${guide.gameId}">Pokédex</a>`}</p>
 <div class="chips">${fav(b,'step',s.id,'Etapa '+(index+1))}${fav(b,'place',s.id,s.location.name)}</div>
 ${note(b,'step:'+s.id,'Anotações da etapa')}
 <div class="split section"><h2>Campanha principal</h2><strong class="green">${progress(steps,p).percent}%</strong></div>${bar(progress(steps,p).percent)}
 <p class="count">${progress(steps,p).done} de ${progress(steps,p).total} objetivos obrigatórios</p>
 <div class="actions bottom">${button('prev',icon('chevron-left')+' Anterior','soft',index===0?'disabled':'')}
 ${index===steps.length-1?'<a class="primary" href="#/">Voltar ao início</a>':button('next','Próxima '+icon('chevron-right'),'primary')}</div>
 </div>`
}
export function chapters({steps,p,safe,guide,index}){
 return guide.chapters.map((c,n)=>{
 const list=steps.filter(s=>s.chapter===n)
 const active=steps[index].chapter===n
 return '<details class="chapter" '+(active?'open':'')+'><summary>Capítulo '+(n+1)+(list.some(s=>visible(s,p,safe))?' · '+esc(c.title):'')+icon('chevron-down')+'</summary>'+list.map(s=>{
 const i=steps.indexOf(s),show=visible(s,p,safe)
 return button(show?'goto':'reveal',icon(show?'map-pin':'eye-off')+(show?esc(s.location.name):'Etapa '+(i+1)+' · Revelar local')+(index===i?' • Atual':''),'row','data-id="'+s.id+'"')
 }).join('')+'</details>'
 }).join('')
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
 <details class="panel field" id="downloads"><summary>Recursos offline por jogo ${icon('chevron-down')}</summary><p>Tamanhos aproximados, sem a interface. Abrir um guia também baixa o pacote correspondente. ${remote?'Os dados da Pokédex exigem sua confirmação.':''}</p><div id="packages">Consultando cópias…</div></details>
 <h3>Sobre</h3><div class="panel about">PokéGuide v${esc(version)}<small id="offline"></small><small id="update"></small><small>Projeto independente de fãs. Guias de Emerald e Platinum.</small></div></div>`
}
