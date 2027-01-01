/* PT CRM Pro - service worker
   Ưu tiên tải bản mới nhất từ mạng (để cập nhật web là app đổi theo ngay),
   chỉ dùng bản lưu tạm khi mất mạng. File chương trình Firebase (FB) cũng lưu trên máy để mở app được lúc mất mạng; thư viện CDN khác không bị can thiệp. */
const CACHE = 'ptcrm-shell-v6';
/* Chỉ lưu sẵn đúng trang đang mở: khách không phải tải cả app coach (1,4MB) và ngược lại.
   File khác (tiếng Anh, mô hình 3D, phục hồi vận động...) tự được lưu sau lần dùng đầu tiên. */
const SHELL = {
    app: ['./index.html', './manifest.json', './icon-192.png', './icons.css', './icons-solid.woff2', './icons-regular.woff2', './photo-progress.js', './ghi-nhanh-ta.js', './ghi-nhanh-ta.css', './ghi-nhanh-vuot.js'],
    client: ['./client.html', './manifest-client.json', './client-icon-192.png', './photo-progress.js']
};
/* Địa chỉ có sẵn số phiên bản nên nội dung không đổi: có trên máy là dùng luôn. Đổi phiên bản Firebase ở 2 trang thì đổi cả ở đây */
const FB = ['app', 'firestore'].map((n) => 'https://www.gstatic.com/firebasejs/10.12.2/firebase-' + n + '.js');
const SLOW_MS = 4000; /* mạng chậm quá mức này thì mở bản lưu trên máy trước, bản mới vẫn tải tiếp cho lần mở sau */

self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
        try {
            const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
            const isClient = (c) => /client\.html/.test(c.url), files = new Set();
            if (pages.some(isClient)) SHELL.client.forEach((f) => files.add(f));
            if (!pages.length || pages.some((c) => !isClient(c))) SHELL.app.forEach((f) => files.add(f));
            const cache = await caches.open(CACHE);
            await cache.addAll([...files]);
            await Promise.all(FB.map(async (u) => { if (!(await cache.match(u))) await cache.add(u); }));
        } catch (e) {}
        await self.skipWaiting();
    })());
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
    if (url.origin === 'https://www.gstatic.com' && url.pathname.startsWith('/firebasejs/')) {
        event.respondWith((async () => {
            const hit = await caches.match(url.href); if (hit) return hit;
            const res = await fetch(req);
            if (res.ok && res.type !== 'opaque') { const copy = res.clone(); event.waitUntil(caches.open(CACHE).then((c) => c.put(url.href, copy)).catch(() => {})); }
            return res;
        })());
        return;
    }
    if (url.origin !== self.location.origin) return;
    if (/\.mp4$/.test(url.pathname)) return;   /* video hướng dẫn: không lưu vào máy cho đỡ tốn chỗ */

    /* app coach mở bằng / hay /index.html đều là 1 trang: lưu chung 1 bản để lúc mất mạng luôn mở bản mới nhất */
    const key = req.mode === 'navigate' && /(\/|\/index\.html)$/.test(url.pathname) ? './index.html' : req;
    const net = fetch(req, { cache: 'no-cache' }).then((res) => {
        if (res && res.ok) {
            const copy = res.clone();
            event.waitUntil(caches.open(CACHE).then((c) => c.put(key, copy)).catch(() => {}));
        }
        return res;
    });
    event.waitUntil(net.catch(() => {}));
    event.respondWith((async () => {
        let timer = 0;
        const slow = new Promise((ok) => { timer = setTimeout(ok, SLOW_MS); });
        try {
            const res = await Promise.race([net, slow]);
            if (res) return res;
            return (await caches.match(key)) || await net;
        } catch (e) {
            const hit = await caches.match(key);
            if (hit || req.mode !== 'navigate') return hit || Response.error();
            return (await caches.match(/client\.html$/.test(url.pathname) ? './client.html' : './index.html')) || Response.error();
        } finally { clearTimeout(timer); }
    })());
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
