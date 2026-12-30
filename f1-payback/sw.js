const C='f1-payback-v3',A=['./','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(A)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x.startsWith('f1-payback')).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok||r.type==='opaque'){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(async()=>(await caches.match(e.request,{ignoreSearch:e.request.mode==='navigate'}))||(e.request.mode==='navigate'?caches.match('./'):Response.error())))});

// The push carries no details. The message is written here from what is saved on the phone.
self.addEventListener('push',e=>e.waitUntil((async()=>{
  let body='Time to make your monthly payment.',done=false,pic;
  try{const c=await caches.open('payback-state'),r=await c.match('state');await c.put('works',new Response('1'));
    if(r){const s=await r.json(),g=p=>'£'+(p/100).toLocaleString('en-GB',{minimumFractionDigits:2}),d=new Date(),m=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
      const paid=s.pays.filter(p=>p[1].startsWith(m)).reduce((a,p)=>a+p[0],0),to=s.who?' to '+s.who:'';
      done=s.pays.length>0&&s.left<=0;
      const all=s.left+s.pays.reduce((a,p)=>a+p[0],0);if(all>0)pic=`track-${Math.floor(Math.min(1,Math.max(0,1-s.left/all))*20)*5}.png`;
      body=done?'All paid off! This is your last reminder.':paid?`You have paid ${g(paid)}${to} this month. ${g(s.left)} left.`:`Payment due${to}. ${g(s.left)} left to pay.`}
  }catch(x){}
  await self.registration.showNotification('F1 payback',{body,icon:'icon-192.png',badge:'badge.png',image:pic,tag:'monthly',renotify:true,vibrate:done?[80,60,80,60,80,60,400]:[90,70,90,70,220],actions:done?[]:[{action:'log',title:'Log payment'}]});
  if(done)await (await self.registration.pushManager.getSubscription())?.unsubscribe();
})()));
self.addEventListener('notificationclick',e=>{e.notification.close();const log=e.action==='log';
  e.waitUntil(clients.matchAll({type:'window'}).then(w=>{const a=w.find(x=>x.url.startsWith(self.registration.scope)&&!x.url.includes('#v='));
    if(a){if(log)a.postMessage('log');return a.focus()}return clients.openWindow(log?'./#log':'./')}))});
