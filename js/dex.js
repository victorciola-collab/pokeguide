import {remote} from './packages.js'
import {stored} from './storage.js'
import {book,fav,note} from './book.js'
import {report} from './analysis.js'
import {esc,icon} from './views.js'
import {available,badge,typeSelect,weaknesses} from './types.js'
import {effect} from './abilities.js'
import {json,assert} from './core.js'
const memory=new Map()
export function forgetDex(id){memory.delete(id)}
export function loadDex(id){
 if(!memory.has(id))memory.set(id,(remote?stored(id):json('guides/'+id+'/dex.json')).then(d=>{
  assert(d.game===id&&d.list.length&&d.list.every((p,i)=>p.id===i+1&&p.stats.length===6&&p.level.length&&p.types.every(t=>available(d.g).includes(t))&&p.level.every(([,m])=>d.moves[m])))
  return d
 }).catch(e=>{memory.delete(id);throw e}))
 return memory.get(id)
}
export function roster(data,game,create=false){
 let r=data.rosters?.find(r=>r.game===game)
 if(!r&&create){r={game,members:[]};(data.rosters??=[]).push(r)}
 return r||{game,members:[]}
}
export const active=r=>r.members.filter(m=>!m.reserve)
export function addMember(r,p){
 const m={uid:crypto.randomUUID(),species:p.id,nickname:'',level:1,ability:p.abilities[0],nature:'Hardy',item:'',moves:[],reserve:active(r).length>=6}
 r.members.push(m)
 return m
}
export function timeline(p,level){
 const next=p.level.find(([n])=>n>level)?.[0]
 return {next,left:next-level,now:p.level.filter(([n])=>n<=level),future:p.level.filter(([n])=>n>level)}
}
const row=(action,title,extra='')=>'<button class="soft" data-dex="'+action+'" '+extra+'>'+title+'</button>'
const options=(list,value)=>list.map(t=>'<option '+(t===value?'selected':'')+'>'+esc(t)+'</option>').join('')
const expand=(title,html)=>'<details class="panel field"><summary>'+title+icon('chevron-down')+'</summary>'+html+'</details>'
const speciesLink=(d,id)=>'<a class="green" href="#/dex/'+d.game+'/'+id+'">'+esc(d.list[id-1].name)+'</a>'
const movelist=(d,p,ids)=>ids.map(id=>esc(d.moves[id][0])).join(' · ')||'Nenhum registrado'
function leveling(d,p,l){
 const t=timeline(p,l)
 const show=pairs=>pairs.map(([n,m])=>'<li>Nv. '+n+' · '+esc(d.moves[m][0])+'</li>').join('')||'Nenhum'
 const levelInfo=t.next?'Nv. '+t.next+' · '+movelist(d,p,t.future.filter(([n])=>n===t.next).map(x=>x[1]))+(t.left===1?' · falta 1 nível':' · faltam '+t.left+' níveis'):'Nenhum novo golpe por nível'
 return '<h3>Nível '+l+'</h3><div class="panel note"><strong>Próximo golpe</strong><p>'+levelInfo+'</p><strong>Próxima evolução</strong><p>'+(p.evo.map(e=>speciesLink(d,e.to)+' · '+esc(e.rule)+(e.level?(e.level<=l?' · nível atingido':e.level-l===1?' · falta 1 nível':' · faltam '+(e.level-l)+' níveis'):'')).join('<br>')||'Sem evolução direta registrada nesta edição.')+'</p></div>'+expand('Já disponíveis por nível','<ul>'+show(t.now)+'</ul>')+expand('Próximos golpes','<ul>'+show(t.future)+'</ul>')
}
function stats(p){
 const keys=['HP','Attack','Defense','Sp. Atk','Sp. Def','Speed']
 const coords=(i,r)=>[90+Math.sin(i*Math.PI/3)*r,90-Math.cos(i*Math.PI/3)*r].join(',')
 const poly=r=>p.stats.map((v,i)=>coords(i,r||Math.min(80,v*.52))).join(' ')
 return '<div class="statbox panel"><svg role="img" aria-label="Perfil gráfico dos atributos de '+esc(p.name)+'" viewBox="0 0 180 180">'+[25,50,80].map(r=>'<polygon points="'+poly(r)+'" stroke="var(--line)"/>').join('')+'<polygon points="'+poly()+'" stroke="var(--green)" fill="#46e4ac55"/></svg><div>'+p.stats.map((n,i)=>'<div class="split"><span>'+keys[i]+'</span><b>'+n+'</b></div>').join('')+'</div></div>'
}
function profile(d,p,member,safe,b){
 const at=member?.level||1
 const chain=d.list.filter(a=>a.chain===p.chain).flatMap(a=>a.evo.map(e=>'<li>'+speciesLink(d,a.id)+' → '+speciesLink(d,e.to)+'<br>'+esc(e.rule)+'</li>')).join('')
 const roles=p.abilities.map(a=>'<p><b>'+esc(a)+'</b> · '+effect(d.abilityIds[a],d.g)+'</p>').join('')
 return '<div class="split"><h2>#'+String(p.id).padStart(3,'0')+' '+esc(p.name)+'</h2>'+row('add',icon('check')+' Equipe')+'</div><div class="chips">'+p.types.map(badge).join('')+'</div>'+
 fav(b,"species",p.id,p.name)+stats(p)+roles+leveling(d,p,at)+expand('Linha evolutiva',chain?'<ul>'+chain+'</ul>':'Nenhum vínculo registrado.')+
 expand((safe?'Revelar ':'')+'locais e métodos',p.where.map(s=>'<p>'+esc(s)+'</p>').join('')||'<p>Sem encontro catalogado. Consulte a linha evolutiva. Pode exigir troca, evento ou transferência.</p>')+
 expand('TMs e HMs',p.machine.map(id=>'<p>'+d.tm[id]+' · '+esc(d.moves[id][0])+'</p>').join('')||'Nenhuma registrada')+
 expand('Move Tutors',movelist(d,p,p.tutor))+expand('Egg Moves',movelist(d,p,p.egg))+
 expand('Favoritar golpes',[...new Set([...p.level.map(a=>a[1]),...p.machine,...p.egg,...p.tutor])].map(id=>fav(b,'move',d.moves[id][0].toLowerCase(),d.moves[id][0])).join(' '))+
 expand('Natures',Object.entries(d.nature).map(([n,v])=>'<p>'+n+' · '+v+'</p>').join(''))+
 expand('Fraquezas e resistências',weaknesses(d.g,p.types))+
 '<a class="green" href="#/calc/'+d.g+'/'+p.types.join('/')+'">Abrir na calculadora →</a>'
}
function editor(d,m){
 const p=d.list[m.species-1]
 const choice=(name,label,values)=>'<label>'+label+'<select data-member="'+name+'">'+options(values,m[name])+'</select></label>'
 return '<h2>'+esc(p.name)+'</h2><div class="edit"><label>Apelido<input data-member="nickname" maxlength="40" value="'+esc(m.nickname)+'"></label><label>Nível<input type="number" min="1" max="100" data-member="level" value="'+m.level+'"></label>'+
 choice('nature','Nature',Object.keys(d.nature))+choice('ability','Ability',p.abilities)+'<label>Item equipado<input maxlength="80" data-member="item" value="'+esc(m.item)+'"></label></div>'+
 '<p>'+esc(m.nature)+' · '+esc(d.nature[m.nature])+'</p><p>'+effect(d.abilityIds[m.ability],d.g)+'</p><h3>Golpes ativos</h3><div class="edit">'+Array.from({length:4},(_,i)=>'<label>Golpe '+(i+1)+'<select data-move="'+i+'"><option value="">Vazio</option>'+[...new Set([...p.level.map(x=>x[1]),...p.machine,...p.egg,...p.tutor,...m.moves.filter(id=>d.moves[id])])].sort((a,b)=>d.moves[a][0].localeCompare(d.moves[b][0])).map(id=>'<option value="'+id+'" '+(m.moves[i]===id?'selected':'')+'>'+esc(d.moves[id][0])+'</option>').join('')+'</select></label>').join('')+'</div>'+
 leveling(d,p,m.level)+expand('Análise individual',report(d,[{...m,reserve:false}]))+expand('Defesa por tipo',weaknesses(d.g,p.types))+
 '<div class="chips">'+speciesLink(d,p.id)+row('remove','Remover da equipe')+'</div>'
}
export function teamPage(d,r,uid){
 if(uid==='analysis')return '<a class="green" href="#/team/'+d.game+'">← Minha equipe</a>'+report(d,r.members)
 const m=r.members.find(a=>a.uid===uid)
 if(m)return '<a class="green" href="#/team/'+d.game+'">← Minha equipe</a>'+editor(d,m)
 const group=reserve=>r.members.filter(m=>m.reserve===reserve).map((m,i,arr)=>{
  const p=d.list[m.species-1]
  return '<article class="panel slot" data-uid="'+m.uid+'"><a href="#/team/'+d.game+'/'+m.uid+'">'+esc(m.nickname||p.name)+' · Nv. '+m.level+' '+icon('chevron-right')+'</a><div class="chips">'+p.types.map(badge).join('')+'</div><div class="chips">'+row('up','↑','aria-label="Mover para cima" '+(!i?'disabled':''))+row('down','↓','aria-label="Mover para baixo" '+(i===arr.length-1?'disabled':''))+row('switch',reserve?'Ativar':'Reservar')+'</div></article>'
 }).join('')||'<p>Nenhum integrante.</p>'
 return '<a class="green" href="#/team/'+d.game+'/analysis">Análise estratégica →</a><div class="split"><h2>Ativos · '+active(r).length+'/6</h2><a class="green" href="#/dex/'+d.game+'">+ Adicionar</a></div>'+group(false)+'<h3>Reservas</h3>'+group(true)
}
let current,seq=0
export function dexView(page,ctx){
 const [, ,game,uid]=location.hash.split('/')
 const id=ctx.games.some(g=>g.id===game)?game:ctx.gameId
 const token=++seq
 current=null
 loadDex(id).then(d=>{
  if(token!==seq||!document.querySelector('#dexBody'))return
  const r=roster(ctx.data,id),p=page==='dex'?d.list[Number(uid)-1]:null
  const member=page==='team'?r.members.find(m=>m.uid===uid):r.members.find(m=>m.species===p?.id)
  current={page,d,r,p,member,safe:ctx.safe}
  const root=document.querySelector('#dexBody')
  root.innerHTML=page==='team'?teamPage(d,r,uid):p?'<a href="#/dex/'+id+'" class="green">← Pokédex</a>'+profile(d,p,member,ctx.safe,book(ctx.data,id)):
   '<p>'+d.list.length+' espécies · '+(['platinum','emerald'].includes(id)?'Base principal':'Base complementar · formas e condições especiais parciais')+'</p><div class="edit"><label>Nome ou número<input type="search" id="dexSearch"></label><label>Tipo '+typeSelect('dexType',available(d.g),'','Todos')+'</label></div><div id="species"></div>'
  if(page==='team'&&member){
   const b=book(ctx.data,id)
   root.insertAdjacentHTML('beforeend',note(b,'member:'+member.uid,'Notas do integrante')+(member.item?fav(b,'item',member.item.toLowerCase(),member.item):''))
  }
  if(page==='dex'&&!p)filterList()
 }).catch(()=>{if(token===seq&&document.querySelector('#dexBody'))document.querySelector('#dexBody').textContent=remote?'Baixe ou atualize o pacote para consultar esta edição.':'Dados indisponíveis. Conecte-se e abra a edição para salvar uma cópia offline.'})
 return '<div class="reader"><h1>'+(page==='dex'?'Pokédex':'Minha equipe')+'</h1><label>Jogo<select id="dexGame">'+ctx.games.map(g=>'<option value="'+g.id+'" '+(g.id===id?'selected':'')+'>'+esc(g.title)+'</option>').join('')+'</select></label>'+(remote?'<section class="panel section" data-package="'+id+'"></section>':'')+'<div id="dexBody" class="section">Abrindo dados locais…</div></div>'
}
function filterList(){
 const {d}=current,query=document.querySelector('#dexSearch').value.toLowerCase().trim(),type=document.querySelector('#dexType').value
 const container=document.querySelector('#species')
 if(current.safe&&!query&&!current.reveal){
  container.innerHTML='<p>Digite um nome ou número para procurar sem abrir a lista inteira.</p><button class="soft" id="showSpecies">Revelar lista de Pokémon</button>';return
 }
 const result=d.list.filter(p=>(!type||p.types.includes(type))&&(p.name.toLowerCase().includes(query)||p.id===Number(query)))
 document.querySelector('#species').innerHTML=result.map(p=>'<a class="row" href="#/dex/'+d.game+'/'+p.id+'">#'+p.id+' '+esc(p.name)+'<span>'+p.types.map(badge).join(' ')+'</span></a>').join('')||'<p>Sem resultados.</p>'
}
export function connectDex({main,context,save,render,notice,confirmAction}){
 main.addEventListener('input',e=>{
  const el=e.target
  if(el.id==='dexSearch')filterList()
  if(el.matches('input[data-member]')&&current?.member){
   if(!el.validity.valid||el.type==='number'&&!el.value)return
   current.member[el.dataset.member]=el.type==='number'?+el.value:el.value
   save()
  }
 })
 main.addEventListener('change',e=>{
  const el=e.target
  if(el.id==='dexGame'){location.hash='#/'+location.hash.split('/')[1]+'/'+el.value;return}
  if(el.id==='dexType'){current.reveal=true;filterList()}
  if(!current?.member)return
  const m=current.member
  if(el.dataset.member){
   if(el.tagName==='SELECT')m[el.dataset.member]=el.value
   else if(el.type!=='number')return
  }else if(el.hasAttribute('data-move')){
   if(el.value&&m.moves.includes(+el.value)){notice('Golpe já selecionado.');render();return}
   m.moves[+el.dataset.move]=+el.value;m.moves=m.moves.filter(Boolean)
  }else return
  const y=scrollY
  save();render()
  requestAnimationFrame(()=>{if(document.querySelector('[data-member]'))scrollTo(0,y)})
 })
 main.addEventListener('click',e=>{
  if(e.target.id==='showSpecies'){current.reveal=true;filterList();return}
  const b=e.target.closest('[data-dex]')
  if(!b||!current)return
  const {d,p,member}=current,r=roster(context().data,d.game,true)
  const m=r.members.find(m=>m.uid===b.closest('[data-uid]')?.dataset.uid)||member
  const action=b.dataset.dex
  if(action==='add'){
   const added=addMember(r,p);save();location.hash='#/team/'+d.game+'/'+added.uid;return
  }
  if(!m)return
  if(action==='remove')return confirmAction('Remover integrante?','O registro deste integrante será excluído.','Remover',()=>{
   r.members.splice(r.members.indexOf(m),1);save();location.hash='#/team/'+d.game
  })
  if(action==='switch'){
   if(m.reserve&&active(r).length>=6)return notice('Envie um dos seis ativos para a reserva primeiro.')
   m.reserve=!m.reserve
  }else{
   const group=r.members.filter(a=>a.reserve===m.reserve)
   const other=group[group.indexOf(m)+(action==='up'?-1:1)]
   if(!other)return
   const i=r.members.indexOf(m),j=r.members.indexOf(other)
   ;[r.members[i],r.members[j]]=[other,m]
  }
  save();render()
 })
}
