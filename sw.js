// 주간 플래너 앱: 화면 파일을 기기에 보관해서 바로 열고, 인터넷이 없어도 열리게 해요.
// 저장·캘린더·Tasks 요청(script.google.com)은 건드리지 않아요.
const CACHE = 'planner-v16';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './qr.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.searchParams.has('vcheck')) return;   // 새 버전 확인 요청은 그대로 인터넷으로
  const same = url.origin === self.location.origin;
  const font = /^fonts\.(googleapis|gstatic)\.com$|^cdn\.jsdelivr\.net$/.test(url.hostname);   // 글꼴도 보관 (오프라인용)
  if (!same && !font) return;
  // 보관본을 먼저 보여주고, 뒤에서 새 버전을 받아 둠
  e.respondWith(caches.open(CACHE).then(async c => {
    const key = same && req.mode === 'navigate' ? './index.html' : req;
    const hit = await c.match(key, { ignoreSearch: same });
    const net = fetch(req).then(res => { if (res && (res.ok || res.type === 'opaque')) c.put(key, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || new Response('오프라인', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }));
});
