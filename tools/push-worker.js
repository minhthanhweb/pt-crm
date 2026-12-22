/* =========================================================================
   MÁY CHỦ NHẮC KHÁCH (Cloudflare Workers, gói miễn phí)
   Gửi thông báo đẩy cho khách: check-in mỗi ngày, trước buổi tập, cân cuối tuần.
   - Đọc giờ nhắc + lịch tập từ Firestore: shares/{mã khách}.remind (app HLV tự đăng). Không cần mật khẩu Firebase.
   - Danh sách máy đã bật thông báo lưu ở D1 (cơ sở dữ liệu của Cloudflare). Bảng và khóa gửi tự tạo ở lần chạy đầu.

   CÀI ĐẶT (1 lần, trên dash.cloudflare.com):
     1. Workers & Pages → Create Worker → dán toàn bộ file này → Deploy.
     2. Storage & Databases → D1 → Create, rồi vào Worker → Settings → Bindings → thêm D1, tên biến: DB
     3. Worker → Settings → Triggers → Cron: * * * * *   (mỗi phút)
     4. Chép địa chỉ Worker (https://....workers.dev) vào PUSH_URL trong index.html rồi xuất app.
   ĐỪNG xóa cơ sở dữ liệu D1: mất khóa gửi thì mọi khách phải bật lại thông báo.

   Giới hạn gói miễn phí: 10 ms CPU và 50 lượt gọi mỗi lần chạy → mỗi phút xử lý tối đa BATCH máy, dư thì phút sau gửi tiếp.
   ========================================================================= */
const PROJECT = 'tracking-260fd';
const BATCH = 6, MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const MAX_DEVICES = 5;             // số máy tối đa cho 1 khách
const IDLE_DAYS = 14;              // khách không mở trang quá số ngày này thì thôi nhắc check-in và cân (tránh làm phiền)
const PUSH_HOSTS = /(^|\.)(googleapis\.com|push\.apple\.com|mozilla\.com|mozaws\.net|notify\.windows\.com)$/;   // chỉ gửi tới dịch vụ đẩy thật

/* ---------- tiện ích ---------- */
const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; a.forEach((x) => { o.set(x, i); i += x.length; }); return o; };
const fmtCache = {};
/* giờ địa phương của mốc ms ở múi giờ tz: { day:'2026-12-22', hm:'20:30', dow:0..6 } */
function local(ms, tz) {
    const f = fmtCache[tz] || (fmtCache[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }));
    const p = {}; f.formatToParts(new Date(ms)).forEach((x) => { p[x.type] = x.value; });
    const day = p.year + '-' + p.month + '-' + p.day;
    return { day, hm: p.hour + ':' + p.minute, dow: new Date(day + 'T00:00:00Z').getUTCDay() };
}
/* giờ trên đồng hồ ở múi giờ tz → ms (tính đúng cả khi đổi giờ mùa hè) */
function wallToMs(day, hm, tz) {
    const guess = Date.parse(day + 'T' + hm + ':00Z');
    const off = (ms) => { const l = local(ms, tz); return Date.parse(l.day + 'T' + l.hm + ':00Z') - ms; };
    return guess - off(guess - off(guess));
}
const addDay = (day, n) => new Date(Date.parse(day + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
const okTz = (tz) => { try { new Intl.DateTimeFormat('en', { timeZone: tz }); return tz; } catch (e) { return 'Asia/Ho_Chi_Minh'; } };
const HM = /^([01]\d|2[0-3]):[0-5]\d$/;

/* ---------- lịch nhắc ---------- */
/* Khách chỉnh trên máy mình (prefs) thì theo khách, chưa chỉnh (null) thì theo HLV (remind) */
export function settings(remind, prefs) {
    const pick = (k) => (prefs && prefs[k] != null ? prefs[k] : remind[k]);
    return { ck: HM.test(pick('ck')) ? pick('ck') : '', wt: HM.test(pick('wt')) ? pick('wt') : '', tr: Math.min(1440, Math.max(0, Number(pick('tr')) || 0)) };
}
/* Mọi lần nhắc trong khoảng (from, to] */
export function occurrences(remind, prefs, tz, from, to) {
    const c = settings(remind, prefs), out = [], first = addDay(local(from, tz).day, -1), n = Math.ceil((to - from) / DAY) + 2;
    for (let i = 0; i <= n; i++) {
        const day = addDay(first, i);
        if (c.ck) out.push({ type: 'ck', day, at: wallToMs(day, c.ck, tz) });
        if (c.wt && new Date(day + 'T00:00:00Z').getUTCDay() === 0) out.push({ type: 'wt', day, at: wallToMs(day, c.wt, tz) });
    }
    if (c.tr) (remind.ses || []).forEach((s) => {
        const m = /^(\d{4}-\d\d-\d\d) (\d\d:\d\d)-(\d\d:\d\d)$/.exec(s); if (!m) return;
        const start = wallToMs(m[1], m[2], okTz(remind.tz)); out.push({ type: 'tr', day: m[1], start, at: start - c.tr * MIN });
    });
    return out.filter((x) => x.at > from && x.at <= to).sort((a, b) => a.at - b.at);
}
export function message(o, tz, lang) {
    const en = lang === 'en', hm = o.start ? local(o.start, tz).hm : '';
    if (o.type === 'tr') return en ? { title: 'Training at ' + hm, body: 'Get your water and training gear ready. See you there!' } : { title: 'Buổi tập lúc ' + hm, body: 'Chuẩn bị nước và đồ tập, hẹn gặp bạn ở phòng tập nhé!' };
    if (o.type === 'wt') return en ? { title: 'Weekly weigh-in', body: 'Weigh yourself before breakfast and log it for your coach.' } : { title: 'Cân nặng cuối tuần', body: 'Cân lúc sáng trước khi ăn rồi ghi lại cho HLV nhé.' };
    return en ? { title: "Today's check-in", body: "You haven't logged any meals today. It only takes a minute." } : { title: 'Check-in hôm nay', body: 'Bạn chưa ghi bữa ăn nào hôm nay. Chỉ mất khoảng 1 phút.' };
}

/* ---------- Firestore (đọc công khai bằng mã khách, giống trang khách) ---------- */
function plain(v) {
    if (!v) return null;
    if ('mapValue' in v) { const o = {}; Object.entries(v.mapValue.fields || {}).forEach(([k, x]) => { o[k] = plain(x); }); return o; }
    if ('arrayValue' in v) return (v.arrayValue.values || []).map(plain);
    if ('integerValue' in v) return Number(v.integerValue);
    if ('nullValue' in v) return null;
    return Object.values(v)[0];
}
/* trả về dữ liệu, null nếu không có; mạng lỗi thì ném lỗi để lần sau thử lại */
async function fsGet(path, fields) {
    const r = await fetch('https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents/' + path + '?' + fields.map((f) => 'mask.fieldPaths=' + f).join('&'));
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('firestore ' + r.status);
    return plain({ mapValue: { fields: (await r.json()).fields } });
}
const getShare = (token) => fsGet('shares/' + token, ['active', 'remind']);
const getCheckin = (token, day) => fsGet('shares/' + token + '/checkins/' + day, ['kcal', 'submitted', 'weight']);

/* ---------- khóa gửi (VAPID) + mã hóa nội dung (RFC 8291) ---------- */
let keyMem = null, dbReady = false;
async function setup(db) {
    if (!dbReady) {
        await db.batch([
            db.prepare('CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)'),
            db.prepare('CREATE TABLE IF NOT EXISTS subs (endpoint TEXT, token TEXT, p256dh TEXT, auth TEXT, prefs TEXT, lang TEXT, tz TEXT, page TEXT, created INTEGER, seen INTEGER, last_at INTEGER, next_at INTEGER, PRIMARY KEY (endpoint, token))'),
            db.prepare('CREATE INDEX IF NOT EXISTS subs_next ON subs (next_at)'),
            db.prepare('CREATE INDEX IF NOT EXISTS subs_token ON subs (token)')
        ]);
        dbReady = true;
    }
    if (keyMem) return keyMem;
    let row = await db.prepare("SELECT v FROM meta WHERE k = 'vapid'").first();
    if (!row) {
        const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
        await db.prepare("INSERT OR IGNORE INTO meta (k, v) VALUES ('vapid', ?)").bind(JSON.stringify({ priv: await crypto.subtle.exportKey('jwk', kp.privateKey), pub: b64u(await crypto.subtle.exportKey('raw', kp.publicKey)) })).run();
        row = await db.prepare("SELECT v FROM meta WHERE k = 'vapid'").first();   // 2 lượt chạy cùng lúc thì dùng chung khóa đã ghi trước
    }
    const k = JSON.parse(row.v);
    return (keyMem = { pub: k.pub, priv: await crypto.subtle.importKey('jwk', k.priv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']) });
}
async function hkdf(salt, ikm, info, len) {
    const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
    return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8));
}
export async function encrypt(text, p256dh, auth) {
    const ua = unb64u(p256dh), kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
    const pub = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
    const uaKey = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, kp.privateKey, 256));
    const ikm = await hkdf(unb64u(auth), secret, cat(enc.encode('WebPush: info\0'), ua, pub), 32);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
    const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
    const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, cat(enc.encode(text), new Uint8Array([2]))));
    return cat(salt, new Uint8Array([0, 0, 16, 0, pub.length]), pub, body);
}
const jwtMem = {};
async function vapid(key, endpoint, now) {
    const aud = new URL(endpoint).origin, m = jwtMem[aud];
    if (m && m.exp > now + HOUR) return m.h;
    const exp = now + 12 * HOUR, head = b64u(enc.encode('{"typ":"JWT","alg":"ES256"}')) + '.' + b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(exp / 1000), sub: 'https://github.com/minhthanhweb/pt-crm' })));
    const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key.priv, enc.encode(head));
    const h = 'vapid t=' + head + '.' + b64u(sig) + ', k=' + key.pub; jwtMem[aud] = { exp, h }; return h;
}
/* 'ok' | 'gone' (máy đã tắt thông báo, xóa khỏi danh sách) | 'retry' */
async function send(key, sub, note, ttl, now) {
    const navigate = sub.page + '?k=' + encodeURIComponent(sub.token);
    const text = JSON.stringify({ web_push: 8030, notification: { title: note.title, body: note.body, lang: sub.lang, tag: note.tag, navigate } });   // web_push 8030: iPhone đời mới tự hiện được dù trang bị dọn bộ nhớ
    const r = await fetch(sub.endpoint, { method: 'POST', headers: { Authorization: await vapid(key, sub.endpoint, now), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl), Urgency: 'high' }, body: await encrypt(text, sub.p256dh, sub.auth) });
    if (r.ok) return 'ok';
    console.log('push', new URL(sub.endpoint).host, r.status);
    return r.status === 404 || r.status === 410 ? 'gone' : 'retry';
}

/* ---------- mỗi phút: gửi các lần nhắc đã tới giờ ---------- */
const LATE = { ck: 3 * HOUR, wt: 6 * HOUR };   // trễ hơn mức này thì bỏ qua
async function handle(db, key, sub, now) {
    const del = () => db.prepare('DELETE FROM subs WHERE endpoint = ? AND token = ?').bind(sub.endpoint, sub.token).run();
    const share = await getShare(sub.token);
    if (!share || share.active === false) return del();   // HLV đã tắt link
    const remind = share.remind || {}, prefs = JSON.parse(sub.prefs || '{}'), idle = now - sub.seen > IDLE_DAYS * DAY;
    for (const o of occurrences(remind, prefs, sub.tz, sub.last_at, now)) {
        if (o.type === 'tr' ? o.start <= now : idle || now - o.at > LATE[o.type]) continue;
        if (o.type === 'ck') { const d = await getCheckin(sub.token, o.day); if (d && (d.kcal > 0 || d.submitted)) continue; }
        if (o.type === 'wt') { const [a, b] = await Promise.all([getCheckin(sub.token, o.day), getCheckin(sub.token, addDay(o.day, -1))]); if ((a && a.weight != null) || (b && b.weight != null)) continue; }
        const ttl = Math.round((o.type === 'tr' ? o.start - now : LATE[o.type]) / 1000);
        const res = await send(key, sub, Object.assign(message(o, sub.tz, sub.lang), { tag: 'nhac-' + o.type }), Math.max(60, ttl), now);
        if (res === 'gone') return del();
        if (res === 'retry') throw new Error('retry');
    }
    const next = occurrences(remind, prefs, sub.tz, now, now + 12 * HOUR)[0];   // tối đa 12 giờ xem lại 1 lần, phòng khi HLV đổi lịch mà không báo được
    await db.prepare('UPDATE subs SET last_at = ?, next_at = ? WHERE endpoint = ? AND token = ?').bind(now, next ? next.at : now + 12 * HOUR, sub.endpoint, sub.token).run();
}
export async function tick(env, now) {
    const key = await setup(env.DB);
    /* giữ chỗ trước (dời next_at 5 phút): 2 lượt chạy chồng nhau không gửi trùng, lượt nào lỗi thì 5 phút sau tự thử lại */
    const { results } = await env.DB.prepare('UPDATE subs SET next_at = ?1 WHERE rowid IN (SELECT rowid FROM subs WHERE next_at <= ?2 ORDER BY next_at LIMIT ?3) RETURNING *').bind(now + 5 * MIN, now, BATCH).all();
    await Promise.all(results.map((s) => handle(env.DB, key, s, now).catch((e) => console.log('sub', String(e)))));
    return results.length;
}

/* ---------- trang khách / app gọi vào ---------- */
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' };
const json = (o, status) => new Response(JSON.stringify(o), { status: status || 200, headers: Object.assign({ 'Content-Type': 'application/json' }, CORS) });
const okToken = (t) => typeof t === 'string' && /^[\w-]{8,64}$/.test(t);

async function subscribe(db, key, b, now) {
    const s = b.sub || {}, k = s.keys || {}; let host = '', page = '';
    try { const u = new URL(s.endpoint); if (u.protocol === 'https:') host = u.hostname; const p = new URL(b.page); if (p.protocol === 'https:' && /\/client\.html$/.test(p.pathname)) page = p.origin + p.pathname; } catch (e) {}
    let keys = false; try { keys = unb64u(k.p256dh).length === 65 && unb64u(k.auth).length === 16; } catch (e) {}
    if (!okToken(b.token) || !PUSH_HOSTS.test(host) || !page || !keys || s.endpoint.length > 1000) return json({ error: 'bad request' }, 400);
    const share = await getShare(b.token);
    if (!share || share.active === false) return json({ error: 'link off' }, 403);
    const p = b.prefs || {}, prefs = JSON.stringify({ ck: p.ck === '' || HM.test(p.ck) ? p.ck : null, wt: p.wt === '' || HM.test(p.wt) ? p.wt : null, tr: Number.isFinite(p.tr) ? p.tr : null });
    const lang = b.lang === 'en' ? 'en' : 'vi', tz = okTz(b.tz);
    const had = await db.prepare('SELECT 1 FROM subs WHERE endpoint = ? AND token = ?').bind(s.endpoint, b.token).first();
    await db.batch([
        db.prepare('INSERT INTO subs (endpoint, token, p256dh, auth, prefs, lang, tz, page, created, seen, last_at, next_at) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?9,?9,?9) ON CONFLICT (endpoint, token) DO UPDATE SET p256dh = ?3, auth = ?4, prefs = ?5, lang = ?6, tz = ?7, page = ?8, seen = ?9, last_at = ?9, next_at = ?9').bind(s.endpoint, b.token, k.p256dh, k.auth, prefs, lang, tz, page, now),
        db.prepare('DELETE FROM subs WHERE token = ?1 AND endpoint NOT IN (SELECT endpoint FROM subs WHERE token = ?1 ORDER BY seen DESC LIMIT ?2)').bind(b.token, MAX_DEVICES)
    ]);
    if (!had) {   // lần đầu bật: gửi ngay 1 thông báo để khách biết đã chạy
        const note = lang === 'en' ? { title: 'Reminders are on', body: "We'll remind you to check in and before each session." } : { title: 'Đã bật nhắc nhở', body: 'Bạn sẽ được nhắc check-in và trước giờ tập.' };
        await send(key, { endpoint: s.endpoint, token: b.token, p256dh: k.p256dh, auth: k.auth, lang, page }, Object.assign(note, { tag: 'nhac-on' }), 600, now).catch(() => {});
    }
    return json({ ok: true });
}

export default {
    async fetch(req, env) {
        if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
        const path = new URL(req.url).pathname, now = Date.now();
        try {
            const key = await setup(env.DB);
            if (req.method === 'GET' && path === '/key') return json({ key: key.pub });
            if (req.method !== 'POST') return json({ ok: true, name: 'may-chu-nhac' });
            const raw = await req.text(); if (raw.length > 5000) return json({ error: 'too big' }, 413);
            let b; try { b = JSON.parse(raw) || {}; } catch (e) { return json({ error: 'bad request' }, 400); }
            if (path === '/sub') return await subscribe(env.DB, key, b, now);
            if (!okToken(b.token)) return json({ error: 'bad request' }, 400);
            if (path === '/unsub') { await env.DB.prepare('DELETE FROM subs WHERE endpoint = ? AND token = ?').bind(String(b.endpoint || ''), b.token).run(); return json({ ok: true }); }
            if (path === '/touch') { await env.DB.prepare('UPDATE subs SET next_at = ? WHERE token = ?').bind(now, b.token).run(); return json({ ok: true }); }   // HLV vừa đổi lịch: tính lại giờ nhắc
            return json({ error: 'not found' }, 404);
        } catch (e) { console.log('error', String(e)); return json({ error: 'server' }, 500); }
    },
    async scheduled(ev, env, ctx) { ctx.waitUntil(tick(env, Date.now())); }
};
