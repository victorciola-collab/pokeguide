import {expected,revision,tables} from './data-source.js'

let connection
export const sourceKey=revision+':'
export async function digest(bytes){
 const hash=await crypto.subtle.digest('SHA-256',bytes)
 return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')
}
export async function access(run,write=false){
 connection??=new Promise((resolve,reject)=>{
  const req=indexedDB.open('pokeguide:'+new URL('../',import.meta.url).pathname+'packages',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('packages')
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
 const db=await connection
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('packages',write?'readwrite':'readonly')
  const request=run(tx.objectStore('packages'))
  tx.oncomplete=()=>resolve(request?.result)
  tx.onabort=()=>reject(tx.error)
 })
}
export const read=k=>access(s=>s.get(k))
export const put=(k,v)=>access(s=>s.put(v,k),true)
export const keys=()=>access(s=>s.getAllKeys())
export async function checked(game,bytes){
 if(!Object.hasOwn(expected,game)||bytes?.byteLength!==expected[game][0]||await digest(bytes)!==expected[game][1])throw Error('integrity')
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
}
export async function stored(game){return checked(game,await read('game:'+game))}
export function removeGame(game){
 return access(s=>{
  s.delete('game:'+game)
  s.delete('pending:'+game)
  s.delete('version:'+game)
  const req=s.getAllKeys()
  req.onsuccess=()=>{
   if(!req.result.some(k=>/^(game|pending):/.test(k)))s.clear()
  }
 },true)
}
export async function cachedRows(name){
 const bytes=await read(sourceKey+name)
 if(!bytes||await digest(bytes)!==tables[name][1])throw Error('integrity')
 return new TextDecoder().decode(bytes).trim().split(/\r?\n/).slice(1)
}
