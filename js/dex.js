import {remote} from './packages.js'
import {games} from './compile.js'
import {stored,cachedRows} from './storage.js'
import {book,fav,note} from './book.js'
import {report,potential} from './analysis.js'
import {esc,icon} from './views.js'
import {available,badge,typeSelect,weaknesses} from './types.js'
import {effect} from './abilities.js'
import {json,assert} from './core.js'
const memory=new Map()
export function forgetDex(id){memory.delete(id)}
async function powers(game){
 const [moves,changes,groups]=await Promise.all(['moves','move_changelog','version_groups'].map(cachedRows))
 const order=new Map(groups.map(s=>s.split(',')).map(r=>[r[0],+r[3]]))
 const limit=order.get(String(games[game][1]))
 const base=new Map(moves.map(s=>s.split(',')).map(r=>[+r[0],+r[4]]))
 for(const [id,, ,power] of changes.map(s=>s.split(',')).filter(r=>r[3]&&order.get(r[1])>limit).sort((a,b)=>order.get(b[1])-order.get(a[1])))base.set(+id,+power)
 return base
}
export function loadDex(id){
 if(!memory.has(id))memory.set(id,(remote?stored(id):json('guides/'+id+'/dex.json')).then(async d=>{
  assert(d.game===id&&d.list.length&&d.list.every((p,i)=>p.id===i+1&&p.stats.length===6&&p.level.length&&p.types.every(t=>available(d.g).includes(t))&&p.level.every(([,m])=>d.moves[m])))
  if(remote)d.powers=await powers(id).catch(()=>null)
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
function leveling(d,p,level){
 const t=level?timeline(p,level):null
 const table=(title,pairs,highlight=false)=>'<section><h3>'+title+'</h3>'+(pairs.length?
 '<table class="learn"><thead><tr><th>Nv.</th><th>Golpe</th><th>Tipo</th><th>Categoria'+(d.powers?' / Poder':'')+'</th></tr></thead><tbody>'+pairs.map(([n,m])=>{
  const [name,type,category]=d.moves[m]
  return '<tr'+(highlight&&n===t.next?' class="soon"':'')+'><td>'+n+'</td><td>'+esc(name)+'</td><td>'+badge(type)+'</td><td>'+(['Status','','Físico','Especial'][category]||'—')+(category&&d.powers?.get(m)>1?' · '+d.powers.get(m):'')+'</td></tr>'
 }).join('')+'</tbody></table>':'<small>Nenhum nesta faixa.</small>')+'</section>'
 return (t?'<p><b>Próximo golpe</b> · '+(t.next?'Nv. '+t.next+' · '+movelist(d,p,t.future.filter(x=>x[0]===t.next).map(x=>x[1])):'Sem novos golpes por nível')+'</p>':'')+
 '<small>Disponibilidade na edição. O Pokémon pode ter esquecido ou deixado de aprender um golpe.</small>'+
 (t?'<div class="columns">'+table('Já disponíveis por nível',t.now)+table('Próximos golpes',t.future,true)+'</div>':table('Golpes por nível',p.level))
}
function stats(p){
 const keys=['HP','Attack','Defense','Sp. Atk','Sp. Def','Speed']
 const coords=(i,r)=>[90+Math.sin(i*Math.PI/3)*r,90-Math.cos(i*Math.PI/3)*r].join(',')
 const poly=r=>p.stats.map((v,i)=>coords(i,r||Math.min(80,v*.52))).join(' ')
 return '<div class="statbox panel"><svg role="img" aria-label="Perfil gráfico dos atributos de '+esc(p.name)+'" viewBox="0 0 180 180">'+[25,50,80].map(r=>'<polygon points="'+poly(r)+'" stroke="var(--line)"/>').join('')+'<polygon points="'+poly()+'" stroke="var(--green)" fill="#46e4ac55"/></svg><div>'+p.stats.map((n,i)=>'<div class="split"><span>'+keys[i]+'</span><b>'+n+'</b></div>').join('')+'</div></div>'
}
function overview(d,p,roles){
 const labels=['HP','Attack','Defense','Sp. Atk','Sp. Def','Speed']
 const best=labels.filter((_,i)=>p.stats[i]===Math.max(...p.stats))
 const base='<section><h3>Atributos base da espécie</h3>'+stats(p)+'<small>Maior base · '+best.join(' e ')+'. Os valores individuais variam.</small></section>'
 const offense='<h3>Vantagem potencial por STAB</h3><div class="chips">'+(potential(d,p).map(badge).join('')||'Sem vantagem por tipo')+'</div><small>Contra alvos de um tipo, se usar ataques do próprio tipo.</small>'
 const defense='<h3>Defesa por tipo</h3>'+weaknesses(d.g,p.types)
 if(roles)return '<div class="columns">'+base+'<section>'+roles+offense+'</section></div>'+defense
 return '<div class="columns member-stats">'+base+'<section>'+defense+offense+'</section></div>'
}
export function family(d,p){
 const relatives=d.list.filter(a=>a.chain===p.chain)
 const children=new Set(relatives.flatMap(a=>a.evo.map(e=>e.to)))
 const paths=[]
 function walk(a,path){
  const name=a.id===p.id?'<strong aria-current="true">'+esc(a.name)+'</strong>':speciesLink(d,a.id)
  const line=path+name
  if(!a.evo.length){paths.push('<li>'+line+'</li>');return}
  const branches=new Map()
  for(const e of a.evo){
   if(!branches.has(e.to))branches.set(e.to,[])
   branches.get(e.to).push(esc(e.rule))
  }
  for(const [to,rules] of branches)walk(d.list[to-1],line+' <span>→ '+rules.join(' ou ')+' →</span> ')
 }
 for(const a of relatives)if(!children.has(a.id)&&(a.evo.length||a.id===p.id))walk(a,'')
 return '<section class="family"><h3>Linha evolutiva</h3><ul>'+paths.join('')+'</ul>'+
 (children.size?'':'<small>Sem evolução registrada nesta edição.</small>')+'</section>'
}
function profile(d,p,member,safe,b){
 const roles='<h3>Abilities</h3>'+p.abilities.map(a=>'<p><b>'+esc(a)+'</b> · '+effect(d.abilityIds[a],d.g)+'</p>').join('')
 return '<div class="split"><h2>#'+String(p.id).padStart(3,'0')+' '+esc(p.name)+'</h2>'+row('add',icon('check')+' Adicionar')+'</div><div class="chips">'+p.types.map(badge).join('')+fav(b,'species',p.id,p.name)+'</div>'+
 family(d,p)+overview(d,p,roles)+
 (member?'<p>Referência da equipe · Nv. '+member.level+'</p>':'')+leveling(d,p,member?.level)+
 (safe?'<button class="soft" data-dex="where">Revelar locais e métodos</button>':'<h3>Locais e métodos</h3>'+locations(p))+
 '<h3>TMs e HMs</h3>'+ (p.machine.map(id=>d.tm[id]+' · '+esc(d.moves[id][0])).join(' / ')||'Nenhuma registrada')+
 '<div class="columns"><section><h3>Move Tutors</h3>'+movelist(d,p,p.tutor)+'</section><section><h3>Egg Moves</h3>'+movelist(d,p,p.egg)+'</section></div>'+
 expand('Favoritar golpes',[...new Set([...p.level.map(a=>a[1]),...p.machine,...p.egg,...p.tutor])].map(id=>fav(b,'move',d.moves[id][0].toLowerCase(),d.moves[id][0])).join(' '))+
 expand('Natures',Object.entries(d.nature).map(([n,v])=>'<p>'+esc(n)+' · '+esc(v)+'</p>').join(''))+
 '<a class="green" href="#/calc/'+d.g+'/'+p.types.join('/')+'">Comparar na Tabela de Tipos →</a>'
}
const locations=p=>'<p>'+(p.where.map(esc).join(' / ')||'Sem encontro catalogado. Pode exigir evolução, troca ou evento.')+'</p>'
export function evolve(d,m,id){
 const before=d.list[m.species-1],after=d.list[id-1]
 assert(after&&before.evo.some(e=>e.to===id))
 const slot=before.abilities.indexOf(m.ability)
 m.species=id
 if(!after.abilities.includes(m.ability))m.ability=after.abilities[slot]||after.abilities[0]
}
function editor(d,m){
 const p=d.list[m.species-1]
 const choice=(name,label,values,description)=>'<label>'+label+'<select data-member="'+name+'">'+options(values,m[name])+'</select><small>'+description+'</small></label>'
 const targets=[...new Set(p.evo.map(e=>e.to))]
 return '<h2>'+esc(p.name)+'</h2><div class="chips">'+p.types.map(badge).join(' ')+'</div><div class="edit member-fields"><label>Nível<input type="number" min="1" max="100" data-member="level" value="'+m.level+'"></label>'+
 choice('nature','Nature',Object.keys(d.nature),esc(d.nature[m.nature]||''))+choice('ability','Ability',p.abilities,effect(d.abilityIds[m.ability],d.g))+'</div>'+
 family(d,p)+(targets.length?'<div class="chips">'+targets.map(id=>row('evolve','Evoluir para '+esc(d.list[id-1].name),'data-to="'+id+'"')).join('')+'</div>':'')+
 overview(d,p)+leveling(d,p,m.level)+
 '<div class="chips">'+speciesLink(d,p.id)+row('switch',m.reserve?'Ativar':'Reservar')+row('remove','Remover da equipe')+'</div>'
}
export function teamPage(d,r,uid){
 if(uid==='analysis')return '<a class="green" href="#/team/'+d.game+'">← Minha equipe</a>'+report(d,r.members)
 const m=r.members.find(a=>a.uid===uid)
 if(m)return '<a class="green" href="#/team/'+d.game+'">← Minha equipe</a>'+editor(d,m)
 const group=reserve=>r.members.filter(m=>m.reserve===reserve).map((m,i,arr)=>{
  const p=d.list[m.species-1]
  return '<article class="panel slot" data-uid="'+m.uid+'"><a href="#/team/'+d.game+'/'+m.uid+'">'+esc(p.name)+' · Nv. '+m.level+' '+icon('chevron-right')+'</a><div class="chips">'+p.types.map(badge).join('')+'</div><div class="chips">'+row('up','↑','aria-label="Mover para cima" '+(!i?'disabled':''))+row('down','↓','aria-label="Mover para baixo" '+(i===arr.length-1?'disabled':''))+row('switch',reserve?'Ativar':'Reservar')+'</div></article>'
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
   '<p>'+d.list.length+' espécies · '+(['platinum','emerald'].includes(id)?'Base principal':'Base complementar · formas e condições especiais parciais')+'</p><div class="edit dex-filters"><label>Nome ou número<input type="search" id="dexSearch"></label><label>Tipo '+typeSelect('dexType',available(d.g),'','Todos')+'</label></div><div id="species"></div>'
  if(page==='team'&&member){
   const b=book(ctx.data,id)
   root.insertAdjacentHTML('beforeend',note(b,'member:'+member.uid,'Notas do integrante'))
  }
  if(page==='dex'&&!p)filterList()
 }).catch(()=>{if(token===seq&&document.querySelector('#dexBody'))document.querySelector('#dexBody').textContent=remote?'Os dados da equipe ficam salvos mesmo sem o pacote.':'Dados indisponíveis. Conecte-se e abra a edição para salvar uma cópia offline.'})
 return '<div class="reader consult"><h1>'+(page==='dex'?'Pokédex':'Minha equipe')+'</h1><label>Jogo<select id="dexGame">'+ctx.games.map(g=>'<option value="'+g.id+'" '+(g.id===id?'selected':'')+'>'+esc(g.title)+'</option>').join('')+'</select></label>'+(remote?'<section class="panel section" data-package="'+id+'"></section>':'')+'<div id="dexBody" class="section">Abrindo dados locais…</div></div>'
}
function filterList(){
 const {d}=current,query=document.querySelector('#dexSearch').value.toLowerCase().trim(),type=document.querySelector('#dexType').value
 const container=document.querySelector('#species')
 if(current.safe&&!query&&!current.reveal){
  container.innerHTML='<p>Digite um nome ou número para procurar sem abrir a lista inteira.</p><button class="soft" id="showSpecies">Revelar lista de Pokémon</button>';return
 }
 const result=d.list.filter(p=>(!type||p.types.includes(type))&&(p.name.toLowerCase().includes(query)||p.id===Number(query)))
 document.querySelector('#species').innerHTML=result.map(p=>'<a class="species-row" href="#/dex/'+d.game+'/'+p.id+'"><small>#'+String(p.id).padStart(3,'0')+'</small><span>'+esc(p.name)+'</span><span class="species-types">'+p.types.map(badge).join('')+'</span></a>').join('')||'<p>Sem resultados.</p>'
}
export function connectDex({main,context,save,render,notice,confirmAction}){
 main.addEventListener('input',e=>{
  const el=e.target
  if(el.id==='dexSearch')filterList()
  if(el.matches('input[data-member]')&&current?.member){
   if(!el.validity.valid||el.type==='number'&&!el.value)return
   if(el.dataset.member!=='level')return
   current.member.level=+el.value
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
   if(el.tagName==='SELECT'&&['ability','nature'].includes(el.dataset.member))m[el.dataset.member]=el.value
   else if(el.type!=='number')return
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
  if(action==='where'){b.outerHTML=locations(p);return}
  if(action==='add'){
   const added=addMember(r,p);save();location.hash='#/team/'+d.game+'/'+added.uid;return
  }
  if(!m)return
  if(action==='evolve'){
   const id=Number(b.dataset.to)
   return confirmAction('Atualizar evolução?',esc(d.list[m.species-1].name)+' → '+esc(d.list[id-1].name)+'. Confirme somente após evoluir no jogo. Confira a Ability depois da troca.','Atualizar',()=>{
    evolve(d,m,id);save();render()
   })
  }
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
