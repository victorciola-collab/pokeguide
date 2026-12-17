import {assert,json,verifyGuide,matches,initial,validateState,parseBackup,backup,write,toggle,start,jump,progress,visible} from '../js/core.js'
const log=document.querySelector('#log')
let count=0,failed=0
function test(name,fn){
 try{fn();count++;log.textContent+='✓ '+name+'\n'}
 catch(e){failed++;log.textContent+='FALHA '+name+' '+e.message+'\n'}
}
function rejects(fn){try{fn()}catch{return}throw Error('Deveria rejeitar')}
const [guide,gs,ps,cat,cs]=await Promise.all(['emerald/guide','schemas/guide.schema','schemas/progress.schema','catalog','schemas/catalog.schema'].map(x=>json('../guides/'+x+'.json')))
const steps=guide.chapters.flatMap(c=>c.steps)
const state=initial(),p=start('emerald',steps[0].id)
state.games.push(p);state.lastGame='emerald'
const guides=new Map([['emerald',steps]])
test('Catálogo e nove jogos',()=>assert(matches(cat,cs)&&cat.games.length===9&&cat.games.filter(g=>g.status==='available').length===2))
test('Guia válido',()=>verifyGuide(guide,gs))
test('Objetivo duplicado',()=>{const g=structuredClone(guide);g.chapters.push({...g.chapters[0],id:'copy'});rejects(()=>verifyGuide(g,gs))})
test('Dados incompletos',()=>rejects(()=>validateState({},ps)))
test('Consulta livre por padrão',()=>assert(!state.settings.safe&&!visible(steps[1],p,true)&&visible(steps[1],p,false)))
test('Revelar localização',()=>{p.revealed.push(steps[1].id);assert(visible(steps[1],p,true))})
test('Marcar e desmarcar',()=>{toggle(p.completed,'clock');assert(progress(steps,p).done===1);toggle(p.completed,'clock');assert(!progress(steps,p).done)})
test('Opcional não soma',()=>{toggle(p.completed,'pc');assert(progress(steps,p).percent===0)})
test('Estou aqui sem conclusão',()=>{jump(p,steps,2);assert(!progress(steps,p).done&&p.currentStepId===steps[2].id)})
test('Estou aqui preserva opcionais e não coleta itens',()=>{jump(p,steps,3,true);assert(p.completed.includes('pc')&&!p.completed.includes('gift')&&!p.completed.includes('heal')&&progress(steps,p).done===7)})
test('Backup e posição',()=>{p.position={anchor:'goal-find',offset:-7,y:340};assert(JSON.stringify(parseBackup(backup(state),ps,guides))===JSON.stringify(state))})
test('Arquivo inválido',()=>rejects(()=>parseBackup('{',ps,guides)))
test('ID desconhecido',()=>{const s=structuredClone(state);s.games[0].completed.push('unknown');rejects(()=>parseBackup(backup(s),ps,guides))})
test('Falha de gravação',()=>rejects(()=>write({setItem(){throw Error()}},'test',state)))
test('Gravação não confirmada',()=>rejects(()=>write({setItem(){},getItem(){return null}},'test',state)))
test('Progresso isolado e restaurado',()=>{const db=new Map();write({setItem:db.set.bind(db),getItem:db.get.bind(db)},'test',state);assert(validateState(JSON.parse(db.get('test')),ps).games[0].completed.includes('clock'))})
test('Reordenação preserva objetivos',()=>assert(progress([...steps].reverse(),p).done===7))
test('Mudança de etapa limpa posição',()=>{jump(p,steps,0);assert(!p.position.y&&p.completed.includes('clock'))})
const {checkGoal,isOpen,setOpen,visuals}=await import('../js/core.js')
const {media}=await import('../js/views.js')
test('A conclusão mantém os detalhes abertos',()=>{
 const q=start('emerald',steps[0].id)
 assert(isOpen(q,'clock'))
 checkGoal(q,'clock');assert(isOpen(q,'clock'))
 checkGoal(q,'clock');assert(isOpen(q,'clock'))
})
test('Escolhas manuais sobrevivem à navegação e ao backup',()=>{
 const s=initial(),q=start('emerald',steps[0].id)
 s.games.push(q)
 checkGoal(q,'clock');setOpen(q,'clock',true);setOpen(q,'north',false)
 jump(q,steps,1);jump(q,steps,0)
 const restored=parseBackup(backup(s),ps,guides).games[0]
 assert(isOpen(restored,'clock')&&!isOpen(restored,'north'))
})
test('Formato 0.1.0 sem collapsed',()=>{
 const s=initial(),q=start('emerald',steps[0].id)
 s.games.push(q);q.completed.push('clock');q.expanded.push('clock')
 assert(!('collapsed' in q)&&isOpen(parseBackup(backup(s),ps,guides).games[0],'clock'))
})
test('Quatro etapas ilustradas, imagens em etapa e objetivo',()=>assert(steps.slice(0,4).every(s=>visuals(s).length)&&steps.some(s=>s.images?.length)&&steps.some(s=>s.objectives.some(o=>o.images?.length))))
test('Recusar origens externas, travessia e fontes desconhecidas',()=>{
 for(const bad of [{src:'https://example.com/i.png'},{src:'guides/emerald/media/../i.png'},{src:'guides/firered/media/i.svg'},{sources:['missing']},{width:0},{alt:''}]){
  const g=structuredClone(guide)
  Object.assign(visuals(g.chapters[0].steps[0])[0],bad)
  rejects(()=>verifyGuide(g,gs))
 }
})
test('Imagem protegida não expõe arquivo, legenda ou descrição',()=>{
 const o=steps[3].objectives[1],m=o.images[0],q=start('emerald',steps[3].id)
 const html=media(o,q,true)
 assert(!html.includes('<img')&&![m.src,m.alt,m.caption].some(t=>html.includes(t)))
 q.revealed.push(m.id)
 assert(media(o,q,true).includes(m.src))
})
test('Sprites usam renderização pixelada',()=>{
 const m={...visuals(steps[0])[0],kind:'pokemon-sprite'}
 assert(media({images:[m]},p,true).includes('class="pixel"'))
})
const campaign=steps.flatMap(s=>s.objectives)
const {guideView,chapters}=await import('../js/views.js')
test('Campanha do início ao registro, sem pós-jogo',()=>{
 assert(guide.chapters.length===14&&guide.chapters.every(c=>c.category==='campaign'))
 assert(steps.length===71&&steps[0].id==='littleroot-town'&&steps.at(-1).id==='hall-of-fame')
 assert(campaign.length===143&&campaign.filter(o=>o.required).length===108)
 assert(steps.every(s=>s.objectives.some(o=>o.required)))
})
test('IDs e instruções sem duplicação',()=>{
 for(const field of ['id','summary','details'])assert(new Set(campaign.map(o=>o[field].trim())).size===campaign.length)
 assert(campaign.every(o=>o.details.length>=60&&o.references.length))
})
test('Oito líderes, insígnias e níveis máximos de Emerald',()=>{
 const gyms=steps.filter(s=>s.gym)
 assert(gyms.map(s=>s.gym.leader).join('|')==='Roxanne|Brawly|Wattson|Flannery|Norman|Winona|Tate e Liza|Juan')
 assert(new Set(gyms.map(s=>s.gym.badge)).size===8)
 assert(gyms.map(s=>Math.max(...s.battles[0].members.map(t=>Number(t.match(/Nv\. (\d+)/)[1])))).join()==='15,19,24,29,31,33,42,46')
})
test('Marcos na ordem da campanha',()=>{
 let last=-1
 for(const id of ['route-103','lab-return','rustboro-gym','rusturf-rescue','granite-cave','slateport-city','mauville-gym','rusturf-open','meteor-falls','mt-chimney','lavaridge-gym','petalburg-gym','surf','weather-institute','fortree-gym','mt-pyre','magma-hideout','slateport-harbor','aqua-hideout','mossdeep-gym','space-center','seafloor-chamber','origin','sky-pillar','sootopolis-gym','victory-road','league-gates','sidney','phoebe','glacia','drake','champion','hall-of-fame']){
  const next=steps.findIndex(s=>s.id===id)
  assert(next>last,id);last=next
 }
})
test('Oito HMs e equipes da Liga',()=>{
 for(let i=1;i<=8;i++)assert(campaign.some(o=>JSON.stringify(o).includes('HM0'+i)))
 assert(steps.slice(-6,-1).map(s=>s.battles[0].members.length).join()==='5,5,5,5,6')
 assert(steps.at(-2).battles[0].boss==='Wallace')
})
test('Backup completo da demonstração mantém objetivos e recalcula a campanha',()=>{
 const s=initial(),q=start('emerald','route-103')
 s.games.push(q);s.lastGame='emerald'
 q.completed=['clock','neighbor','north','bag','birch','lab','cross','find','battle','return','pc']
 q.visited=['littleroot-town','route-101','oldale-town','route-103']
 q.revealed=['route-103-0','visual-iniciais'];q.collapsed=['gift']
 const restored=parseBackup(backup(s),ps,guides).games[0]
 assert(progress(steps,restored).done===10&&progress(steps,restored).percent===9&&restored.completed.includes('pc'))
 assert(restored.currentStepId==='route-103'&&restored.revealed.includes('visual-iniciais'))
})
test('Estou aqui não conclui opcionais nem o objetivo final',()=>{
 const q=start('emerald',steps[0].id)
 jump(q,steps,steps.length-1,true)
 assert(q.completed.length===107&&campaign.filter(o=>!o.required).every(o=>!q.completed.includes(o.id)))
 checkGoal(q,'register-team')
 assert(progress(steps,q).percent===100)
})
test('Equipes e locais não aparecem no índice protegido ou na ficha fechada',()=>{
 const mapped=guide.chapters.flatMap((c,chapter)=>c.steps.map(s=>({...s,chapter})))
 const q=start('emerald',steps[0].id),ctx={index:0,steps:mapped,p:q,safe:true,guide}
 assert(!chapters(ctx).includes('Hall of Fame')&&!chapters(ctx).includes('Sky Pillar'))
 for(const [index,s] of mapped.entries()){
  const html=guideView({...ctx,index})
  if(s.battles)assert(!html.includes(s.battles[0].members[0])&&guideView({...ctx,index,safe:false}).includes(s.battles[0].members[0]))
  if(s.encounters)assert(!html.includes(s.encounters[0]))
 }
})
test('Cada piso de Sootopolis cobre o gelo uma vez e termina no centro',()=>{
 const floors=[['#..','...','..#'],['.......','.#...#.','.......'],['..#........','......#..#.','.#..#......','........#..']]
 const obj=steps.find(s=>s.id==='sootopolis-gym').objectives[0]
 floors.forEach((grid,i)=>{
  const center=(grid[0].length-1)/2,route=obj.details.split('Piso '+(i+1))[1].split('\n')[0].trim()
  assert(obj.images[i].alt.includes(route))
  let x=center,y=grid.length-1
  const seen=new Set([x+','+y])
  for(const [dir,n] of route.split(' '))for(let j=0;j<Number(n);j++){
   x+=({'←':-1,'→':1}[dir]||0);y+=({'↑':-1,'↓':1}[dir]||0)
   assert(grid[y]?.[x]==='.'&&!seen.has(x+','+y));seen.add(x+','+y)
  }
  assert(x===center&&y===0&&seen.size===grid.join('').replaceAll('#','').length)
 })
})
const {available,factor}=await import('../js/types.js')
test('Tipos históricos e matriz',()=>{
 for(let g=1;g<=9;g++){
  assert(available(g).length===(g===1?15:g<6?17:18))
  for(const a of available(g))for(const d of available(g))assert([0,.5,1,2].includes(factor(g,a,[d])))
 }
 assert(factor(1,'Ghost',['Psychic'])===0&&factor(2,'Ghost',['Psychic'])===2)
 assert(factor(1,'Ice',['Fire'])===1&&factor(1,'Bug',['Poison'])===2&&factor(1,'Poison',['Bug'])===2)
 assert(factor(5,'Dark',['Steel'])===.5&&factor(6,'Dark',['Steel'])===1)
})
const {portHint}=await import('../js/port.js')
test('Dicas restritas ao port e à versão',()=>assert(portHint('emerald','0.6.0','route-101')&&!portHint('emerald','0.5.0','route-101')&&!portHint('platinum','0.6.0','route-101')))
const {groups}=await import('../js/types.js')
test('Imunidades e efeitos duplos',()=>{
 assert(groups(3,['Water','Ground'])[4].includes('Grass')&&factor(3,'Electric',['Water','Ground'])===0)
 assert(factor(4,'Grass',['Fire','Flying'])===.25&&factor(4,'Water',['Water','Water'])===.5)
})
const {addMember,active,timeline,loadDex}=await import('../js/dex.js')
const hasDex=(await json('../version.json')).dex===true
let em
if(hasDex){
 const pt=await json('../guides/platinum/dex.json')
 em=await json('../guides/emerald/dex.json')
test('Dados históricos de Emerald e Platinum',()=>{
 assert(em.list.length===386&&pt.list.length===493)
 assert(em.list[34].types[0]==='Normal'&&pt.list[93].abilities[0]==='Levitate'&&pt.list[24].stats[2]===30)
 assert(em.list[251].evo[0].level===16&&pt.list[386].evo[0].level===18)
 assert(em.list[251].level.some(([l,m])=>l===6&&em.moves[m][0]==='Absorb'))
 assert(pt.list[386].level.some(([l,m])=>l===9&&pt.moves[m][0]==='Absorb'))
 assert(timeline(em.list[251],5).left===1)
})
test('Ativos, reserva e backup',()=>{
 const a=initial(),r={game:'emerald',members:[]}
 a.rosters=[r]
 for(let i=0;i<7;i++)addMember(r,em.list[i])
 assert(active(r).length===6&&r.members[6].reserve&&parseBackup(backup(a),ps,guides).rosters[0].members.length===7)
})
const {evolve,family}=await import('../js/dex.js')
test('Linha evolutiva mantém ancestrais, ramos e requisitos da edição',()=>{
 const middle=family(em,em.list[1]),branches=family(em,em.list[132])
 assert(middle.includes('Bulbasaur')&&middle.includes('Ivysaur</strong>')&&middle.includes('Venusaur')&&middle.includes('Nv. 32'))
 assert(['Vaporeon','Jolteon','Flareon','Espeon','Umbreon','Water Stone','amizade'].every(n=>branches.includes(n))&&!branches.includes('Leafeon'))
 assert(family(pt,pt.list[132]).includes('Leafeon')&&family(em,em.list[63]).includes('Troca'))
})
test('Evolução mantém Ability disponível mesmo ao mudar de posição',()=>{
 const m={species:1,ability:'A',level:30,nature:'Hardy',uid:'sample'}
 evolve({list:[{abilities:['A'],evo:[{to:2}]},{abilities:['B','A']}]},m,2)
 assert(m.ability==='A'&&m.level===30&&m.uid==='sample'&&m.nature==='Hardy')
})
test('Evolução preserva integrante, reserva e dados legados',()=>{
 const m={species:252,level:16,ability:'Overgrow',uid:'antigo',reserve:true,nature:'Hardy',nickname:'Teste',moves:[71],item:'Potion'}
 const before=JSON.stringify({...m,species:253})
 evolve(em,m,253);assert(JSON.stringify(m)===before)
 rejects(()=>evolve(em,m,1))
})
const {evaluate}=await import('../js/analysis.js')
test('Cobertura ofensiva, reservas e categorias',()=>{
 const a=evaluate(em,[{species:260,moves:[89,57,45]},{species:257,moves:[],reserve:true}])
 assert(a.stats.length===1&&JSON.stringify(a.rows)===JSON.stringify(evaluate(em,[{species:260,moves:[]},{species:257,reserve:true}]).rows))
 assert(a.rows.find(r=>r.t==='Electric').immune.length===1&&a.rows.find(r=>r.t==='Fire').offense.length===1)
 assert(em.moves[44][2]===3&&pt.moves[44][2]===2)
})
}
const {book,changeFavorite,setNote}=await import('../js/book.js')
test('Favoritos e notas independentes no backup',()=>{
 const a=initial(),b=book(a,'emerald',true)
 changeFavorite(b,'species','252','Treecko');setNote(b,'adventure','Voltar aqui')
 const c=parseBackup(backup(a),ps,guides)
 assert(book(c,'emerald').notes[0].text==='Voltar aqui'&&book(c,'emerald').favorites.length===1&&!book(c,'platinum').notes.length)
})
const sinnoh=await json('../guides/platinum/guide.json'), route=sinnoh.chapters.flatMap(c=>c.steps)
test('Platinum · ordem dos líderes, HMs e conclusão',()=>{
 verifyGuide(sinnoh,gs)
 assert(route.length===57&&route.at(-1).id==='hall'&&route.filter(s=>s.gym).map(s=>s.gym.leader).join()==='Roark,Gardenia,Fantina,Maylene,Crasher Wake,Byron,Candice,Volkner')
 for(let n=1;n<=8;n++)assert(JSON.stringify(route).includes('HM0'+n))
})
test('Dois guias no mesmo backup',()=>{
 const a=initial();a.games=[start('platinum','twinleaf'),start('emerald','route-103')]
 const b=parseBackup(backup(a),ps,new Map([...guides,['platinum',route]]))
 assert(b.games[1].currentStepId==='route-103'&&b.games[0].currentStepId==='twinleaf')
})
const packs=await json('../guides/sizes.json'),ids=await json('../guides/index.json')
test('Índice local e pacotes da edição',()=>{
 assert(Object.keys(packs).length===(hasDex?11:2))
 for(const g of [guide,sinnoh])for(const s of g.chapters.flatMap(c=>c.steps)){
  const [,goals,count]=ids[g.gameId].find(x=>x[0]===s.id)
  assert(goals.length===s.objectives.length&&s.objectives.every(o=>goals.includes(o.id)&&goals.slice(0,count).includes(o.id)===o.required))
 }
})
const {effect}=await import('../js/abilities.js')
if(hasDex)for(const game of cat.games){

 const d=await json('../guides/'+game.id+'/dex.json')
 test('Efeitos das Abilities · '+game.title,()=>assert(d.list.every(p=>p.abilities.every(a=>!effect(d.abilityIds[a],d.g).startsWith('Efeito não')))))
 test('Evoluções por região · '+game.title,()=>{
  const places=d.list[132].evo.map(x=>x.rule).join()
  assert(places.includes('Eterna Forest')===(game.id==='platinum'))
  if(['black','black2'].includes(game.id))assert(places.includes('Pinwheel Forest'))
  if(game.id==='ultrasun')assert(places.includes('Lush Jungle')&&!d.list[789].evo.some(e=>e.to===792))
 })
 test('Integridade · '+game.title,()=>assert(d.game===game.id&&d.list.every((p,i)=>p.id===i+1&&p.stats.length===6&&p.abilities.length&&p.evo.every(e=>d.list[e.to-1])&&p.level.length&&[...p.level.map(x=>x[1]),...p.machine,...p.tutor,...p.egg].every(m=>d.moves[m]))))
}
test('Backup conjunto · guias, equipe, versão do port, preferências e caderno',()=>{
 const a=initial(),r={game:'emerald',members:[]}
 a.games=[start('emerald','route-103'),start('platinum','wake')];a.lastGame='platinum'
 a.settings.port='0.6.0';a.rosters=[r];const m=addMember(r,hasDex?em.list[251]:{id:252,abilities:['Overgrow']});m.moves=[71];m.level=12
 const b=book(a,'emerald',true);setNote(b,'member:'+m.uid,'Revisar golpes')
 changeFavorite(b,'item','potion','Potion')
 const next=parseBackup(backup(a),ps,new Map([...guides,['platinum',route]]))
 assert(JSON.stringify(a)===JSON.stringify(next))
})
test('Backup com chaves extras e data inválida',()=>{
 const data=JSON.parse(backup(initial()))
 rejects(()=>parseBackup(JSON.stringify({...data,unexpected:1}),ps,guides))
 rejects(()=>parseBackup(JSON.stringify({...data,exportedAt:'inválida'}),ps,guides))
})
test('Referência fora das fontes permitidas',()=>{
 const altered=structuredClone(guide)
 altered.references[0].url='https://example.org/'
 rejects(()=>verifyGuide(altered,gs))
})
test('Backup com nota de etapa inexistente',()=>{
 const a=initial()
 setNote(book(a,'emerald',true),'step:missing','Teste')
 rejects(()=>parseBackup(backup(a),ps,guides))
})
const {note:noteField,fav:star}=await import('../js/book.js')
test('Notas e favoritos são tratados como texto',()=>{
 const b=book(initial(),'platinum',true)
 const literal='</textarea><b id="unexpected">texto</b>'
 setNote(b,'adventure',literal)
 const template=document.createElement('template')
 template.innerHTML=noteField(b,'adventure','Notas')+star(b,'item',literal,literal)
 assert(!template.content.querySelector('#unexpected')&&template.content.querySelector('textarea').value===literal)
})
test('Backup antigo sem equipe, caderno ou ajustes novos',()=>{
 const a=initial()
 a.games=[start('emerald','littleroot-town')];a.lastGame='emerald'
 assert(parseBackup(backup(a),ps,guides).lastGame==='emerald')
})
if(!hasDex){
 const {toolView}=await import('../js/tools.js')
 test('Edição pública sem consultas às bases privadas',()=>{
  const ctx={gameId:'emerald',dexEnabled:true}
  assert(toolView('tools',ctx).includes('#/dex'))
  assert([guide,sinnoh].every(g=>g.chapters.every(c=>c.steps.every(s=>!s.encounters))))
 })
}
const {request}=await import('../js/download.js')
const {checked}=await import('../js/storage.js')
const {tables,expected}=await import('../js/data-source.js')
test('Manifesto de dados sem registros',()=>assert(Object.keys(tables).length===25&&cat.games.every(g=>expected[g.id]?.[1].length===64)))
for(const [label,get,reason] of [
 ['API indisponível',async()=>new Response('',{status:503}),'network'],
 ['Limite de uso',async()=>new Response('',{status:429}),'limit'],
 ['Resposta excessiva',async()=>new Response('abc'),'integrity']
]){
 const result=await request('test',2,get).catch(e=>e.message)
 test(label,()=>assert(result===reason))
}
const integrity=await checked('emerald',new Uint8Array(expected.emerald[0])).catch(e=>e.message)
test('Rejeição de pacote adulterado do mesmo tamanho',()=>assert(integrity==='integrity'))
let options
await request('test',2,async(_,o)=>{options=o;return new Response('ok')})
test('Consultas sem credenciais, referenciador, corpo ou redirecionamento',()=>assert(options.credentials==='omit'&&options.referrerPolicy==='no-referrer'&&options.redirect==='error'&&!options.body))
const {setStage,complete}=await import('../js/core.js')
test('Conclusão por etapa mantém opcionais e aceita progresso parcial',()=>{
 const q=start('emerald',steps[0].id)
 q.completed=['clock']
 assert(!complete(steps[0],q))
 setStage(q,steps[0],true)
 assert(complete(steps[0],q)&&q.completed.length===3&&!q.completed.includes('pc'))
 checkGoal(q,'pc');setStage(q,steps[0],false)
 assert(q.completed.join()==='pc')
})
test('Preferência explícita de spoilers sobrevive ao backup',()=>{
 const a=initial();a.settings.safe=true
 assert(parseBackup(backup(a),ps,guides).settings.safe)
 delete a.settings.spoilerChoice
 assert(!parseBackup(backup(a),ps,guides).settings.safe)
})
test('Chegada, saída e somente opcionais com checkbox nas 128 etapas',()=>{
 for(const g of [guide,sinnoh]){
  const list=g.chapters.flatMap((c,chapter)=>c.steps.map(s=>({...s,chapter})))
  for(const [index,s] of list.entries()){
   const html=guideView({guide:g,steps:list,p:start(g.gameId,s.id),index,safe:false})
   assert(s.description.length>20&&s.departure.length>20&&html.includes('data-action="finish"'))
   assert((html.match(/data-goal=/g)||[]).length===s.objectives.filter(o=>!o.required).length)
  }
 }
})
const {encounterTable}=await import('../js/encounters.js')
const {contentBytes}=await import('../js/packages.js')
const {sourceKey}=await import('../js/storage.js')
test('Tabela de encontros preserva varas, condições, níveis e destino',()=>{
 const methods=['Surf','Super Rod','Old Rod','Good Rod','Honey Tree','A pé']
 const fake={game:'emerald',list:[{id:1,name:'Exemplo',types:['Water'],where:methods.map(m=>'Teste · '+m)}]}
 const html=encounterTable(fake,{},['Teste'],new Map([['1|Teste · Surf',new Set(['10–12','18'])]]))
 assert((html.match(/Teste/g)||[]).length===1&&methods.every(m=>html.includes(m))&&html.includes('10–12, 18')&&html.includes('Condicional'))
 assert(html.indexOf('A pé')<html.indexOf('Surf')&&html.includes('#/dex/emerald/1')&&html.includes('rowspan="6"'))
})
test('Uma cópia de cada tabela compartilhada por instalação',()=>{
 const key=sourceKey+'moves'
 assert(contentBytes(100,[key,key,'game:emerald','pending:x','game:platinum'])===100+tables.moves[0]+expected.emerald[0]+expected.platinum[0])
})
test('Saída antes dos complementos e alternativas das Routes 110 e 119',()=>{
 const list=guide.chapters.flatMap((c,chapter)=>c.steps.map(s=>({...s,chapter})))
 for(const id of ['route-110','rival-119']){
  const index=list.findIndex(s=>s.id===id),step=list[index]
  const html=guideView({guide,steps:list,p:start('emerald',id),index,safe:false})
  assert(!html.includes('Como seguir')&&html.indexOf(step.departure)>=0&&html.indexOf(step.departure)<html.indexOf('Batalhas'))
  for(const b of step.battles){
   for(const name of step.battles.flatMap(a=>a.members.map(m=>m.split(' · ')[0])))if(b.strategy.includes(name))assert(b.members.some(m=>m.startsWith(name+' · ')))
  }
 }
 assert(factor(3,'Electric',['Water','Flying'])===4&&factor(3,'Grass',['Water','Ground'])===4&&factor(3,'Flying',['Fire','Fighting'])===2&&factor(3,'Fire',['Water','Grass'])===1)
})
log.textContent+=count+' passaram, '+failed+' falharam'
document.body.dataset.result=failed?'erro':'ok'
