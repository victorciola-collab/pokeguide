export function assert(ok,message='Dados inválidos ou incompatíveis.') {
  if (!ok) throw Error(message)
}

// Subconjunto do JSON Schema usado pelos três contratos locais.
export function matches(x,s,root=s) {
  if (s.$ref==='#/$defs/media') return matches(x,root.$defs.media,root)
  if (s.anyOf) return s.anyOf.some(a=>matches(x,a,root))
  if (s.enum) return s.enum.includes(x)
  switch(s.type) {
    case 'null': return x===null
    case 'number': return Number.isFinite(x)
    case 'integer': return Number.isSafeInteger(x)&&x>=s.minimum
    case 'boolean': return typeof x==='boolean'
    case 'string': return typeof x==='string' && x.length>=(s.minLength||0) && (!s.pattern||new RegExp(s.pattern).test(x))
    case 'array': return Array.isArray(x) && x.length>=s.minItems && x.every(a=>matches(a,s.items,root))
    case 'object': return !!x && typeof x==='object' && !Array.isArray(x) &&
      s.required.every(k=>Object.hasOwn(x,k)) && Object.keys(x).every(k=>Object.hasOwn(s.properties,k)&&matches(x[k],s.properties[k],root))
    default: return false
  }
}
export async function json(path){
  const url=new URL(path,document.baseURI)
  assert(url.origin===location.origin&&url.protocol===location.protocol)
  const response=await fetch(url,{redirect:'error',credentials:'omit',referrerPolicy:'no-referrer'})
  assert(response.ok,'Arquivo indisponível: '+path)
  return response.json()
}
function unique(list) {assert(new Set(list).size===list.length,'Identificador duplicado.')}
export const visuals=s=>[s,...s.objectives].flatMap(o=>o.images||[])
export function verifyGuide(g,schema){
  assert(matches(g,schema))
  const steps=g.chapters.flatMap(c=>c.steps)
  const refs=g.references.map(r=>r.id)
  for(const ref of g.references){
    const url=new URL(ref.url)
    assert(url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&
      ['bulbapedia.bulbagarden.net','github.com','www.pokemythology.net','www.serebii.net','pokeapi.co'].includes(url.hostname))
  }
  unique(refs)
  unique(g.chapters.map(c=>c.id))
  unique(steps.map(s=>s.id))
  unique(steps.flatMap(s=>s.objectives.map(o=>o.id)))
  unique(steps.flatMap(s=>[s.id,...s.objectives.map(o=>o.id),...visuals(s).map(m=>m.id),s.id+'-battles',s.id+'-encounters',...s.spoilers.map((_,i)=>s.id+'-'+i)]))
  for(const s of steps){
    for(const m of visuals(s))assert(m.src.startsWith('guides/'+g.gameId+'/media/')&&m.sources.every(r=>refs.includes(r)))
    for(const item of s.items) assert(s.objectives.some(o=>o.id===item.objectiveId&&!o.required))
    for(const o of [...s.objectives,...s.portNotes,...s.objectives.flatMap(o=>o.portNotes||[])])
      assert((o.references||[]).every(r=>refs.includes(r)))
  }
}
export function initial(){
  return {schemaVersion:1,settings:{theme:'dark',safe:false,spoilerChoice:true},lastGame:'',games:[]}
}
export const emptyPosition=()=>({anchor:'',offset:0,y:0})
export function start(gameId,step){
  return {gameId,currentStepId:step,visited:[step],completed:[],revealed:[],expanded:[],position:emptyPosition()}
}
export function validateState(state,schema){
  assert(matches(state,schema),'Formato de progresso inválido ou versão incompatível.')
  unique((state.books||[]).map(b=>b.game))
  for(const b of state.books||[]){
   unique(b.notes.map(n=>n.key));unique(b.favorites.map(f=>f.kind+':'+f.id))
   assert(b.notes.every(n=>n.text.length<=5000&&/^(adventure|(member|step):[a-z0-9-]+)$/.test(n.key)))
   assert(b.favorites.every(f=>f.id.length<=120&&f.label.length<=120&&(!['step','place','species'].includes(f.kind)||/^[a-z0-9-]+$/.test(f.id))))
  }
  unique((state.rosters||[]).map(r=>r.game))
  for(const r of state.rosters||[]){
    const max={emerald:386,firered:386,platinum:493,heartgold:493,black:649,black2:649,x:721,omegaruby:721,ultrasun:807}
    assert(Object.hasOwn(max,r.game)&&r.members.filter(m=>!m.reserve).length<=6)
    unique(r.members.map(m=>m.uid))
    for(const m of r.members){
     unique(m.moves)
     assert(/^[A-Za-z]+$/.test(m.nature)&&m.nature.length<=16&&/^[A-Za-z0-9 .'-]{1,60}$/.test(m.ability))
     assert(m.level<=100&&m.species<=max[r.game]&&m.moves.length<=4&&m.moves.every(n=>n<=(max[r.game]===386?354:max[r.game]===493?467:max[r.game]===649?559:max[r.game]===721?621:728))&&m.item.length<=80&&m.nickname.length<=40)
    }
  }
  unique(state.games.map(p=>p.gameId))
  assert(!state.lastGame||state.games.some(p=>p.gameId===state.lastGame))
  for(const p of state.games){
    for(const list of [p.completed,p.visited,p.revealed,p.expanded,p.collapsed||[]]) unique(list)
    assert(!p.collapsed?.some(id=>p.expanded.includes(id)))
    assert(p.visited.includes(p.currentStepId)&&p.position.y>=0)
  }
  return state
}
export function parseBackup(raw,schema,guides){
  assert(typeof raw==='string'&&raw.length<=10000000)
  const backup=JSON.parse(raw)
  assert(backup&&Object.keys(backup).length===4&&typeof backup.exportedAt==='string'&&Number.isFinite(Date.parse(backup.exportedAt)))
  assert(backup.format==='pokeguide' && backup.version===1 && typeof backup.exportedAt==='string')
  const state=validateState(backup.data,schema)
  // A versão antiga não distinguia o padrão ligado de uma escolha manual.
  if(!state.settings.spoilerChoice){
    state.settings.safe=false
    state.settings.spoilerChoice=true
  }
  for(const b of state.books||[]){
    const known=new Set(guides.get(b.game)?.map(s=>s.id))
    for(const f of b.favorites){
      if(f.kind==='species')assert(/^[1-9][0-9]{0,2}$/.test(f.id))
      if(['step','place'].includes(f.kind))assert(known.has(f.id))
    }
    for(const n of b.notes)if(n.key.startsWith('step:'))assert(known.has(n.key.slice(5)))
  }
  for(const p of state.games){
    assert(!p.position.anchor||/^goal-[a-z0-9-]+$/.test(p.position.anchor))
    const steps=guides.get(p.gameId)
    assert(steps,'Guia indisponível nesta versão.')
    const ids=steps.map(s=>s.id)
    const goals=steps.flatMap(s=>s.objectives.map(o=>o.id))
    assert([...p.visited,p.currentStepId].every(id=>ids.includes(id)) &&
      [...p.completed,...p.expanded,...p.collapsed||[]].every(id=>goals.includes(id)) &&
      p.revealed.every(id=>ids.includes(id)||goals.includes(id)||steps.some(s=>(s.battles&&id===s.id+'-battles')||(id===s.id+'-encounters')||visuals(s).some(m=>m.id===id)||s.spoilers.some((_,i)=>id===s.id+'-'+i))),
      'O backup contém etapas ou objetivos desconhecidos.')
  }
  return state
}
export const backup=data=>JSON.stringify({format:'pokeguide',version:1,exportedAt:new Date().toISOString(),data},null,2)
export function write(storage,key,state){
  const raw=JSON.stringify(state)
  storage.setItem(key,raw)
  assert(storage.getItem(key)===raw,'Falha ao confirmar a gravação.')
}
export function toggle(list,id){
  const i=list.indexOf(id)
  if(i<0) list.push(id)
  else list.splice(i,1)
}
export function isOpen(p,id){
  return !p.collapsed?.includes(id)
}
export function setOpen(p,id,open){
  p.expanded=p.expanded.filter(k=>k!==id)
  p.collapsed=(p.collapsed||[]).filter(k=>k!==id)
  if(!open)p.collapsed.push(id)
}
export function checkGoal(p,id){
  toggle(p.completed,id)
}
export const complete=(s,p)=>s.objectives.every(o=>!o.required||p.completed.includes(o.id))
export function setStage(p,s,done){
  for(const o of s.objectives)if(o.required&&p.completed.includes(o.id)!==done)checkGoal(p,o.id)
}
export function jump(p,steps,index,complete=false){
  if(complete){
    const mandatory=steps.slice(0,index).flatMap(s=>s.objectives.filter(o=>o.required).map(o=>o.id))
    for(const id of mandatory)if(!p.completed.includes(id))checkGoal(p,id)
  }
  const id=steps[index].id
  if(p.currentStepId!==id){
    p.position=emptyPosition()
    p.currentStepId=id
  }
  if(!p.visited.includes(id))p.visited.push(id)
}
export function progress(steps,p){
  const required=steps.filter(s=>!s.category||s.category==='campaign').flatMap(s=>s.objectives.filter(o=>o.required))
  const done=required.filter(o=>p?.completed.includes(o.id)).length
  return {done,total:required.length,percent:required.length?Math.round(done*100/required.length):0}
}
export function visible(s,p,safe){return !safe||p?.visited.includes(s.id)||p?.revealed.includes(s.id)}
