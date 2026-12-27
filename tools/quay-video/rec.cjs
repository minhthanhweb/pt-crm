/* Quay video hướng dẫn từ app thật (giả lập).
   node rec.cjs <tên cảnh> <vi|en> [doc|ngang]  → out/<tên>_<vi|en>[_ngang].mp4 + .json (mốc phụ đề)
   doc = điện thoại, chế độ Đơn giản. ngang = laptop, chế độ Đầy đủ.
   STILL=1700 node rec.cjs ...  → chỉ xuất ảnh kiểm tra st_<tên>_<vi|en>[_ngang].jpg, mỗi 1,7 giây một hình.
   Khung hình đứng yên, KHÔNG zoom: chỗ cần nhìn được viền vàng nhấp nháy, xung quanh tối nhẹ.
   Cần: giả lập ở /home/user/sim/live, ffmpeg, playwright, npm i @fortawesome/fontawesome-free@6 @fontsource/be-vietnam-pro cạnh file này.
   Quay nhiều cảnh: ./all.sh "plan diem" "vi en" "doc ngang". Xong: node moc.cjs <repo>/video (chép mp4 + gộp moc.json);
   video mới thì thêm dòng vào LIST ở tour-video.js. */
const { open } = require('./lib.cjs'), fs = require('fs'), { spawn, execFileSync } = require('child_process');
const S = require('./scenes.cjs'), FPS = 30, DIR = process.env.DIR || 'out';
const [name, lang = 'vi', huong = 'doc'] = process.argv.slice(2), wide = huong === 'ngang';
const VW = wide ? 1120 : 390, VH = wide ? 704 : 560, DPR = wide ? 1.25 : 2, OUT = wide ? '1400:880' : '702:1008';
const file = name + '_' + lang + (wide ? '_ngang' : ''), sc = S[name], L = (a) => a[lang === 'en' ? 1 : 0];
const ease = (k) => k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);

(async () => {
    const { b, p, errs } = await open({ vw: VW, vh: VH, dpr: DPR, desk: wide, locale: lang === 'en' ? 'en-US' : 'vi-VN', ls: { pt_crm_lang: lang, pt_crm_ui_mode: wide ? 'full' : 'simple' } });
    await p.addStyleTag({ content: '#festTop,#festBottom,#toTopBtn,#tourHere{display:none!important} html{scroll-behavior:auto!important} #toastBox.gv-off{display:none!important}' });
    await p.evaluate(() => { document.documentElement.classList.remove('fest'); document.documentElement.removeAttribute('data-fest'); window.gvSee = (s) => [...document.querySelectorAll(s.replace(/#(gv_\w+)/g, '[data-gv="$1"]'))].find((e) => e.getBoundingClientRect().width > 0); });

    /* R = mọi thứ cần để ghép hình: ảnh chụp, đường đi con trỏ, lần bấm, khung nhấp nháy, phụ đề */
    const R = { t: 0, shots: [], fing: [{ t: 0, d: 0, x: VW * .62, y: VH * .7 }], taps: [], holds: [], box: [], caps: [] };
    const shot = async (f = 0) => { R.shots.push({ t: R.t, f, b: (await p.screenshot({ type: 'jpeg', quality: 92 })).toString('base64') }); };
    const rect = (sel) => p.evaluate((s) => { const v = gvSee(s); if (!v) throw Error('không thấy ' + s); const r = v.getBoundingClientRect(); let q = v.parentElement, fix = getComputedStyle(v).position === 'fixed'; for (let z = v.parentElement; z; z = z.parentElement) if (getComputedStyle(z).position === 'fixed') fix = true; let top = 0, bot = innerHeight; while (q && q !== document.body) { const c = getComputedStyle(q); if (/(auto|scroll)/.test(c.overflowY) && q.scrollHeight > q.clientHeight + 2) { const b = q.getBoundingClientRect(); top = Math.max(0, b.top); bot = Math.min(innerHeight, b.bottom); break; } if (c.position === 'fixed') break; q = q.parentElement; } return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, fix, top, bot, own: top > 0 || bot < innerHeight }; }, sel);
    const hidden = (r, cap) => { const t = r.own ? r.top + 4 : wide ? 48 : 40, b = r.own ? r.bot - 4 : VH - (wide ? 24 : 70), h = Math.min(r.h, cap) / 2; return r.y - h < t || r.y + h > b; };   /* bị khuất trong khung cuộn */
    const unbox = (d = 0) => { const l = R.box[R.box.length - 1]; if (l && l.e == null) l.e = R.t + d; };
    const box = (r) => { unbox(); const x = Math.max(5, r.x - r.w / 2 - 6), y = Math.max(wide && !r.fix ? 70 : 5, r.y - r.h / 2 - 6);   /* bản laptop: không đè lên thanh trên cùng */
        R.box.push({ t: R.t, e: null, x, y, w: Math.min(VW - 5, r.x + r.w / 2 + 6) - x, h: Math.min(VH - 5, r.y + r.h / 2 + 6) - y }); };
    const finger = (x, y, d = 600) => R.fing.push({ t: R.t, d, x, y });
    const read = () => { const c = R.caps[R.caps.length - 1]; if (c) R.t = Math.max(R.t, c.t + 1500 + c.text.length * 48); };   /* đủ giờ đọc phụ đề */
    const calm = async () => { if (await p.evaluate(() => { const b = document.getElementById('toastBox'), on = b && b.children.length > 0; if (on) b.replaceChildren(); return on; })) await shot(150); };   /* cất thông báo cũ */

    const A = {
        p, lang, wide, rect, shot, cam() { },
        hold: (ms) => { R.t += ms; },
        cap(vi, en) { read(); unbox(); R.caps.push({ t: R.t, text: lang === 'en' ? en : vi }); R.t += 300; },
        /* đặt tên tạm (data-gv) cho phần tử khó gọi tên, dùng lại bằng '#gv_...'; fn chạy trong trang */
        async tag(id, fn, arg) { await p.evaluate(({ id, fn, arg }) => { document.querySelectorAll('[data-gv="' + id + '"]').forEach((e) => e.removeAttribute('data-gv')); const e = eval('(' + fn + ')')(arg); if (!e) throw Error('không gắn được ' + id); e.dataset.gv = id; }, { id, fn: fn.toString(), arg }); return '#' + id; },
        async scroll(sel, at = .45) {
            const dy = await p.evaluate(({ s, at, VH }) => {
                const e = gvSee(s); if (!e) throw Error('không thấy ' + s); let q = e;
                while (q && q !== document.body) { const c = getComputedStyle(q); if (q !== e && /(auto|scroll)/.test(c.overflowY) && q.scrollHeight > q.clientHeight + 2) break; if (c.position === 'fixed') return 0; q = q.parentElement; }
                const x = window.__sc = !q || q === document.body ? document.scrollingElement : q, b = e.getBoundingClientRect(), v = x === document.scrollingElement ? { top: 0, height: VH } : x.getBoundingClientRect(); window.__s0 = x.scrollTop;
                return Math.max(-x.scrollTop, Math.min(x.scrollHeight - x.clientHeight - x.scrollTop, b.top + b.height / 2 - v.top - Math.min(v.height, VH - v.top) * at));
            }, { s: sel, at, VH });
            if (Math.abs(dy) < 4) return; unbox(); await calm(); R.t += 150;
            const n = Math.max(10, Math.min(26, Math.round(Math.abs(dy) / 26)));
            await A.anim(n, ({ k, arg }) => { __sc.scrollTop = __s0 + arg * k; }, dy); R.t += 200;
        },
        /* khoanh + đưa con trỏ tới */
        async move(sel) {
            let r = await rect(sel);
            if (hidden(r, 160)) { await A.scroll(sel); r = await rect(sel); }
            await calm(); box(r); R.t += 250; finger(r.x, Math.min(r.y, VH - 20)); R.t += 750; return r;
        },
        /* chỉ khoanh để giới thiệu, không bấm */
        async look(sel, ms = 1500, at) { if (at != null) await A.scroll(sel, at); let r = await rect(sel); if (hidden(r, VH * .75)) { await A.scroll(sel, r.h > VH * .5 ? .5 : .42); r = await rect(sel); } await calm(); box(r); finger(Math.min(VW - 26, r.x + r.w / 2 - 6), Math.min(VH - 30, r.y + r.h / 2 + 10), 500); R.t += ms; },
        async tap(sel, { act, after = 550, settle = 450, f = 120, at } = {}) {
            if (at != null) await A.scroll(sel, at); const r = await A.move(sel); R.t += 250; R.taps.push(R.t); R.t += 180;
            if (act) await p.evaluate(act.f || act, act.a); else await p.evaluate((s) => gvSee(s).click(), sel);
            unbox(-60); await p.waitForTimeout(settle); await shot(f); R.t += 120; finger(Math.min(VW - 24, r.x + 34), Math.min(VH - 20, r.y + 40), 420); R.t += after;
        },
        /* bấm nút nằm trên thông báo nổi (Hoàn tác) */
        async tapToast(sel) { const r = await rect(sel); box(r); R.t += 250; finger(r.x, r.y); R.t += 1000; R.taps.push(R.t); R.t += 180; await p.evaluate((s) => gvSee(s).click(), sel); unbox(60); await p.waitForTimeout(500); await shot(120); R.t += 900; },
        async type(sel, text, { clear } = {}) {
            await A.tap(sel, { after: 150, settle: 120, act: { f: ({ s, c }) => { const e = gvSee(s); e.focus({ preventScroll: true }); if (c) e.value = ''; }, a: { s: sel, c: clear } } }); box(await rect(sel));
            for (const ch of String(text)) { await p.evaluate(({ s, ch }) => { const e = gvSee(s); e.value += ch; e.dispatchEvent(new Event('input', { bubbles: true })); }, { s: sel, ch }); R.t += 75 + (ch.charCodeAt(0) * 7) % 45; await shot(); }
            R.t += 200; unbox(); await p.evaluate((s) => gvSee(s).dispatchEvent(new Event('change', { bubbles: true })), sel); await p.waitForTimeout(250); await shot(120); R.t += 300;
        },
        async pick(sel, val) { await A.tap(sel, { act: { f: ({ s, v }) => { const e = gvSee(s); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, a: { s: sel, v: val } } }); },
        /* k chạy 0 → 1 (đã làm mượt) */
        async anim(n, fn, arg) { for (let i = 1; i <= n; i++) { await p.evaluate(fn, { k: ease(i / n), arg }); await p.waitForTimeout(15); R.t += 1000 / FPS; await shot(); } },
        /* quay theo giờ thật, dùng cho mô hình 3D đang tự xoay */
        async live(ms) { const t0 = Date.now(), r0 = R.t; for (;;) { const e = Date.now() - t0; R.t = r0 + Math.min(e, ms); await shot(); if (e >= ms) break; } },
        /* bấm giữ rồi kéo: to = selector, {above: sel} (thả phía trên) hoặc {left: sel} (thả bên trái); side = 'before' | 'after' | '' (giữa) */
        async drag(from, to, { side = '', n = 30, dx = 0, see } = {}) {
            const a = await A.move(from); R.t += 200; const t0 = R.t; await p.mouse.move(a.x, a.y); await p.mouse.down(); await shot(); R.t += 250; unbox();
            let c = to; if (to.above) { const r = await rect(to.above); c = { x: Math.max(120, Math.min(VW - 120, a.x + 130)), y: r.y - r.h / 2 - (to.off || 50) }; } else if (to.left) { const r = await rect(to.left); c = { x: r.x - r.w / 2 - 90, y: a.y + 10 }; } else if (typeof to === 'string') { const r = await rect(to); c = { x: Math.min(VW - 90, r.x + dx), y: r.y + (side === 'before' ? -r.h * .4 : side === 'after' ? r.h * .4 : 0) }; } if (see) box(await rect(see));
            for (let i = 1; i <= n; i++) { const e = ease(i / n), x = a.x + (c.x - a.x) * e, y = a.y + (c.y - a.y) * e; await p.mouse.move(x, y); await p.waitForTimeout(12); R.t += 1000 / FPS; R.fing.push({ t: R.t, d: 0, x, y }); await shot(); }
            await p.waitForTimeout(80); await shot(); R.t += 650; unbox(); await p.mouse.up(); R.holds.push([t0, R.t]); await p.waitForTimeout(500); await shot(150); R.t += 700;
        },
        /* xoay mô hình 3D bằng cách kéo ngang trên khung */
        async spin(sel, d, n = 45) { const r = await rect(sel), y = r.y - r.h * .1; finger(r.x - d / 2, y, 500); R.t += 600; const t0 = R.t; await p.mouse.move(r.x - d / 2, y); await p.mouse.down(); for (let i = 1; i <= n; i++) { const x = r.x - d / 2 + d * ease(i / n); await p.mouse.move(x, y); await p.waitForTimeout(25); R.t += 1000 / FPS; R.fing.push({ t: R.t, d: 0, x, y }); await shot(); } await p.mouse.up(); R.holds.push([t0, R.t]); R.t += 300; },
        /* vào mục: điện thoại bấm ô, laptop bấm menu bên trái */
        async go(tab, tile, vi, en, viL, enL) {
            if (wide) { A.cap(viL || vi, enL || en); await A.tap('#btn-' + tab, { settle: 700 }); } else if (tile !== '') { A.cap(vi, en); await A.tap('#' + tab + ' .cl-tile' + tile, { settle: 700 }); }
        },
        /* sang trang con khác trong cùng mục (chỉ điện thoại; laptop đã thấy hết trên một trang) */
        async sub(view, tile, sel) { if (wide) return; await p.evaluate((v) => { window[v](''); scrollTo(0, 0); }, view); await p.waitForTimeout(500); await shot(200); R.t += 400; await A.tap(tile, { settle: 800 }); },
        async close() { R.t += 200; await A.tag('gv_x', () => { const m = [...document.querySelectorAll('.fixed.inset-0')].filter((x) => x.getBoundingClientRect().height > 0).pop(); return m && [...m.querySelectorAll('button')].find((x) => x.querySelector('.fa-xmark') || /^(×|Đóng|Close|Hủy|Cancel)$/.test(x.textContent.trim())); }); await A.tap('#gv_x', { settle: 600 }); }
    };

    await sc.prep(A); if (wide) await p.evaluate((t) => { switchTab(t); scrollTo(0, 0); }, sc.from || 'tab1');
    await p.waitForTimeout(700); await calm(); R.shots = []; R.t = 0;
    R.caps.push({ t: 0, text: L(sc.intro) }); R.t = 1900; await shot(250); R.t += 300;
    await sc.run(A); read(); unbox(); R.t += 600; const dur = R.t;

    /* ---- Ghép từng khung hình trên canvas ---- */
    fs.mkdirSync(DIR, { recursive: true });
    const q = await b.newPage(); await q.setContent(`<canvas width=${VW * DPR} height=${VH * DPR}></canvas>`);
    for (const s of ['latin', 'latin-ext', 'vietnamese']) { const d = fs.readFileSync(`${__dirname}/node_modules/@fontsource/be-vietnam-pro/files/be-vietnam-pro-${s}-800-normal.woff2`).toString('base64'); await q.evaluate(async ({ d, s }) => { const f = new FontFace('BV' + s, `url(data:font/woff2;base64,${d})`); await f.load(); document.fonts.add(f); }, { d, s }); }
    for (let i = 0; i < R.shots.length; i += 40) await q.evaluate((a) => { (window.SH = window.SH || []).push(...a); }, R.shots.slice(i, i + 40));
    await q.evaluate(async ({ R, title, sub, VW, VH, DPR, wide }) => {
        const c = document.querySelector('canvas'), g = c.getContext('2d'), F = 'BVlatin,BVlatin-ext,BVvietnamese,sans-serif', cache = new Map();
        const img = async (i) => { if (!cache.has(i)) { const m = new Image(); m.src = 'data:image/jpeg;base64,' + SH[i].b; await m.decode(); cache.set(i, m); if (cache.size > 6) cache.delete(cache.keys().next().value); } return cache.get(i); };
        const E = (k) => k <= 0 ? 0 : k >= 1 ? 1 : k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, at = (K, t) => { let x = K[0].x, y = K[0].y; for (let i = 1; i < K.length && t >= K[i].t; i++) { const e = K[i].d ? E((t - K[i].t) / K[i].d) : 1; x += (K[i].x - x) * e; y += (K[i].y - y) * e; } return { x, y }; };
        const rr = (o, m, r) => { g.beginPath(); g.roundRect(o.x - m, o.y - m, o.w + 2 * m, o.h + 2 * m, r); };
        let last = '';
        window.draw = async (t) => {
            let i = 0; while (i + 1 < SH.length && SH[i + 1].t <= t) i++;
            const s = SH[i], fade = s.f && i ? Math.min(1, (t - s.t) / s.f) : 1, f = at(R.fing, t), tp = R.taps.filter((x) => t >= x - 90 && t < x + 520).pop(), held = R.holds.some((h) => t >= h[0] && t < h[1]);
            const bx = R.box.filter((o) => t >= o.t && t < (o.e == null ? 1e9 : o.e) + 120).pop(); let ba = 0, bl = 0;
            if (bx) { ba = Math.min(1, (t - bx.t) / 220) * (bx.e != null && t > bx.e ? 1 - (t - bx.e) / 120 : 1); bl = (Math.floor((t - bx.t) / 100) * 100 % 800) / 800; }
            const key = [i, fade.toFixed(3), f.x.toFixed(1), f.y.toFixed(1), held, tp ? t : '', bx ? bx.t + ba.toFixed(2) + bl.toFixed(2) : '', t < 2300 ? t : ''].join(); if (key === last) return null; last = key;
            const A1 = await img(i), A0 = fade < 1 ? await img(i - 1) : null;
            g.setTransform(DPR, 0, 0, DPR, 0, 0); g.globalAlpha = 1; if (A0) g.drawImage(A0, 0, 0, VW, VH); g.globalAlpha = fade; g.drawImage(A1, 0, 0, VW, VH); g.globalAlpha = 1;
            /* khung nhấp nháy */
            if (bx && ba > 0) {
                const on = .5 + .5 * Math.cos(bl * 2 * Math.PI); g.globalAlpha = ba;
                g.beginPath(); g.rect(0, 0, VW, VH); g.roundRect(bx.x, bx.y, bx.w, bx.h, 12); g.fillStyle = 'rgba(0,0,0,.1)'; g.fill('evenodd');
                rr(bx, 2.5 + 4 * bl, 15 + 4 * bl); g.lineWidth = 3; g.strokeStyle = 'rgba(255,160,0,' + (.55 * (1 - bl)) + ')'; g.stroke();
                rr(bx, 1.5, 13); g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke(); rr(bx, 0, 12); g.lineWidth = 3.5; g.strokeStyle = 'rgba(255,150,0,' + (.4 + .6 * on) + ')'; g.stroke(); g.globalAlpha = 1;
            }
            /* gợn khi bấm, rồi con trỏ: chấm tròn trên điện thoại, mũi tên trên laptop */
            g.setTransform(DPR, 0, 0, DPR, f.x * DPR, f.y * DPR); let r = held ? 13 : 17;
            if (tp) { const d = t - tp; if (d < 0) r = 17 - 4 * (d + 90) / 90; else { r = 13 + 4 * Math.min(1, d / 200); const k = d / 520; g.beginPath(); g.arc(0, 0, (wide ? 10 : 17) + 28 * k, 0, 7); g.lineWidth = 3 * (1 - k) + .5; g.strokeStyle = 'rgba(255,150,0,' + (1 - k) * .9 + ')'; g.stroke(); } }
            if (wide) {
                if (held || tp) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = 'rgba(255,176,0,.45)'; g.fill(); }
                g.beginPath(); [[0, 0], [0, 21], [5, 16.5], [8.4, 24], [12, 22.4], [8.7, 15.2], [15.4, 15]].forEach((a, n) => n ? g.lineTo(a[0], a[1]) : g.moveTo(0, 0)); g.closePath(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 6; g.fillStyle = '#111'; g.fill(); g.shadowBlur = 0; g.lineWidth = 1.8; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.stroke();
            } else { g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = 'rgba(255,176,0,.62)'; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 14; g.fill(); g.shadowBlur = 0; g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke(); }
            /* màn mở đầu */
            if (t < 2250) {
                const a = t < 1900 ? 1 : 1 - (t - 1900) / 350, e = E(Math.min(1, t / 700)), px = wide ? 76 : 43, ln = wide ? 88 : 50, x0 = wide ? 90 : 35; g.setTransform(DPR, 0, 0, DPR, 0, 0); g.globalAlpha = a; g.fillStyle = '#0d0d0d'; g.fillRect(0, 0, VW, VH);
                g.font = '800 ' + px + 'px ' + F; g.textBaseline = 'alphabetic'; const ls = []; let l = ''; for (const w of title.split(' ')) { if (l && g.measureText(l + ' ' + w).width > VW - 2 * x0) { ls.push(l); l = w; } else l = l ? l + ' ' + w : w; } ls.push(l);
                const y0 = VH / 2 - (ls.length - 1) * ln / 2 + (wide ? 30 : 0); g.globalAlpha = a * e; g.fillStyle = '#fff'; ls.forEach((x, n) => g.fillText(x, x0, y0 + n * ln + (1 - e) * 20)); g.fillStyle = '#ffb000'; g.font = '800 ' + (wide ? 28 : 18) + 'px ' + F; g.fillText(sub, x0 + 1, y0 - px * 1.28 + (1 - e) * 12); g.globalAlpha = 1;
            }
            return c.toDataURL('image/jpeg', .92).slice(23);
        };
    }, { R: { ...R, shots: 0 }, title: L(sc.title), sub: L(sc.sub), VW, VH, DPR, wide });

    if (process.env.STILL) {
        const o = []; for (let t = 2600; t < dur; t += +process.env.STILL) { const d = await q.evaluate((t) => draw(t), t); if (d) { const f = `/tmp/st_${file}_${String(o.length).padStart(2, '0')}.jpg`; fs.writeFileSync(f, Buffer.from(d, 'base64')); o.push(f); } }
        execFileSync('montage', [...o, '-tile', wide ? '4x' : '8x', '-geometry', (wide ? '490x308' : '240x345') + '+3+3', `st_${file}.jpg`]); console.log(file, (dur / 1000).toFixed(1) + 's', errs); return b.close();
    }
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', FPS, '-i', '-', '-c:v', 'libx264', '-preset', process.env.PRE || 'slow', '-tune', 'animation', '-threads', '1', '-crf', process.env.CRF || '32',   /* nén kỹ: chậm khi quay, nhẹ khi xem */
        '-vf', `scale=${OUT}:flags=lanczos`, '-pix_fmt', 'yuv420p', '-g', FPS * 8, '-movflags', '+faststart', `${DIR}/${file}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
    let buf; for (let i = 0, N = Math.round(dur / 1000 * FPS); i < N; i++) { const d = await q.evaluate((t) => draw(t), i * 1000 / FPS); if (d) buf = Buffer.from(d, 'base64'); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r)); }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r));
    fs.writeFileSync(`${DIR}/${file}.json`, JSON.stringify({ dur: Math.round(dur), caps: R.caps.map((c) => [Math.round(c.t), c.text]) }));
    console.log(file, (dur / 1000).toFixed(1) + 's', (fs.statSync(`${DIR}/${file}.mp4`).size / 1024 | 0) + 'KB', errs); await b.close();
})().catch((e) => { console.error(file, e.message.split('\n')[0], (e.stack.match(/scenes\.cjs:\d+/) || [''])[0]); process.exit(1); });
