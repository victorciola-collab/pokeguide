import {available,badge,factor} from './types.js'
import {esc,icon} from './views.js'
export function evaluate(d,members){
 const party=members.filter(m=>!m.reserve)
 const stats=party.map(m=>{
  const p=d.list[m.species-1]
  const attacks=m.moves.map(id=>d.moves[id]).filter(a=>a&&a[2]&& !['Hidden Power','Weather Ball','Natural Gift','Judgment','Techno Blast','Multi-Attack','Dragon Rage','Sonic Boom','Night Shade','Seismic Toss','Super Fang','Counter','Mirror Coat','Metal Burst','Endeavor','Final Gambit','Psywave','Fissure','Guillotine','Horn Drill','Sheer Cold'].includes(a[0]))
  const physical=attacks.filter(a=>a[2]===2).length
  const special=attacks.length-physical
  return {p,m,attacks,physical,special,name:m.nickname||p.name}
 })
 const rows=available(d.g).map(t=>{
  const filter=pred=>stats.filter(s=>pred(factor(d.g,t,s.p.types))).map(s=>s.name)
  const weak=filter(x=>x>1),immune=filter(x=>!x),resist=filter(x=>x&&x<1)
  const offense=stats.filter(s=>s.attacks.some(a=>factor(d.g,a[1],[t])>1)).map(s=>s.name)
  const backups=members.filter(m=>m.reserve&&factor(d.g,t,d.list[m.species-1].types)<1).map(m=>m.nickname||d.list[m.species-1].name)
  return {t,weak,resist,immune,offense,backups}
 })
 const own=stats.flatMap(s=>s.p.types)
 return {stats,rows,unique:new Set(own).size,repeated:[...new Set(own.filter((t,i)=>own.indexOf(t)!==i))]}
}
export function report(d,members){
 const {stats,rows,unique,repeated}=evaluate(d,members)
 if(!stats.length)return '<p>Adicione um integrante ativo para iniciar a análise.</p>'
 const names=a=>a.map(esc).join(', ')||'—'
 const chips=a=>'<div class="chips">'+(a.map(badge).join('')||'Nenhum')+'</div>'
 const warnings=rows.filter(r=>r.weak.length>=2||r.weak.length&&!r.immune.length&&!r.resist.length)
 const count=pred=>stats.filter(pred).length
 const phys=count(s=>s.physical>s.special),spec=count(s=>s.special>s.physical)
 return `<h2>Análise estratégica</h2><p>${stats.length} ${stats.length===1?'ativo':'ativos'} · ${unique} ${unique===1?'tipo':'tipos diferentes'} · ${phys} com foco físico · ${spec} com foco especial · ${stats.length-phys-spec} mistos ou sem ataques</p>
 <p>${d.g===3?'Na geração III, o tipo do golpe determina a categoria.':'A categoria é individual por golpe.'} O foco compara a quantidade de golpes ofensivos registrados.</p>
 ${stats.map(s=>'<div class="panel note"><strong>'+esc(s.name)+'</strong> · '+s.physical+' físicos / '+s.special+' especiais<p>'+names(s.attacks.map(a=>a[0]+' ('+a[1]+')'))+'</p></div>').join('')}
 <h3>Pontos de atenção</h3>
 ${warnings.map(r=>'<div class="panel note">'+badge(r.t)+'<p>Fracos a este tipo: '+names(r.weak)+'. '+(r.resist.length+r.immune.length?'Troca defensiva possível entre os ativos — '+names([...r.resist,...r.immune])+'.':r.backups.length?'A reserva '+names(r.backups)+' resiste ou é imune.':'Nenhum ativo resiste. Considere incluir um tipo resistente.')+'</p></div>').join('')||'<p>Sem fraquezas compartilhadas ou desprotegidas por tipo.</p>'}
 <h3>Tipos repetidos na equipe</h3>${chips(repeated)}
 <h3>Sem cobertura super eficaz</h3>${chips(rows.filter(r=>!r.offense.length).map(r=>r.t))}
 <p>Compara ataques diretos de tipo fixo com defensores de tipo simples. Não calcula dano, Abilities, itens, efeitos de campo, golpes de dano fixo ou tipo variável.</p>
 ${rows.map(r=>'<details class="panel field"><summary>'+badge(r.t)+' · '+r.weak.length+' fracos · '+r.offense.length+' cobrem '+icon('chevron-down')+'</summary><p>Fraqueza · '+names(r.weak)+'<br>Resistência · '+names(r.resist)+'<br>Imunidade · '+names(r.immune)+'<br>Ataque eficaz · '+names(r.offense)+'</p></details>').join('')}`
}
