// Conversão determinística da revisão conferida. Uma edição por execução.
export const games={emerald:[9,6,3,386],platinum:[14,9,4,493],firered:[10,7,3,386],heartgold:[15,10,4,493],black:[17,11,5,649],black2:[21,14,5,649],x:[23,15,6,721],omegaruby:[25,16,6,721],ultrasun:[29,18,7,807]}
export function compile(game,data){
 const [v,vg,g,max]=games[game]
 const index=(n,k=1,filter=()=>true)=>Object.fromEntries(data[n].filter(filter).map(r=>[r[0],r[k]]))
 const names=n=>index(n,2,r=>r[1]==9)
 const cap=s=>s[0].toUpperCase()+s.slice(1)
 const species=names('pokemon_species_names'),moves=names('move_names'),abilities=names('ability_names'),items=names('item_names'),locations=names('location_names')
 const gens=index('version_groups',2),order=index('version_groups',3),type=index('types'),prev=index('pokemon_species',3),chains=index('pokemon_species',4)
 const method=index('encounter_methods'),slots=index('encounter_slots',2),areas=index('location_areas')
 const stats=['','HP','Attack','Defense','Sp. Atk','Sp. Def','Speed']
 const nature=Object.fromEntries(data.natures.map(([,n,d,i])=>[cap(n),d===i?'Neutra':'↑ '+stats[i]+' · ↓ '+stats[d]]))
 const methods={walk:'A pé',surf:'Surf','old-rod':'Old Rod','good-rod':'Good Rod','super-rod':'Super Rod',gift:'Presente','gift-egg':'Ovo','rock-smash':'Rock Smash',static:'Encontro fixo',seaweed:'Algas','honey-tree':'Honey Tree',headbutt:'Headbutt','dark-grass':'Grama escura','grass-spots':'Grama em movimento'}
  const historical=(base,slot,value)=>{
   const map={}
   const set=(id,k,n)=>{(map[id]??={})[k]=n}
   for(const r of data[base])set(r[0],r[slot],r[value])
   const seen=new Set()
   for(const r of data[base+'_past'].filter(r=>+r[1]>=g).sort((a,b)=>b[1]-a[1])){
    if(base==='pokemon_types'&&!seen.has(r[0]+':'+r[1])){map[r[0]]={};seen.add(r[0]+':'+r[1])}
    set(r[0],r[slot+1],r[value+1])
   }
   return id=>Object.entries(map[id]||{}).filter(([key,value])=>value&&!(base==='pokemon_abilities'&&g<5&&+key===3)).map(([,value])=>value)
  }
  const statsOf=historical('pokemon_stats',1,2),typesOf=historical('pokemon_types',2,1),abilitiesOf=historical('pokemon_abilities',3,1)
  const form=id=>id===386&&v===9?10003:id===386&&v===10?10001:id
  const list=Array.from({length:max},(_,i)=>{
   const id=i+1,f=form(id)
   const mon={id,name:species[id],types:typesOf(f).map(t=>cap(type[t])),stats:statsOf(f).slice(0,6).map(Number),abilities:abilitiesOf(f).map(a=>abilities[a]),chain:+chains[id],level:[],egg:[],tutor:[],machine:[],where:[],evo:[]}
   if(id===386&&f!==id)mon.name+=f===10003?' (Speed)':' (Attack)'
   if(mon.stats.length!==6||!mon.name||!mon.abilities.length||!mon.types.length||mon.types.includes('Fairy')&&g<6)throw Error(game+' '+JSON.stringify(mon))
   return mon
  })
  const historicalMoves={}
  for(const [id,vgChange,t] of data.move_changelog.filter(r=>r[2]&&+order[r[1]]>+order[vg]).sort((a,b)=>order[b[1]]-order[a[1]]))historicalMoves[id]=t
  const moveset={}
  for(const [id,,introduced,t,,,,,,cls] of data.moves){
   if(+introduced>g||+id>10000)continue
   const tid=historicalMoves[id]||t
   moveset[id]=[moves[id],cap(type[tid]),+cls===1?0:g<4?(+tid<=9?2:3):+cls]
  }
  const tm=Object.fromEntries(data.machines.filter(r=>r[1]==vg).map(([n,,,m])=>[m,(n>=101?'HM':'TM')+String(n%100).padStart(2,'0')]))
  for(const [pid,group,m,k,l] of data.pokemon_moves){
   if(+group!==vg||!moveset[m])continue
   const id=+pid===form(386)?386:+pid
   if(id>max||form(id)!==+pid)continue
   const p=list[id-1]
   if(k==1)p.level.push([+l,+m])
   if(k==2)p.egg.push(+m)
   if(k==3)p.tutor.push(+m)
   if(k==4&&tm[m])p.machine.push(+m)
  }
  for(const [_,ver,area,slot,pid,lo,hi] of data.encounters){
   if(ver!=v||+pid>max)continue
   const loc=locations[areas[area]],how=method[slots[slot]]
   if(!loc||!how)continue
   const p=list[pid-1],m=methods[how]||how.replaceAll('-',' ')
   const row=loc+' · '+({'npc trade':'Troca com personagem','wailmer pail':'Wailmer Pail','devon scope':'Devon Scope','feebas tile fishing':'Pesca em casas específicas','roaming grass':'Itinerante na grama','roaming water':'Itinerante na água'}[m]||m)
   if(!p.where.includes(row))p.where.push(row)
  }
  for(const r of data.pokemon_evolution){
   const [,target,k,group,,stone,l,sex,loc,held,time,known,typ,happy,beauty,aff,relative,party,partyType,trade,rain,flip]=r
   const id=+target,from=+prev[id]
   if(!from||from>max||id>max||+order[group]>+order[vg]||+group>=19||r[26]&&+r[26]>10000||r[27]&&+r[27]>10000)continue
   if([462,476,470,471].includes(id)&&+group!==({9:8,14:11,18:17}[vg]||vg))continue
   if(vg===18&&[792,26,103,105].includes(id))continue
   if([462,476,470,471].includes(id)&&vg===10)continue
   const special=({462:'Mt. Coronet',476:'Mt. Coronet',470:'Moss Rock · Eterna Forest',471:'Ice Rock · Route 217'})[id]
   const rule=[l?'Nv. '+l:k==1?'Subir de nível':k==2?'Troca':k==3?'Usar '+items[stone]:k==4?'Evoluir Nincada no nível 20 com vaga livre'+(g>=4?' e uma Poké Ball comum':''):'',sex?(sex==1?'fêmea':'macho'):'',held?'segurando '+items[held]:'',time?({day:'dia',night:'noite',dusk:'entardecer'}[time]||time):'',known?'sabendo '+moves[known]:'',happy?'amizade ≥ 220':'',beauty?'Beauty ≥ '+beauty:'',aff?'afeição ≥ '+aff:'',typ?'golpe de '+cap(type[typ]):'',relative!==''?'Attack '+({'1':'>','0':'=','-1':'<'})[relative]+' Defense':'',party?species[party]+' na equipe':'',partyType?cap(type[partyType])+' na equipe':'',trade?'por '+species[trade]:'',+rain?'chuva natural':'',+flip?'console invertido':'',loc?(g===4&&special||(id===470?'Moss Rock · ':id===471?'Ice Rock · ':'')+locations[loc]):'',id===266||id===268?'depende do valor de personalidade':''].filter(Boolean).join(' · ')
   if(!rule||rule.includes('undefined'))continue
   const evo=list[from-1].evo
   if(!evo.some(x=>x.to===id&&x.rule===rule))evo.push({to:id,level:+l||(id===292?20:0),rule})
  }
  if(g===3){
   list[132].evo=list[132].evo.filter(e=>v===9||![196,197].includes(e.to))
   if(v===9)for(const e of list[132].evo)if([196,197].includes(e.to))e.rule='Subir de nível · amizade ≥ 220 · '+(e.to===196?'12h a 23h59':'0h a 11h59')
  }
  for(const p of list){
   p.level.sort((a,b)=>a[0]-b[0])
   if(!p.level.length)throw Error('Sem golpes '+game+' '+p.id)
   if(p.abilities.some(a=>!a))throw Error('Ability '+p.id)
  }
  const db={game,g,list,moves:moveset,tm,nature,abilityIds:Object.fromEntries(data.abilities.filter(r=>+r[2]<=g).map(([id])=>[abilities[id],+id]))}

 return db
}
