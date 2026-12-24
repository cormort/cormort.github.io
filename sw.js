// 每次發布新版請修改 VERSION，瀏覽器偵測到 sw.js 變動才會通知使用者更新
const VERSION = '2026-12-25-1';
const CACHE = `portal-${VERSION}`;
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
    e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
});

self.addEventListener('activate', e => {
    // 同網域的其他工具共用快取空間，只清入口站自己的舊版
    e.waitUntil(caches.keys().then(keys =>
        Promise.all(keys.filter(k => k.startsWith('portal-') && k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim()));
});

// 使用者按下「更新」後才切換到新版
self.addEventListener('message', e => {
    if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

// 同源資源：網路優先，離線時回退快取；跨網域 (GitHub API、GA) 不攔截
self.addEventListener('fetch', e => {
    const url = new URL(e.request.url);
    if (e.request.method !== 'GET' || url.origin !== location.origin) return;
    // 影片不攔截：檔案大會吃爆快取配額，且 206 分段回應無法存入 Cache API
    if (url.pathname.includes('/videos/') || e.request.headers.has('range')) return;
    e.respondWith(
        fetch(e.request).then(res => {
            if (res.status === 200) {
                const copy = res.clone();
                caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
            }
            return res;
        }).catch(() => caches.match(e.request))
    );
});
