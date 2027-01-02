const P='dictask-',C=P+'v10';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','manifest.webmanifest','icon.svg'])));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(P)&&x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
/* В кэш идут только файлы приложения и шрифты. Ответы базы и адрес возврата после входа (?code=…) не храним */
const F=['https://fonts.googleapis.com','https://fonts.gstatic.com'];
self.addEventListener('fetch',e=>{const u=new URL(e.request.url),own=u.origin===location.origin;if(e.request.method!=='GET'||!own&&!F.includes(u.origin))return;e.respondWith(fetch(e.request).then(r=>{if(!own||r.ok&&!u.search){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:own})))});
