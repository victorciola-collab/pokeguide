const root=self.registration.scope
const prefix='pokeguide:'+root+':'
const params=new URL(self.location.href).searchParams
const release=prefix+'build:'+params.get('build')+':release:'+params.get('v')+':'
const shell=release+'shell'
const files=['js/encounters.js','js/compile.js','js/data-source.js','js/download.js','js/storage.js','js/packages.js','index.html','manifest.json','version.json','css/app.css','js/app.js','js/offline.js','guides/sizes.json','js/core.js','js/views.js','js/analysis.js','js/dex.js','js/abilities.js','js/book.js','js/port.js','js/types.js','js/tools.js','css/tools.css','assets/icon-192.png','assets/icon-512.png','assets/icons.svg','assets/crystal.svg','assets/valley.svg','guides/catalog.json','guides/index.json',...['catalog','guide','progress'].map(n=>'guides/schemas/'+n+'.schema.json')]
const local=path=>new URL(path,root).href
const request=path=>new Request(local(path),{cache:'reload',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer'})
// Apenas o guia inicial acompanha a instalação. Os demais são baixados ao abrir.
async function prepareGame(id){
 const app=await caches.open(shell)
 const catalog=await (await app.match(local('guides/catalog.json'))).json()
 const game=catalog.games.find(g=>g.id===id&&g.status==='available')
 if(!game||game.guidePath!=='./guides/'+id+'/guide.json')throw Error('Guia indisponível')
 const cache=await caches.open(release+id)
 const url=local(game.guidePath)
 if(await cache.match(url))return cache
 const response=await fetch(request(url))
 if(!response.ok)throw Error('Guia indisponível')
 const guide=await response.clone().json()
 const paths=new Set()
 for(const step of guide.chapters.flatMap(c=>c.steps)){
  for(const owner of [step,...step.objectives]){
   for(const {src} of owner.images||[]){
    if(!src.startsWith('guides/'+id+'/media/')||!/^guides\/[a-z0-9-]+\/media\/[a-z0-9-]+\.(png|svg|webp|avif|jpe?g)$/.test(src))throw Error('Imagem inválida')
    paths.add(src)
   }
  }
 }
 await cache.addAll([...paths].map(request))
 await cache.put(url,response)
 return cache
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(shell)
 await cache.addAll(files.map(request))
 const sizes=await (await cache.match(local('guides/sizes.json'))).json()
 const past=(await caches.keys()).filter(n=>n.startsWith(prefix)&&!n.startsWith(release))
 if(!past.some(n=>n.endsWith(':shell')))await prepareGame('emerald')
 for(const key of Object.keys(sizes)){
  const old=past.find(n=>n.endsWith(':'+key))
  if(!old)continue
  const id=key.replace(/^dex-/,'')
  const path='guides/'+id+'/'+(key===id?'guide':'dex')+'.json'
  if(!await (await caches.open(old)).match(local(path)))continue
  if(key===id)await prepareGame(id)
  else await (await caches.open(release+key)).add(request(path))
 }
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const names=await caches.keys()
 await Promise.all(names.filter(k=>k.startsWith(prefix)&&!k.startsWith(release)).map(k=>caches.delete(k)))
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 url.hash=''
 if(e.request.mode==='navigate')url.search=''
 if(e.request.method!=='GET'||!url.href.startsWith(root))return
 if(url.href===root)url.pathname+='index.html'
 const path=url.href.slice(root.length)
 if(/^guides\/(emerald|platinum|firered|heartgold|black|black2|x|omegaruby|ultrasun)\/dex\.json$/.test(path)){
  e.respondWith((async()=>{
   const cache=await caches.open(release+'dex-'+path.split('/')[1])
   const cached=await cache.match(url.href)
   if(cached)return cached
   const response=await fetch(request(path))
   if(response.ok){
    const d=await response.clone().json()
    if(d.game!==path.split('/')[1]||!Array.isArray(d.list)||!d.list.length)throw Error('Base inválida')
    await cache.put(url.href,response.clone())
   }
   return response
  })())
  return
 }
 const game=path.match(/^guides\/([a-z0-9-]+)\/(guide\.json|media\/[a-z0-9-]+\.[a-z]+)$/)
 if(!game&&!files.some(f=>local(f)===url.href))return
 e.respondWith((async()=>{
  const cache=game?await prepareGame(game[1]):await caches.open(shell)
  const cached=await cache.match(url.href)
  if(path==='version.json'){
   try{
    const fresh=await fetch(e.request,{cache:'no-store',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer'})
    if(fresh.ok&&(await fresh.clone().json()).version)return fresh
   }catch{}
  }
  return cached||fetch(request(path))
 })())
})
