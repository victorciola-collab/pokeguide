import {esc} from './views.js'
const labels={species:'Pokémon',move:'Golpe',item:'Item',step:'Etapa',place:'Local'}
export function book(data,game,create=false){
 let b=data.books?.find(b=>b.game===game)
 if(!b&&create){b={game,favorites:[],notes:[]};(data.books??=[]).push(b)}
 return b||{game,favorites:[],notes:[]}
}
export function changeFavorite(b,kind,id,label){
 const i=b.favorites.findIndex(f=>f.kind===kind&&f.id===id)
 if(i<0)b.favorites.push({kind,id,label})
 else b.favorites.splice(i,1)
}
export function fav(b,kind,id,label){
 const on=b.favorites.some(f=>f.kind===kind&&f.id===String(id))
 return `<button class="bookmark" data-kind="${kind}" data-game="${b.game}" data-key="${esc(id)}" data-label="${esc(label)}" aria-pressed="${on}">${on?'★':'☆'} ${esc(label)}</button>`
}
export function note(b,key,title){
 const value=b.notes.find(n=>n.key===key)?.text||''
 return `<details class="panel field"><summary>${esc(title)}${value?' · editada':''}</summary><textarea aria-label="${esc(title)}" rows="5" maxlength="5000" data-note="${esc(key)}" data-game="${b.game}" placeholder="Escreva aqui…">${esc(value)}</textarea><small role="status">Salvamento automático neste navegador</small></details>`
}
export function setNote(b,key,text){
 b.notes=b.notes.filter(n=>n.key!==key)
 if(text.trim())b.notes.push({key,text})
}
export function journal(ctx){
 const name=location.hash.split('/')[2]
 const id=ctx.games.find(g=>g.id===name)?.id||ctx.gameId
 const b=book(ctx.data,id),game=ctx.games.find(g=>g.id===id)
 return '<div class="reader"><h1>Favoritos e notas</h1><label>Jogo<select id="journalGame">'+ctx.games.map(g=>'<option value="'+g.id+'" '+(id===g.id?'selected':'')+'>'+esc(g.title)+'</option>').join('')+'</select></label>'+
 note(b,'adventure','Notas da aventura')+
 Object.entries(labels).map(([kind,title])=>{
  const list=b.favorites.filter(f=>f.kind===kind)
  return list.length?'<h3>'+title+'</h3>'+list.map(f=>{
   const url=kind==='species'&&ctx.dexEnabled!==false?'dex/'+id+'/'+f.id:['place','step'].includes(kind)&&game.status==='available'?'guide/'+id+'/'+f.id:''
   return '<div class="split">'+fav(b,kind,f.id,f.label)+(url?'<a class="green" href="#/'+esc(url)+'">Abrir</a>':'')+'</div>'
  }).join(''):''
 }).join('')+'<p>Use a estrela para incluir ou retirar um favorito.</p><form id="manualFav" data-game="'+id+'"><label>Categoria<select name="kind"><option value="item">Item</option><option value="move">Golpe</option></select></label><label>Nome<input name="label" maxlength="80" required></label><button class="soft">Favoritar</button></form>'+
 b.notes.filter(n=>n.key!=='adventure').map(n=>{
  const [type,ref]=n.key.split(':')
  const member=ctx.data.rosters?.find(r=>r.game===id)?.members.find(m=>m.uid===ref)
  const label=type==='step'?'Etapa · '+(id===ctx.gameId&&ctx.steps.find(s=>s.id===ref)?.location.name||ref):'Equipe · '+(member?.nickname|| (member?'#'+member.species:'integrante removido'))
  return note(b,n.key,label)
 }).join('')+'</div>'
}
export function connectBook({main,context,save,render,notice}){
 main.addEventListener('change',e=>{if(e.target.id==='journalGame')location.hash='#/book/'+e.target.value})
 main.addEventListener('input',e=>{
  const el=e.target
  if(!el.dataset.note)return
  setNote(book(context().data,el.dataset.game,true),el.dataset.note,el.value)
  el.nextElementSibling.textContent=save()?'Nota salva':'Não foi possível salvar.'
 })
 main.addEventListener('click',e=>{
  const el=e.target.closest('.bookmark')
  if(!el)return
  const {game,kind,key,label}=el.dataset
  const b=book(context().data,game,true)
  changeFavorite(b,kind,key,label)
  const on=b.favorites.some(f=>f.kind===kind&&f.id===key)
  el.textContent=(on?'★ ':'☆ ')+label
  el.setAttribute('aria-pressed',String(on))
  if(save())notice(on?'Favorito salvo.':'Favorito removido.')
  if(location.hash.startsWith('#/book'))render()
 })
 main.addEventListener('submit',e=>{
  if(e.target.id!=='manualFav')return
  e.preventDefault()
  const f=new FormData(e.target),b=book(context().data,e.target.dataset.game,true)
  const label=f.get('label').trim(),kind=f.get('kind')
  if(label&&!b.favorites.some(x=>x.kind===kind&&x.label.toLowerCase()===label.toLowerCase())){
   changeFavorite(b,kind,label.toLowerCase(),label);save();render()
  }
 })
}
