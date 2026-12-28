/* PT CRM Pro - service worker
   Ưu tiên tải bản mới nhất từ mạng (để cập nhật web là app đổi theo ngay),
   chỉ dùng bản lưu tạm khi mất mạng. Firebase và các thư viện CDN không bị can thiệp. */
const CACHE = 'ptcrm-shell-v5';
const SHELL = ['./', './index.html', './client.html', './manifest.json', './manifest-client.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './client-icon-192.png', './client-icon-512.png', './client-apple-touch-icon.png', './lang-en.js', './photo-progress.js'];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE)
            .then((c) => c.addAll(SHELL))
            .catch(() => {})
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;
    if (/\.mp4$/.test(url.pathname)) return;   /* video hướng dẫn: không lưu vào máy cho đỡ tốn chỗ */

    event.respondWith(
        fetch(req, { cache: 'no-cache' })
            .then((res) => {
                if (res && res.ok) {
                    const copy = res.clone();
                    caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
                }
                return res;
            })
            .catch(() => caches.match(req).then((hit) => hit || caches.match(/client\.html$/.test(url.pathname) ? './client.html' : './index.html')))
    );
});

/* Thông báo nhắc khách do máy chủ nhắc gửi tới (tools/push-worker.js), chạy cả khi trang đã tắt */
self.addEventListener('push', (event) => {
    let n = {};
    try { n = event.data.json().notification || {}; } catch (e) {}
    event.waitUntil(self.registration.showNotification(n.title || 'Coaching', {
        body: n.body || '', lang: n.lang || 'vi', tag: n.tag || 'nhac', renotify: true,
        icon: 'client-icon-192.png', badge: 'client-icon-192.png', data: { url: n.navigate || './client.html' }
    }));
});

/* Bấm vào thông báo: nhắc khách thì mở trang khách; còn lại (hết giờ, khách cập nhật meal) mở lại app */
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const url = event.notification.data && event.notification.data.url, isClient = /client\.html/.test(url || '');
    event.waitUntil(
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
            const app = list.find((c) => /client\.html/.test(c.url) === isClient);
            if (app) return app.focus();
            return self.clients.openWindow(isClient ? url : './index.html');
        })
    );
});
