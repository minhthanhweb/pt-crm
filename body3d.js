/* =========================================================================
   MÔ HÌNH CƠ THỂ 3D (vẽ bằng WebGL thuần, không cần thư viện ngoài)
   - Chỉ tải khi bấm nút "Mô hình 3D" ở Thư viện bài tập (index.html, các hàm bd*).
   - Dữ liệu hình: body3d-data.js (window.BODY3D_DATA). Chỉ lưu nửa người bên trái, nửa kia vẽ lật gương.
   - Mã vùng: 'nhóm' hoặc 'nhóm.phần' (vd 'tri.long'). Chọn 'tri' thì đỏ cả nhóm, chọn 'tri.long' thì đỏ 1 phần, các phần anh em hồng nhạt.
   - Dùng: const v = Body3D.create(canvas, { female, onPick(mã, tênCơ), onHover(mã) }); v.focus('chest'); v.sex(nữ?); v.reset(); v.theme(tối?); v.stop();
   Muốn đổi màu: sửa THEME. Muốn đổi góc nhìn khi phóng vào 1 vùng: sửa VIEW.
   ========================================================================= */
(function () {
    'use strict';
    // body = phần không bấm (đầu, tay, xương), mus = cơ, sel = vùng đang chọn, sib = phần khác cùng nhóm, dim = cơ khi có vùng khác đang chọn
    const THEME = {
        dark: { body: [0.36, 0.36, 0.38], mus: [0.74, 0.70, 0.69], hov: [0.95, 0.62, 0.60], sel: [0.93, 0.13, 0.20], sib: [0.74, 0.44, 0.44], dim: [0.47, 0.45, 0.45] },
        light: { body: [0.66, 0.66, 0.68], mus: [0.80, 0.74, 0.72], hov: [0.96, 0.60, 0.58], sel: [0.86, 0.07, 0.15], sib: [0.93, 0.68, 0.66], dim: [0.76, 0.73, 0.72] }
    };
    // Góc nhìn từng vùng: yaw = xoay ngang (độ, 0 = trước mặt, 180 = sau lưng, dấu + = bên trái cơ thể), d = khoảng cách (m)
    const VIEW = {
        chest_up: { yaw: 8, d: 1.15 }, chest: { yaw: 8, d: 1.15 }, delt_f: { yaw: 30, d: 1.0 }, delt_s: { yaw: 80, d: 1.0 }, delt_r: { yaw: 145, d: 1.0 },
        bi: { yaw: 25, d: 1.05 }, tri: { yaw: 150, d: 1.05 }, fore: { yaw: 40, d: 1.15 }, abs: { yaw: 12, d: 1.35 },
        traps: { yaw: 170, d: 1.1 }, midback: { yaw: 172, d: 1.3 }, lats: { yaw: 160, d: 1.4 }, lowback: { yaw: 175, d: 1.3 },
        glute: { yaw: 160, d: 1.35 }, quad: { yaw: 15, d: 1.65 }, ham: { yaw: 172, d: 1.6 }, adduct: { yaw: 0, d: 1.45 }, calf: { yaw: 165, d: 1.45 }, tib: { yaw: 25, d: 1.45 },
        'midback.cuff': { yaw: 160, d: 1.15 }, 'lats.teres': { yaw: 158, d: 1.15 }, 'abs.obl': { yaw: 48, d: 1.35 }, 'glute.med': { yaw: 125, d: 1.3 }, 'quad.vl': { yaw: 50, d: 1.6 }, 'quad.vm': { yaw: -8, d: 1.6 },
        'tri.lat': { yaw: 125, d: 1.05 }, 'tri.med': { yaw: 160, d: 0.95 }, 'bi.brach': { yaw: 70, d: 0.95 }, 'bi.short': { yaw: 5, d: 1.0 }, 'fore.ext': { yaw: 130, d: 1.1 }, 'fore.flex': { yaw: 15, d: 1.1 }, 'fore.brad': { yaw: 45, d: 1.1 }, 'calf.sol': { yaw: 110, d: 1.4 }
    };
    const FOV = 28 * Math.PI / 180, HOME = { yaw: 0.35, pitch: 0.04, d: 4.0, x: 0, y: 0.87, z: 0, px: 0 }, MIN_D = 0.7, MAX_D = 5.5;
    // Giới hạn dịch khung nhìn: y = độ cao đang nhìn (m), px = lệch ngang theo màn hình (m)
    const PAN = { y: [0.05, 1.68], px: [-0.45, 0.45] };
    const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');

    /* ---------- Giải nén dữ liệu hình ---------- */
    let geo = null;
    function decode() {
        if (geo) return geo;
        const D = window.BODY3D_DATA, s = atob(D.bin), nv = D.nv, ni = D.ni, b = new Uint8Array(s.length);
        for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
        const ao = new Uint8Array(nv), idx = new Uint16Array(ni);
        for (let i = 0, q = 0, a = 6 * nv; i < nv; i++) ao[i] = q = (q + b[a + i]) & 255;
        for (let i = 0, nx = 0, a = 7 * nv; i < ni; i++) { const v = nx - (b[a + i] | b[a + ni + i] << 8); if (v === nx) nx++; idx[i] = v; }
        let st = 0; const parts = D.parts.map(r => { const p = { z: D.zones[r[0]], mid: !!r[1], sex: r[2], st, n: r[3], name: r[4] }; st += r[3]; return p; }); // sex: 0 dùng chung, 1 chỉ nam, 2 chỉ nữ
        const body = at => {
            const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), cen = {};
            for (let k = 0; k < 3; k++) for (let i = 0, q = 0, a = at + k * 2 * nv; i < nv; i++) { const z = b[a + i] | b[a + nv + i] << 8; q += (z >> 1) ^ -(z & 1); pos[i * 3 + k] = D.lo[k] + q * D.sc; }
            for (let i = 0; i < ni; i += 3) { // pháp tuyến mượt theo diện tích
                const x = idx[i] * 3, y = idx[i + 1] * 3, z = idx[i + 2] * 3;
                const ax = pos[y] - pos[x], ay = pos[y + 1] - pos[x + 1], az = pos[y + 2] - pos[x + 2], bx = pos[z] - pos[x], by = pos[z + 1] - pos[x + 1], bz = pos[z + 2] - pos[x + 2];
                const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
                for (const v of [x, y, z]) { nor[v] += nx; nor[v + 1] += ny; nor[v + 2] += nz; }
            }
            // tâm từng vùng (cả nhóm lẫn phần nhỏ) để phóng tới; mặt lộ ra ngoài nặng hơn
            parts.forEach(p => { if (!p.z) return; for (const key of new Set([p.z, p.z.split('.')[0]])) { const c = cen[key] = cen[key] || [0, 0, 0, 0]; for (let i = p.st; i < p.st + p.n; i++) { const v = idx[i], w = ao[v] + 1; c[0] += pos[v * 3] * w; c[1] += pos[v * 3 + 1] * w; c[2] += pos[v * 3 + 2] * w; c[3] += w; } } });
            Object.keys(cen).forEach(k => { const c = cen[k]; cen[k] = [c[0] / c[3], c[1] / c[3], c[2] / c[3]]; });
            return { pos, nor, cen };
        };
        // Thân nam / nữ chỉ giải nén khi cần tới (mở nhanh gấp đôi). box = hộp bao từng cơ, để dò điểm bấm nhanh
        const made = {}, get = f => made[f] || (made[f] = boxes(body(f ? 7 * nv + 2 * ni : 0)));
        const boxes = B => { B.box = parts.map(p => { const o = [9, 9, 9, -9, -9, -9]; for (let i = p.st; i < p.st + p.n; i++) for (let k = 0, v = idx[i] * 3; k < 3; k++) { const q = B.pos[v + k]; if (q < o[k]) o[k] = q; if (q > o[k + 3]) o[k + 3] = q; } return o; }); return B; };
        // gộp khúc liền nhau cùng vùng + cùng kiểu thành 1 lần vẽ
        const runs = [];
        parts.forEach(p => { const l = runs[runs.length - 1]; if (l && l.z === p.z && l.mid === p.mid && l.sex === p.sex) l.n += p.n; else runs.push({ z: p.z, mid: p.mid, sex: p.sex, st: p.st, n: p.n }); });
        return geo = { get, ao, idx, parts, runs };
    }

    const VS = 'attribute vec3 p,n;attribute float a;uniform mat4 m;uniform float s;varying vec3 N,W;varying float A;void main(){vec3 q=vec3(p.x*s,p.yz);N=vec3(n.x*s,n.yz);W=q;A=a;gl_Position=m*vec4(q,1.);}';
    const FS = 'precision highp float;varying vec3 N,W;varying float A;uniform vec3 c,e,L;uniform float g;void main(){vec3 v=normalize(e-W),n=normalize(N);if(dot(n,v)<0.)n=-n;' +
        'float k=max(dot(n,L),0.),b=max(dot(n,normalize(vec3(-L.x,.15,-L.z))),0.),h=n.y*.5+.5,o=mix(.30,1.,smoothstep(0.,.85,A)),f=pow(1.-max(dot(n,v),0.),3.);' +
        'float sp=pow(max(dot(n,normalize(L+v)),0.),36.)*.16;vec3 l=c*(.30+.22*h+.62*k+.16*b)*o+vec3(sp*o)+(c*.5+.12)*f*o*g;gl_FragColor=vec4(pow(l,vec3(.92)),1.);}';

    function create(cv, opt) {
        opt = opt || {};
        const gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' });
        if (!gl) throw new Error('no-webgl');
        const G = decode(); let fem = !!opt.female, B0 = G.get(fem); const has = p => !p.sex || p.sex === (fem ? 2 : 1);
        const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); return o; };
        let U = {}, vb = [];
        // nạp hình nam hoặc nữ vào card đồ họa
        function fill() { [B0.pos, B0.nor].forEach((d, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, vb[i]); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); }); }
        function setup() {
            const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
            gl.linkProgram(pr); gl.useProgram(pr);
            vb = [];
            [['p', B0.pos, 3, gl.FLOAT, false], ['n', B0.nor, 3, gl.FLOAT, false], ['a', G.ao, 1, gl.UNSIGNED_BYTE, true]].forEach(r => {
                const l = gl.getAttribLocation(pr, r[0]); vb.push(gl.createBuffer()); gl.bindBuffer(gl.ARRAY_BUFFER, vb[vb.length - 1]); gl.bufferData(gl.ARRAY_BUFFER, r[1], gl.STATIC_DRAW);
                gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, r[2], r[3], r[4], 0, 0);
            });
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, G.idx, gl.STATIC_DRAW);
            U = {}; ['m', 's', 'c', 'e', 'L', 'g'].forEach(k => { U[k] = gl.getUniformLocation(pr, k); });
            gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
        }
        setup();

        const cam = Object.assign({}, HOME); let anim = null, vel = 0, zl = 0, last = 0, slow = 0, qual = 1, res = 1, sharp = 0, hp = null, raf = 0, dead = false, sel = '', hov = '', T = THEME.dark, W = 1, H = 1;
        const ask = () => { if (!raf && !dead) raf = requestAnimationFrame(frame); };
        // Đủ xa để thấy cả người, theo khung hẹp hay rộng
        const homeD = () => Math.max(1.86 / (2 * Math.tan(FOV / 2)), 0.80 / (2 * Math.tan(FOV / 2) * Math.max(0.2, W / H)));
        // Số điểm ảnh của khung vẽ: k = 1 là nét nhất, nhỏ hơn thì nhẹ máy hơn
        function setRes(k) { res = k; const q = Math.min(window.devicePixelRatio || 1, 2) * k, w = Math.round(W * q), h = Math.round(H * q); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
        function resize() {
            const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return;
            const was = homeD(); W = r.width; H = r.height; setRes(res); if (opt.onSize) opt.onSize();
            if (cam.first !== 1 || !sel && !anim && Math.abs(cam.d - was) < 0.02) { if (!sel) cam.d = homeD(); cam.first = 1; }
            ask();
        }
        // Vị trí mắt + trục nhìn
        function basis() {
            const cp = Math.cos(cam.pitch), f = [Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), Math.cos(cam.yaw) * cp];
            const r = [Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)], u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
            return { f, r, u, e: [cam.x + f[0] * cam.d + r[0] * cam.px, cam.y + f[1] * cam.d, cam.z + f[2] * cam.d + r[2] * cam.px] };
        }
        function matrix(B) {
            const t = 1 / Math.tan(FOV / 2), as = W / H, n = 0.1, f = 12, dt = v => -(v[0] * B.e[0] + v[1] * B.e[1] + v[2] * B.e[2]), A = (f + n) / (n - f), C = 2 * f * n / (n - f), X = t / as;
            const dz = dt(B.f);
            return new Float32Array([B.r[0] * X, B.u[0] * t, B.f[0] * A, -B.f[0], B.r[1] * X, B.u[1] * t, B.f[1] * A, -B.f[1], B.r[2] * X, B.u[2] * t, B.f[2] * A, -B.f[2], dt(B.r) * X, dt(B.u) * t, dz * A + C, -dz]);
        }
        // Mỗi khung hình: tính theo thời gian thật (dt) nên màn 60Hz hay 144Hz đều xoay như nhau
        function frame(now) {
            raf = 0; if (dead) return;
            const gap = now - last, dt = last && gap < 100 ? gap : 16; last = now; let more = false;
            // máy không kịp vẽ (>24ms/khung, nhiều khung liền) → giảm độ nét khi đang chuyển động, dừng lại thì nét như cũ
            if (gap < 100) { slow = gap > 24 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 5 && qual > 0.55) { qual = Math.max(0.55, qual * 0.8); slow = 0; } }
            clearTimeout(sharp); if (res !== qual && (anim || vel || zl || drag)) setRes(qual);
            if (anim) {
                const k = Math.min(1, (now - (anim.t0 = anim.t0 || now)) / anim.ms), s = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2;
                ['yaw', 'pitch', 'd', 'x', 'y', 'z', 'px'].forEach(q => { cam[q] = anim.a[q] + (anim.b[q] - anim.a[q]) * s; });
                if (k < 1) more = true; else anim = null;
            } else if (Math.abs(vel) > 0.00003 && !drag) { cam.yaw += vel * dt; vel *= Math.exp(-dt / 230); more = true; } else if (!drag) vel = 0;
            if (zl) { const f = 1 - Math.exp(-dt / 70), s = Math.abs(zl) < 0.002 ? zl : zl * f; zl -= s; zoomBy(Math.exp(s)); if (zl) more = true; } // lăn chuột: phóng từ từ
            if (hp && !drag && !anim) { const h = hit(hp[0], hp[1]), z = h && h.z || ''; cv.style.cursor = z ? 'pointer' : 'grab'; if (z !== hov) { hov = z; if (opt.onHover) opt.onHover(z); } } hp = null;
            if (raf) { cancelAnimationFrame(raf); raf = 0; }
            draw(); if (opt.onMove) opt.onMove(cam);
            if (drag && now - (drag.t || 0) < 120) more = true;
            if (more) ask(); else { last = 0; if (res < 1 && !drag) sharp = setTimeout(() => { if (!dead && !raf) { setRes(1); draw(); } }, 150); }
        }
        const inZ = (z, k) => z === k || z.startsWith(k + '.');
        let mk = null; // { main: [vùng], also: [vùng] }: tô nhiều vùng cùng lúc (bài tập / cả buổi)
        const inA = (z, a) => a.some(k => inZ(z, k));
        function draw() {
            if (gl.isContextLost()) return;
            const B = basis(); gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            gl.uniformMatrix4fv(U.m, false, matrix(B)); gl.uniform3fv(U.e, B.e); gl.uniform1f(U.g, T === THEME.dark ? 1 : 0.35);
            const L = [0, 1, 2].map(i => B.f[i] * 0.72 - B.r[i] * 0.45 + B.u[i] * 0.55), ll = Math.hypot(L[0], L[1], L[2]); gl.uniform3fv(U.L, L.map(x => x / ll));
            for (const s of [1, -1]) { gl.uniform1f(U.s, s);
                for (const r of G.runs) { if (r.mid && s < 0 || !has(r)) continue;
                    gl.uniform3fv(U.c, !r.z ? T.body : mk ? (inA(r.z, mk.main) ? T.sel : r.z === hov ? T.hov : inA(r.z, mk.also) ? T.sib : T.dim) : sel && inZ(r.z, sel) ? T.sel : r.z === hov ? T.hov : sel && inZ(r.z, sel.split('.')[0]) ? T.sib : sel ? T.dim : T.mus);
                    gl.drawElements(gl.TRIANGLES, r.n, gl.UNSIGNED_SHORT, r.st * 2); } }
        }
        // Bấm trúng cơ nào: bắn 1 tia từ mắt, lấy mặt gần nhất
        function hit(cx, cy) {
            const r = cv.getBoundingClientRect(), t = Math.tan(FOV / 2), x = ((cx - r.left) / r.width * 2 - 1) * t * r.width / r.height, y = (1 - (cy - r.top) / r.height * 2) * t, B = basis();
            const d = [0, 1, 2].map(i => -B.f[i] + B.r[i] * x + B.u[i] * y), P = B0.pos, I = G.idx; let best = 1e9, out = null;
            for (const s of [1, -1]) { const ex = B.e[0] * s, ey = B.e[1], ez = B.e[2], dx = d[0] * s, dy = d[1], dz = d[2];
                for (let pi = 0; pi < G.parts.length; pi++) { const p = G.parts[pi]; if (p.mid && s < 0 || !has(p)) continue;
                    // tia không chạm hộp bao (hoặc hộp nằm sau mặt đã trúng) thì bỏ qua cả cơ
                    const o = B0.box[pi]; let t0 = 0, t1 = best;
                    const slab = (e, d, a, b) => { if (Math.abs(d) < 1e-9) { if (e < a || e > b) t1 = -1; return; } let u = (a - e) / d, w = (b - e) / d; if (u > w) { const q = u; u = w; w = q; } if (u > t0) t0 = u; if (w < t1) t1 = w; };
                    slab(ex, dx, o[0], o[3]); slab(ey, dy, o[1], o[4]); slab(ez, dz, o[2], o[5]); if (t0 > t1) continue;
                    for (let i = p.st, n = p.st + p.n; i < n; i += 3) {
                        const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2];
                        const ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, vx = P[c] - ax, vy = P[c + 1] - ay, vz = P[c + 2] - az;
                        const hx = dy * vz - dz * vy, hy = dz * vx - dx * vz, hz = dx * vy - dy * vx, det = ux * hx + uy * hy + uz * hz; if (det > -1e-12 && det < 1e-12) continue;
                        const f = 1 / det, sx = ex - ax, sy = ey - ay, sz = ez - az, q = f * (sx * hx + sy * hy + sz * hz); if (q < 0 || q > 1) continue;
                        const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, w = f * (dx * qx + dy * qy + dz * qz); if (w < 0 || q + w > 1) continue;
                        const k = f * (vx * qx + vy * qy + vz * qz); if (k > 0.01 && k < best) { best = k; out = { z: p.z, name: p.name, side: s }; }
                    } } }
            return out;
        }
        // Bấm hụt sát mép cơ (ngón tay to): dò thêm vòng quanh điểm chạm
        function pick(cx, cy, touch) {
            let h = hit(cx, cy); if (h && h.z) return h;
            const R = touch ? [9, 17] : [5];
            for (const r of R) for (let i = 0; i < 8; i++) { const q = hit(cx + r * Math.cos(i * 0.785), cy + r * Math.sin(i * 0.785)); if (q && q.z) return q; }
            return h;
        }
        function go(b, ms) {
            const a = {}; ['yaw', 'pitch', 'd', 'x', 'y', 'z', 'px'].forEach(q => { a[q] = cam[q]; });
            const tau = Math.PI * 2; b.yaw = a.yaw + ((b.yaw - a.yaw) % tau + tau * 1.5) % tau - Math.PI; vel = 0; zl = 0;
            anim = { a, b, ms: RM && RM.matches ? 1 : ms }; ask();
        }
        function focus(z, side, far) { // side: 1 = nửa trái cơ thể, -1 = nửa phải (bên vừa bấm)
            if (far) sel = ''; else { sel = z; mk = null; } const g = z.split('.')[0], c = B0.cen[z], v = VIEW[z] || VIEW[g] || { yaw: 0, d: 1.4 }; if (!c) return;
            const s = side || (Math.sin(cam.yaw) < -0.15 ? -1 : 1), asp = W / H, near = Math.max(1, 0.72 / asp);
            // nhóm nằm gần giữa người thì nhìn cả 2 bên, nhóm ở tay/vai thì nhìn 1 bên
            const wide = /^(chest|chest_up|abs|traps|midback|lats|lowback|glute|quad|ham|adduct|calf|tib)$/.test(g) && z !== 'midback.cuff' && z !== 'lats.teres';
            go({ yaw: s * v.yaw * Math.PI / 180, pitch: 0.06, d: Math.min(v.d * near * (far || 1), homeD()), x: wide ? c[0] * 0.25 * s : c[0] * s, y: c[1], z: c[2] * 0.6, px: 0 }, 650);
        }
        function reset(back) { sel = ''; go(Object.assign({}, HOME, { yaw: (back === undefined ? Math.cos(cam.yaw) < 0 : back) ? Math.PI - 0.35 : 0.35, d: homeD() }), 550); }

        /* ---------- Chuột / ngón tay: 1 ngón xoay, 2 ngón phóng to + dịch, con lăn phóng to, chuột phải (hoặc giữ Shift) kéo để dịch ---------- */
        const pts = new Map(); let drag = null, pin = 0;
        // Dịch khung nhìn; px / y tính bằng mét, tự chặn ở giới hạn PAN
        const pan = (px, y) => { anim = null; vel = 0; cam.px = Math.max(PAN.px[0], Math.min(PAN.px[1], px)); cam.y = Math.max(PAN.y[0], Math.min(PAN.y[1], y)); ask(); };
        const drift = (dx, dy) => { const m = 2 * Math.tan(FOV / 2) * cam.d / H; pan(cam.px - dx * m, cam.y + dy * m); };
        const zoomBy = k => { cam.d = Math.min(MAX_D, Math.max(MIN_D, cam.d * k)); if (k > 1 && cam.d > homeD() * 0.8) { const t = Math.min(1, Math.log(k) * 1.6); cam.x -= cam.x * t; cam.y += (HOME.y - cam.y) * t; cam.z -= cam.z * t; cam.px -= cam.px * t; } };
        const zoom = k => { anim = null; zl = 0; zoomBy(k); ask(); };
        const gap = () => { const a = [...pts.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
        const on = (n, f, o) => cv.addEventListener(n, f, o);
        on('pointerdown', e => { if (e.button === 1) return; try { cv.setPointerCapture(e.pointerId); } catch (x) {} pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); anim = null; vel = 0; zl = 0; hp = null;
            if (pts.size === 1) drag = { x: e.clientX, y: e.clientY, mv: 0, pan: e.button === 2 || e.shiftKey }; else { pin = gap(); if (drag) drag.mv = 99; } });
        on('pointermove', e => { const p = pts.get(e.pointerId);
            if (!p) { if (e.pointerType === 'mouse') { hp = [e.clientX, e.clientY]; ask(); } return; }
            const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
            if (pts.size === 2) { const g = gap(), k = g > 0 ? pin / g : 1; pin = g; drift(dx / 2, dy / 2); zoom(k); return; }
            if (!drag) return; drag.mv = Math.max(drag.mv, Math.hypot(e.clientX - drag.x, e.clientY - drag.y)); if (drag.mv < 7) return;
            if (drag.pan) { drift(dx, dy); return; }
            const s = Math.min(0.009, 4.2 / W); const tn = performance.now(), v = -dx * s / Math.max(4, tn - (drag.t || tn - 16)); vel = vel * 0.6 + v * 0.4; cam.yaw -= dx * s; cam.pitch = Math.max(-0.7, Math.min(0.9, cam.pitch + dy * 0.005)); drag.t = performance.now(); cv.style.cursor = 'grabbing'; ask(); });
        const up = e => { if (!pts.delete(e.pointerId)) return; const d = drag; if (pts.size) return; drag = null; cv.style.cursor = 'grab';
            if (e.type === 'pointercancel' || !d) { vel = 0; return; }
            if (d.pan) { vel = 0; return; }
            if (d.mv < 7) { vel = 0; const h = pick(e.clientX, e.clientY, e.pointerType !== 'mouse'); if (h && h.z) { hov = ''; focus(h.z, h.side); if (opt.onPick) opt.onPick(h.z, h.name); } return; }
            if (performance.now() - (d.t || 0) > 60) vel = 0; ask(); };
        on('pointerup', up); on('pointercancel', up);
        on('pointerleave', () => { hp = null; if (hov) { hov = ''; if (opt.onHover) opt.onHover(''); ask(); } });
        on('contextmenu', e => e.preventDefault());
        on('wheel', e => { e.preventDefault(); anim = null; zl = Math.max(-1.2, Math.min(1.2, zl + Math.max(-120, Math.min(120, e.deltaMode ? e.deltaY * 33 : e.deltaY)) * 0.0018)); ask(); }, { passive: false });
        on('webglcontextlost', e => e.preventDefault()); on('webglcontextrestored', () => { setup(); ask(); });
        const ro = window.ResizeObserver ? new ResizeObserver(resize) : null; if (ro) ro.observe(cv); else window.addEventListener('resize', resize);
        resize();
        return {
            focus, reset, hit, cam, draw,
            sex(f) { fem = !!f; B0 = G.get(fem); fill(); if (sel) focus(sel); else ask(); },
            homeD, look(z, far) { focus(z, 0, far); }, // nhìn vào vùng z mà không đổi màu, far = đứng xa hơn mấy lần
            mark(main, also) { mk = main ? { main, also: also || [] } : null; ask(); },
            select(z) { sel = z; ask(); },
            turn(deg) { go(Object.assign({}, cam, { yaw: cam.yaw + deg * Math.PI / 180 - (deg === 180 ? 0.001 : 0) }), 500); },
            zoom, pan, PAN, theme(dark) { T = dark ? THEME.dark : THEME.light; ask(); },
            stop() { dead = true; clearTimeout(sharp); cancelAnimationFrame(raf); if (ro) ro.disconnect(); else window.removeEventListener('resize', resize); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
        };
    }
    window.Body3D = { create };
})();
