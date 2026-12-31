// 更新するときは、ここと index.html の版番号(v=)と BOX の数字をそろえて上げる
// ネットがあれば最新版、なければ保存済みの版で遊ぶ。ほかのゲームと混ざらないよう専用の名前を使う
const BOX = 'kuruma-nurie-3', HOME = new URL('./', self.location).href;
const FILES = ['./', 'app.js?v=3', 'build.js?v=3', 'cars.js?v=3', 'three.min.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
for (const n of 'sports supercar wedge gt compact minivan suv taxi police ambulance fire bus truck dump bulldozer plane ship'.split(' ')) FILES.push(`pic/${n}.webp`);
self.addEventListener('install', e => e.waitUntil(caches.open(BOX).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('kuruma-nurie-') && n !== BOX).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request;
  if (q.method !== 'GET' || !q.url.startsWith(HOME)) return;
  const key = q.mode === 'navigate' ? HOME : q.url, saved = () => caches.open(BOX).then(c => c.match(key));
  const net = fetch(q.url, {cache: 'no-cache'}).then(async r => { if (r.ok && !r.redirected) await (await caches.open(BOX)).put(key, r.clone()); return r; });
  const late = new Promise(r => setTimeout(r, 4000)).then(saved).then(r => r || net);
  e.waitUntil(net.catch(() => {}));
  e.respondWith(Promise.race([net, late]).catch(async () => await saved() || Response.error()));
});
