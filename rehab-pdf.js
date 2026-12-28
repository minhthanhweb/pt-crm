/* =========================================================================
   PHỤC HỒI VẬN ĐỘNG: tạo file PDF gửi khách (rehab.js tải khi bấm "Xuất PDF gửi khách")
   Không dùng thư viện: vẽ từng trang A4 lên canvas (đủ dấu tiếng Việt), rồi gói các trang thành PDF.
   Nút video trong file bấm được. Chữ trong file là hình nên không bôi đen để chép được.
   RHPdf.make(doc) → { blob, pages: [ảnh xem trước] }. doc do fileDoc() trong rehab.js soạn:
     { title, sub, meta: [dòng], phases: [{ n, name, goal, now, ex: [{ n, how, dose, vid, vt: chữ trên nút }], ok: [mốc] }],
       pain: { h, rows: [[màu g|y|r, mức, việc cần làm]] }, boxes: [{ h, t, red }], disc, L: { ex, page } }
   ========================================================================= */
(function () {
    'use strict';
    var W = 595, HT = 842, M = 40, S = 2.5, BOT = HT - 44, FF = "'Be Vietnam Pro', 'Segoe UI', Roboto, Arial, sans-serif";
    var C = { ink: '#111111', mute: '#5B5B5B', line: '#DADADA', g: '#047857', gb: '#ECFDF5', y: '#92400E', yb: '#FFFBEB', r: '#B91C1C', rb: '#FEF2F2' };

    function draw(doc) {
        var pages = [], x, y, dry = false;
        function page() { var c = document.createElement('canvas'); c.width = W * S; c.height = HT * S; x = c.getContext('2d'); x.scale(S, S); x.fillStyle = '#fff'; x.fillRect(0, 0, W, HT); x.textBaseline = 'alphabetic'; pages.push({ c: c, links: [] }); y = M; }
        function font(size, w) { x.font = w + ' ' + size + 'px ' + FF; }
        /* Viết đoạn văn, tự xuống dòng, trả về y mới */
        function text(s, px, py, w, size, weight, color, lh) {
            font(size, weight); lh = lh || size * 1.45; var line = '';
            String(s).split(/\s+/).concat(null).forEach(function (t) {
                if (t !== null && (!line || x.measureText(line + ' ' + t).width <= w)) { line = line ? line + ' ' + t : t; return; }
                if (line) { if (!dry) { x.fillStyle = color; x.fillText(line, px, py + size); } py += lh; }
                line = t;
            });
            return py;
        }
        function box(px, py, w, h, r, fill, stroke) { if (dry) return; x.beginPath(); x.roundRect(px, py, w, h, r); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = .8; x.stroke(); } }
        /* Một khối không bị cắt đôi giữa 2 trang: đo trước, không đủ chỗ thì sang trang. keep = chỗ cần chừa thêm bên dưới */
        function block(fn, keep) { var y0 = y; dry = true; fn(); var h = y - y0; y = y0; dry = false; if (y0 + h + (keep || 0) > BOT && y0 > M) page(); fn(); }
        function head(s, keep) { block(function () { y += 6; y = text(s, M, y, W - 2 * M, 12, 800, C.ink) + 4; }, keep || 60); }

        page();
        block(function () {
            y = text(doc.title, M, y, W - 2 * M, 10, 700, C.mute) + 1;
            y = text(doc.sub, M, y, W - 2 * M, 21, 800, C.ink, 27) + 2;
            doc.meta.forEach(function (m) { y = text(m, M, y, W - 2 * M, 10.5, 500, C.mute); });
            y += 8;
        });
        doc.phases.forEach(function (p) {
            block(function () {
                var y0 = y; y += 10; y = text(p.n + '. ' + p.name, M + 14, y, W - 2 * M - 28, 14, 800, p.now ? '#FFFFFF' : C.ink); y = text(p.goal, M + 14, y, W - 2 * M - 28, 10.5, 500, p.now ? '#E5E5E5' : C.mute) + 8;
                if (!dry) { var end = y; box(M, y0, W - 2 * M, y - y0, 9, p.now ? C.ink : '#F4F4F4'); y = y0 + 10; y = text(p.n + '. ' + p.name, M + 14, y, W - 2 * M - 28, 14, 800, p.now ? '#FFFFFF' : C.ink); text(p.goal, M + 14, y, W - 2 * M - 28, 10.5, 500, p.now ? '#E5E5E5' : C.mute); y = end; }
                y += 6;
            }, 90);
            head(doc.L.ex, 70);
            p.ex.forEach(function (e, i) {
                block(function () {
                    var bw = 84, tw = W - 2 * M - bw - 34, y0 = y;
                    y += 3; if (!dry) { font(11, 800); x.fillStyle = C.ink; x.fillText((i + 1) + '.', M, y + 11); }
                    y = text(e.n, M + 20, y, tw, 11.5, 700, C.ink); y = text(e.how, M + 20, y, tw, 10.5, 500, C.ink); y = text(e.dose, M + 20, y, tw, 10, 500, C.mute) + 6;
                    box(W - M - bw, y0 + 4, bw, 24, 6, null, C.ink);
                    if (!dry) {
                        font(10, 700); x.fillStyle = C.ink; x.textAlign = 'center'; x.fillText('▶ ' + e.vt, W - M - bw / 2, y0 + 19.5); x.textAlign = 'left';
                        pages[pages.length - 1].links.push([W - M - bw, y0 + 4, bw, 24, e.vid]);
                        x.fillStyle = C.line; x.fillRect(M, y, W - 2 * M, .7);
                    }
                    y += 3;
                });
            });
            head(p.okh);
            p.ok.forEach(function (o) { block(function () { box(M + 1, y + 1, 11, 11, 2.5, null, C.mute); y = text(o, M + 20, y, W - 2 * M - 20, 10.5, 500, C.ink) + 3; }); });
            y += 8;
        });
        head(doc.pain.h, 125);
        doc.pain.rows.forEach(function (r) { block(function () {
            var y0 = y, w = W - 2 * M; y += 6; var y1 = text(r[1], M + 12, y, 190, 10.5, 800, C[r[0]]), y2 = text(r[2], M + 212, y, w - 224, 10.5, 500, C.ink), end = Math.max(y1, y2) + 5;
            if (!dry) { box(M, y0, w, end - y0, 6, C[r[0] + 'b']); text(r[1], M + 12, y, 190, 10.5, 800, C[r[0]]); text(r[2], M + 212, y, w - 224, 10.5, 500, C.ink); }
            y = end + 4;
        }); });
        doc.boxes.forEach(function (b) { block(function () { y += 6; y = text(b.h, M, y, W - 2 * M, 12, 800, b.red ? C.r : C.ink) + 1; y = text(b.t, M, y, W - 2 * M, 10.5, 500, C.ink) + 2; }); });
        block(function () { y += 10; y = text(doc.disc, M, y, W - 2 * M, 9.5, 500, C.mute); });
        pages.forEach(function (p, i) { x = p.c.getContext('2d'); font(9, 500); x.fillStyle = C.mute; x.fillText(doc.foot, M, HT - 22); x.textAlign = 'right'; x.fillText(doc.L.page + ' ' + (i + 1) + '/' + pages.length, W - M, HT - 22); x.textAlign = 'left'; });
        return pages;
    }

    /* Gói các trang ảnh JPEG thành 1 file PDF */
    function pdf(pages, title) {
        var enc = new TextEncoder(), parts = [], len = 0, off = [];
        function put(d) { if (typeof d === 'string') d = enc.encode(d); parts.push(d); len += d.length; }
        function obj(n, body, bin) { off[n] = len; put(n + ' 0 obj\n' + body); if (bin) { put('\nstream\n'); put(bin); put('\nendstream'); } put('\nendobj\n'); }
        var hex = 'FEFF'; for (var k = 0; k < title.length; k++) hex += ('000' + title.charCodeAt(k).toString(16)).slice(-4).toUpperCase();
        put('%PDF-1.4\n%\u00e2\u00e3\n');
        obj(1, '<< /Type /Catalog /Pages 2 0 R >>'); obj(2, '<< /Type /Pages /Count ' + pages.length + ' /Kids [' + pages.map(function (p, i) { return (4 + i * 3) + ' 0 R'; }).join(' ') + '] >>'); obj(3, '<< /Title <' + hex + '> >>');
        pages.forEach(function (p, i) {
            var n = 4 + i * 3, ph = p.h || HT, cs = 'q ' + W + ' 0 0 ' + ph + ' 0 0 cm /I Do Q'; /* p.h: trang dài hơn A4 */
            obj(n, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + ph + '] /Resources << /XObject << /I ' + (n + 2) + ' 0 R >> >> /Contents ' + (n + 1) + ' 0 R /Annots [' + p.links.map(function (l) {
                return '<< /Type /Annot /Subtype /Link /Border [0 0 0] /Rect [' + [l[0], ph - l[1] - l[3], l[0] + l[2], ph - l[1]].map(function (v) { return v.toFixed(1); }).join(' ') + '] /A << /S /URI /URI (' + l[4].replace(/[\\()]/g, '\\$&') + ') >> >>';
            }).join(' ') + '] >>');
            obj(n + 1, '<< /Length ' + cs.length + ' >>', cs);
            obj(n + 2, '<< /Type /XObject /Subtype /Image /Width ' + p.c.width + ' /Height ' + p.c.height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.jpg.length + ' >>', p.jpg);
        });
        var at = len, n = off.length;
        put('xref\n0 ' + n + '\n0000000000 65535 f \n'); for (var i = 1; i < n; i++) put(('000000000' + off[i]).slice(-10) + ' 00000 n \n');
        put('trailer\n<< /Size ' + n + ' /Root 1 0 R /Info 3 0 R >>\nstartxref\n' + at + '\n%%EOF');
        return new Blob(parts, { type: 'application/pdf' });
    }

    window.RHPdf = {
        make: async function (doc) {
            try { await Promise.all([500, 700, 800].map(function (w) { return document.fonts.load(w + ' 12px "Be Vietnam Pro"', 'Phục hồi ế ợ'); })); } catch (e) {}
            return this.pack(draw(doc), doc.sub);
        },
        /* Gói các trang canvas [{ c, links, h: chiều cao, mặc định A4 }] thành PDF; prog-report.js (báo cáo Tăng tạ) cũng dùng */
        pack: function (pages, title) {
            var urls = [];
            pages.forEach(function (p) { var u = p.c.toDataURL('image/jpeg', .88), b = atob(u.split(',')[1]); p.jpg = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) p.jpg[i] = b.charCodeAt(i); urls.push(u); });
            return { blob: pdf(pages, title), pages: urls };
        }
    };
})();
