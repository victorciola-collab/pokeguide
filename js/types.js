export const types='Normal Fighting Flying Poison Ground Rock Bug Ghost Steel Fire Water Grass Electric Psychic Ice Dragon Dark Fairy'.split(' ')
const chart=[
 "11111h10h111111111",
 "21hh12h021111h212h",
 "12111h21h112h11111",
 "111hhh1h0112111112",
 "110212h1221h211111",
 "1h21h121h211112111",
 "1hhh111hhh1212112h",
 "0111111211111211h1",
 "11111211hhh1h12112",
 "11111h212hh2112h11",
 "1111221112hh111h11",
 "11hh22h1hh2h111h11",
 "11210111112hh11h11",
 "12121111h1111h1101",
 "11212111hhh211h211",
 "11111111h111111210",
 "1h11111211111211hh",
 "121h1111hh11111221"
]
export const editions=['','Red, Green, Blue, Yellow','Gold, Silver, Crystal','Ruby, Sapphire, Emerald, FireRed, LeafGreen','Diamond, Pearl, Platinum, HeartGold, SoulSilver','Black, White, Black 2, White 2','X, Y, Omega Ruby, Alpha Sapphire','Sun, Moon, Ultra Sun, Ultra Moon, Let’s Go Pikachu e Eevee','Sword, Shield, Brilliant Diamond, Shining Pearl, Legends: Arceus','Scarlet, Violet, Legends: Z-A']
export const generation=id=>({emerald:3,firered:3,platinum:4,heartgold:4,black:5,black2:5,x:6,omegaruby:6,ultrasun:7})[id]||3
export const available=g=>types.filter(t=>!(g<2&&['Steel','Dark'].includes(t))&&!(g<6&&t==='Fairy'))
export function factor(g,attack,defenders){
 const valid=available(g)
 if(!valid.includes(attack)||!defenders.length||defenders.some(t=>!valid.includes(t)))throw Error('Tipo fora da geração.')
 return [...new Set(defenders)].reduce((m,d)=>{
  const k=attack+'/'+d
  if(g===1){
   const old={'Poison/Bug':2,'Bug/Poison':2,'Ghost/Psychic':0,'Ice/Fire':1}
   if(k in old)return m*old[k]
  }
  if(g<=5&&d==='Steel'&&['Ghost','Dark'].includes(attack))return m/2
  const c=chart[types.indexOf(attack)][types.indexOf(d)]
  return m*(c==='h'?.5:Number(c))
 },1)
}
export const fmt=n=>String(n).replace('.',',')+'×'
const colors='a7a8a2 f48980 98bbff d39af1 dcb67b d8ca8f b8d669 b2a3dc b7d2e0 ff965a 7fbaff 85da88 ffdb55 f98eb4 84e6f2 9a9afa bba69b f8b1e1'.split(' ')
export function badge(t){
 const i=types.indexOf(t)
 return '<span class="type" style="--tone:#'+colors[i]+'"><b aria-hidden="true">'+[...'◯✊➹☠▰◆✳◈⚙♨◉♧ϟ◎❄♢☾✦'][i]+'</b>'+t+'</span>'
}
export function generationSelect(g){
 return '<label>Geração <select id="gen">'+editions.slice(1).map((s,i)=>'<option value="'+(i+1)+'" '+(g===i+1?'selected':'')+'>'+['I','II','III','IV','V','VI','VII','VIII','IX'][i]+'</option>').join('')+'</select></label><p>'+editions[g]+'</p>'
}
export function matrix(g,defense){
 const ts=available(g)
 const fmtCell=(a,b)=>{const n=factor(g,a,[b]);return '<td><button class="m'+n*2+'" aria-label="'+a+' contra '+b+' · '+fmt(n)+'">'+fmt(n)+'</button></td>'}
 return '<div class="chart"><h1>Tabela de Tipos</h1>'+generationSelect(g)+'<button class="soft" id="perspective">Linhas de '+(defense?'defesa':'ataque')+' ⇄</button> <button class="soft" id="fullChart" aria-pressed="false">Tela cheia</button> <a class="green" href="#combination" id="toCombo">Combinar tipos ↓</a><p>2× eficaz · 1× neutro · 0,5× resistência · 0× imune</p><div role="status" id="match">Toque em uma célula para comparar.</div><div class="matrix panel"><table><thead><tr><th>'+(defense?'Defesa':'Ataque')+' ↓</th>'+ts.map(t=>'<th scope="col" title="'+t+'" aria-label="'+t+'"><span class="type" style="--tone:#'+colors[types.indexOf(t)]+'">'+t.slice(0,3)+'</span>'+'</th>').join('')+'</tr></thead><tbody>'+ts.map(t=>'<tr><th scope="row">'+badge(t)+'</th>'+ts.map(d=>defense?fmtCell(d,t):fmtCell(t,d)).join('')+'</tr>').join('')+'</tbody></table></div><p>Regras básicas dos tipos permanentes da série principal. Stellar é uma mecânica de Terastal, sem tipo defensivo permanente.</p></div>'
}
export function highlight(el){
 const table=el.closest('table')
 if(!table)return
 table.querySelectorAll('.lit').forEach(c=>c.classList.remove('lit'))
 for(const row of table.rows) row.cells[el.parentElement.cellIndex].classList.add('lit')
 el.closest('tr').classList.add('lit')
 document.querySelector('#match').textContent=el.getAttribute('aria-label')
}
export function groups(g,ts){
 const out={0:[],0.25:[],0.5:[],1:[],2:[],4:[]}
 for(const a of available(g))out[factor(g,a,ts)].push(a)
 return out
}
export function weaknesses(g,ts){
 const map=groups(g,ts)
 const line=n=>'<div class="relation"><b>'+fmt(n)+' '+(n>1?'Fraqueza':n===1?'Neutro':n?'Resiste':'Imune')+'</b><div class="chips">'+map[n].map(badge).join('')+'</div></div>'
 return [4,2,.5,.25,0].filter(n=>map[n].length).map(line).join('')+
 (map[1].length?'<details><summary>Tipos neutros · '+map[1].length+'</summary>'+line(1)+'</details>':'')+
 '<small>Somente tipos. Abilities e efeitos de campo podem modificar o resultado.</small>'
}
export function typeSelect(key,ts,current,empty=''){
 return '<select id="'+key+'">'+(empty?'<option value="">'+empty+'</option>':'')+ts.map(t=>'<option '+(current===t?'selected':'')+'>'+t+'</option>').join('')+'</select>'
}
export function calculator(g,pair){
 const ts=available(g)
 if(!ts.includes(pair[0]))pair[0]='Water'
 if(!ts.includes(pair[1])||pair[1]===pair[0])pair[1]=''
 return '<div id="combination" class="section"><h2>Combinar tipos</h2><div class="chips"><label>Tipo principal '+typeSelect('first',ts,pair[0])+'</label><label>Tipo secundário '+typeSelect('second',ts.filter(t=>t!==pair[0]),pair[1],'Nenhum')+'</label></div>'+weaknesses(g,pair.filter(Boolean))+'</div>'
}
