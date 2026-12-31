// ネットがあれば最新版、なければ保存済みの版で遊ぶ。ほかのゲームと混ざらないよう専用の名前を使う
const BOX = 'kuruma-nurie-1', HOME = new URL('./', self.location).href;
const FILES = ['./', 'app.js', 'build.js', 'cars.js', 'three.min.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(BOX).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const q = e.request;
  if (q.method !== 'GET' || !q.url.startsWith(HOME)) return;
  const key = q.mode === 'navigate' ? HOME : q.url, saved = () => caches.open(BOX).then(c => c.match(key));
  const net = fetch(q.url, {cache: 'no-cache'}).then(async r => { if (r.ok && !r.redirected) await (await caches.open(BOX)).put(key, r.clone()); return r; });
  const late = new Promise(r => setTimeout(r, 4000)).then(saved).then(r => r || net);
  e.waitUntil(net.catch(() => {}));
  e.respondWith(Promise.race([net, late]).catch(async () => await saved() || Response.error()));
});
