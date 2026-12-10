import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const files = ['index.html']
for (const dir of ['assets', 'media']) {
  for (const name of await readdir('dist/' + dir)) files.push(dir + '/' + name)
}
const hash = createHash('sha256')
for (const f of files.sort()) hash.update(await readFile('dist/' + f))
const cache = 'drop-the-bug-' + hash.digest('hex').slice(0, 16)
await writeFile(
  'dist/sw.js',
  `
const CACHE=${JSON.stringify(cache)};
const scope=new URL(self.registration.scope);
const FILES=${JSON.stringify(files)}.map(file=>new URL(file,scope).pathname);
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('drop-the-bug-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin)return;
 const navigation=req.mode==='navigate';
 const path=navigation&&url.pathname===scope.pathname?new URL('index.html',scope).pathname:url.pathname;
 if(!FILES.includes(path))return;
 event.respondWith(caches.open(CACHE).then(async cache=>{
   const hit=await cache.match(path);
   if(!hit)return fetch(req);
   if(navigation){
     try { const response=await fetch(req); if(response.ok)return response; } catch {}
   }
   const range=req.headers.get('range');
   if(!range)return hit;
   const bytes=await hit.arrayBuffer(),m=/^bytes=(\\d+)-(\\d*)$/.exec(range);
   if(!m)return fetch(req);
   const start=Number(m[1]),end=m[2]?Math.min(Number(m[2]),bytes.byteLength-1):bytes.byteLength-1;
   if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+bytes.byteLength}});
   return new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Type':hit.headers.get('content-type'),'Accept-Ranges':'bytes','Content-Range':'bytes '+start+'-'+end+'/'+bytes.byteLength}});
 }));
});
`,
)
