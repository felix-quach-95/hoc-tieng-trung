/* Giúp mở app khi mất mạng. Tệp này không cần sửa khi đổi nội dung bài: chỉ cần thay index.html.
   - Trang chính: có mạng thì luôn lấy bản mới nhất. Mất mạng, hoặc mạng chậm quá 1,5 giây, thì mở bản đã lưu.
   - Font chữ của Google: lưu lại sau lần tải đầu. */
const C="hztr-1",FONT="hztr-font-1",HOME=self.registration.scope;

self.addEventListener("install",e=>e.waitUntil((async()=>{const c=await caches.open(C);await c.add("./");
 await Promise.all(["manifest.webmanifest","icon-192.png","icon-180.png"].map(f=>c.add(f).catch(()=>{})));await self.skipWaiting()})()));

self.addEventListener("activate",e=>e.waitUntil((async()=>{ // chỉ xóa kho cũ của app này, không đụng app khác cùng địa chỉ
 for(const k of await caches.keys())if(k.startsWith("hztr-")&&k!==C&&k!==FONT)await caches.delete(k);await self.clients.claim()})()));

self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
 if(r.mode==="navigate"){const p=u.origin+u.pathname;if(p===HOME||p===HOME+"index.html")e.respondWith(home(e));return}
 if(u.hostname==="fonts.gstatic.com")e.respondWith(font(r));
 else if(u.hostname==="fonts.googleapis.com")e.respondWith(fetch(r).then(x=>keep(r,x)).catch(()=>caches.match(r).then(x=>x||Response.error())));
 else if(r.url.startsWith(HOME))e.respondWith(fetch(r).catch(()=>caches.match(r,{ignoreSearch:true}).then(x=>x||Response.error())))});

const html=t=>new Response(t,{headers:{"content-type":"text/html; charset=utf-8"}});
async function home(e){const c=await caches.open(C),old=await c.match("./");let shown=false;
 const net=(async()=>{const r=await fetch(HOME,{cache:"no-cache"});if(!r.ok||!/html/.test(r.headers.get("content-type")||""))throw new Error("không tải được");
  const t=await r.text();if(!old||t!==await old.clone().text()){await c.put("./",html(t));if(shown)for(const x of await self.clients.matchAll())x.postMessage("new")} // đang mở bản cũ: báo có bản mới
  return html(t)})();
 if(!old)return net;
 e.waitUntil(net.catch(()=>{}));
 const r=await Promise.race([net.catch(()=>null),new Promise(k=>setTimeout(k,1500))]);
 if(r)return r;shown=true;return old.clone()} // giữ lại bản gốc để còn so với bản mới ở trên
async function keep(r,x){if(x.ok)(await caches.open(FONT)).put(r,x.clone());return x}
async function font(r){return await caches.match(r)||keep(r,await fetch(r))}
