import {connectBook,journal} from './book.js'
import {connectDex,dexView} from './dex.js'
import {portPage} from './port.js'
import {icon,esc} from './views.js'
import {matrix,calculator,generation,highlight} from './types.js'
let pair=["Water","Ground"]
let gen,lastAdventure,defense=false
export const pages=['tools','types','port','calc','team','dex','book']
export const link=(name,url,symbol='compass')=>`<a class="row panel" href="#/${url}">${icon(symbol)}${name}${icon('chevron-right')}</a>`
export function toolView(screen,ctx){
 if(lastAdventure!==ctx.gameId){gen=undefined;lastAdventure=ctx.gameId}
 if(screen==='book')return journal(ctx)
 if(['team','dex'].includes(screen)){
  if(ctx.dexEnabled!==false)return dexView(screen,ctx)
  return '<div class="reader"><h1>Bases indisponíveis</h1><p>Esta edição não distribui as bases da Pokédex. Equipes importadas continuam no backup. Você pode consultar suas notas e favoritos.</p>'+link('Favoritos e notas','book','flag')+'</div>'
 }
 const parts=location.hash.split('/')
 if(parts[1]==='calc'&&/^[1-9]$/.test(parts[2])){
  gen=+parts[2];pair=parts.slice(3,5)
 }
 const g=gen||generation(ctx.gameId)
 if(screen==='port')return portPage(ctx)
 if(screen==='types')return matrix(g,defense)+calculator(g,pair)
 return '<div class="reader"><h1>Ferramentas</h1>'+ (ctx.dexEnabled===false?'':link('Pokédex','dex','book-open'))+link('Tabela de Tipos','types','compass')+link('Favoritos e notas','book','flag')+link('Emerald3DS','port','settings')+'</div>'
}
export function connect({main,render,context,save,notice,confirmAction}){
 connectBook({main,render,context,save,notice})
 connectDex({main,render,context,save,notice,confirmAction})
 main.addEventListener('change',e=>{
  if(['first','second'].includes(e.target.id)){const id=e.target.id;pair[id==='first'?0:1]=e.target.value
   main.querySelector('#combination').outerHTML=calculator(gen||generation(context().gameId),pair)
   main.querySelector('#'+id).focus({preventScroll:true})}
  if(e.target.id==='port'){context().data.settings.port=e.target.value;save();render()}
  if(e.target.id==='gen'){gen=+e.target.value;render()}
 })
 main.addEventListener('click',e=>{
  if(e.target.id==='toCombo'){e.preventDefault();main.querySelector('#combination').scrollIntoView();main.querySelector('#first').focus({preventScroll:true});return}
  if(e.target.id==='fullChart'){
   const full=main.classList.toggle('full-matrix')
   e.target.textContent=full?'Sair da tela cheia':'Tela cheia'
   e.target.setAttribute('aria-pressed',String(full))
  }
  if(e.target.id==='perspective'){defense=!defense;render()}
  if(e.target.closest('.matrix td button'))highlight(e.target.closest('td button'))
 })
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&main.classList.contains('full-matrix'))main.querySelector('#fullChart')?.click()})
 main.addEventListener('pointerover',e=>{if(e.target.matches('.matrix td button'))highlight(e.target)})
}
