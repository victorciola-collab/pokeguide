import {available,badge,factor} from './types.js'
import {esc} from './views.js'
export function evaluate(d,members){
 const party=members.filter(m=>!m.reserve)
 const stats=party.map(m=>{
  const p=d.list[m.species-1]
  return {p,m,name:p.name}
 })
 const rows=available(d.g).map(t=>{
  const filter=pred=>stats.filter(s=>pred(factor(d.g,t,s.p.types))).map(s=>s.name)
  const weak=filter(x=>x>1),immune=filter(x=>!x),resist=filter(x=>x&&x<1)
  const offense=stats.filter(s=>s.p.types.some(a=>factor(d.g,a,[t])>1)).map(s=>s.name)
  const backups=members.filter(m=>m.reserve&&factor(d.g,t,d.list[m.species-1].types)<1).map(m=>d.list[m.species-1].name)
  return {t,weak,resist,immune,offense,backups}
 })
 const own=stats.flatMap(s=>s.p.types)
 return {stats,rows,unique:new Set(own).size,repeated:[...new Set(own.filter((t,i)=>own.indexOf(t)!==i))]}
}
export function potential(d,p){
 return available(d.g).filter(t=>p.types.some(a=>factor(d.g,a,[t])>1))
}
export function report(d,members){
 const {stats,rows,unique}=evaluate(d,members)
 if(!stats.length)return '<p>Adicione um integrante ativo para iniciar a análise.</p>'
 const names=a=>a.map(esc).join(', ')||'—'
 const risks=rows.filter(r=>r.weak.length).sort((a,b)=>b.weak.length-a.weak.length||a.resist.length+a.immune.length-b.resist.length-b.immune.length)
 const list=(label,group)=>group.length?'<h3>'+label+'</h3><div class="chips">'+group.map(r=>badge(r.t)).join('')+'</div>':''
 const shared=risks.filter(r=>r.weak.length>=2)
 const exposed=risks.filter(r=>!r.immune.length&&!r.resist.length)
 return '<h2>Análise estratégica</h2><p>'+stats.length+'/6 ativos · '+unique+(unique===1?' tipo':' tipos diferentes')+(stats.length<6?' · Equipe em formação':'')+'</p>'+
 (shared.length||exposed.length?'':'<p>Nenhuma fraqueza compartilhada ou sem resposta defensiva entre os ativos.</p>')+
 list('Dois ou mais vulneráveis',shared)+list('Sem resistência ou imunidade na equipe',exposed)+
 '<h3>Defesa por ameaça</h3><div class="threats">'+
 [...risks,...rows.filter(r=>!r.weak.length&&r.immune.length)].map(r=>'<section>'+badge(r.t)+'<div>'+
 (r.weak.length?'<div><b>Vulneráveis</b> '+names(r.weak)+'</div>':'')+
 (r.resist.length?'<div>Resistentes · '+names(r.resist)+'</div>':'')+
 (r.immune.length?'<div>Imunes · '+names(r.immune)+'</div>':'')+
 (r.backups.length&&exposed.includes(r)?'<div>Opção na reserva · '+names(r.backups)+'</div>':'')+'</div></section>').join('')+'</div>'+
 '<h2>Vantagem ofensiva potencial</h2><p>Considera ataques dos próprios tipos de cada integrante (STAB) contra alvos de um tipo. Depende dos golpes aprendidos. Abilities e campo podem alterar os resultados.</p>'+
 list('Sem vantagem por STAB',rows.filter(r=>!r.offense.length))+list('Apenas um atacante potencial',rows.filter(r=>r.offense.length===1))+
 stats.map(({p})=>'<div class="relation"><b>'+esc(p.name)+'</b><div class="chips">'+(potential(d,p).map(badge).join('')||'Sem vantagem de tipo')+'</div></div>').join('')
}
