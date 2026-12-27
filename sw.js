// Keeps a copy of Due Sheet on the device, so it opens without internet.
// The internet always comes first; the copy is only used when that fails or takes too long. Only the app's own files and its fonts are kept, never tasks or accounts.
// A new file that the page needs has to be added to FILES (tests/offline.mjs checks this).
const COPY='due-sheet-1',FONTS='due-sheet-fonts-1',HOME=new URL('./',self.location).href;
const FILES=['','404.html','oops.js','duesheet-skin.js','google-config.json','manifest.json','icon.svg','icon-180.png','icon-192.png','icon-512.png'],KNOWN=new Set(FILES.map(f=>HOME+f));
const late=new Set(); // pages opened from the copy: their files come from it too, so versions never mix
// All files or none: a half-finished update must not break the copy that works.
async function store(){const got=await Promise.all(FILES.map(async f=>{const r=await fetch(HOME+f,{cache:'no-cache'});if(!r.ok)throw new Error(f);return r})),c=await caches.open(COPY);await Promise.all(got.map((r,i)=>c.put(HOME+FILES[i],r)))}
const copy=async url=>(await caches.open(COPY)).match(url),tag=r=>r&&(r.headers.get('etag')||'').replace(/^W\//,'').replace(/-gzip"$/,'"');
const within=(p,ms)=>new Promise((ok,no)=>{setTimeout(()=>no(new Error('slow')),ms);p.then(ok,no)});
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(store())});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('due-sheet-')&&k!==COPY&&k!==FONTS)await caches.delete(k);await self.clients.claim()})()));
async function page(e){const u=new URL(e.request.url),home=u.origin+u.pathname===HOME||u.origin+u.pathname===HOME+'index.html',old=async()=>{const r=await copy(home?HOME:HOME+'404.html');if(r)late.add(e.resultingClientId);return r};
 try{const r=await within(fetch(e.request),6000);if(r.status>=500)return await old()||r;if(home&&r.ok)e.waitUntil(copy(HOME).then(c=>{if(!tag(r)||tag(c)!==tag(r))return store()}).catch(()=>{}));return r}catch(x){return await old()||Response.error()}}
async function file(e,url){if(late.has(e.clientId)){const r=await copy(url);if(r)return r}try{const r=await fetch(e.request);if(r.ok)return r;return await copy(url)||r}catch(x){return await copy(url)||Response.error()}}
async function font(url){const c=await caches.open(FONTS),had=await c.match(url);if(had)return had;const r=await fetch(url,{mode:'cors',credentials:'omit'});if(r.ok)c.put(url,r.clone());return r}
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return;const u=new URL(q.url),url=u.origin+u.pathname;
 if(q.mode==='navigate'&&url.startsWith(HOME))return e.respondWith(page(e));if(KNOWN.has(url))return e.respondWith(file(e,url));if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com')e.respondWith(font(q.url))});
