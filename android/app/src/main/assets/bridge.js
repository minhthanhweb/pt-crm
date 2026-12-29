/* WebView không tự tải file blob và không có navigator.share: nối 2 việc đó sang Android. */
(function () {
  if (window.__ptBridge || !window.PTNative) return; window.__ptBridge = true;
  var blobs = {}, mk = URL.createObjectURL.bind(URL), rv = URL.revokeObjectURL.bind(URL);
  URL.createObjectURL = function (b) { var u = mk(b); if (b instanceof Blob) blobs[u] = b; return u; };
  URL.revokeObjectURL = function (u) { delete blobs[u]; rv(u); };
  function send(b, name, share) {
    return new Promise(function (ok, bad) {
      var r = new FileReader();
      r.onerror = bad;
      r.onload = function () { var s = String(r.result); PTNative.file(name || 'file', b.type || '', s.slice(s.indexOf(',') + 1), !!share); ok(); };
      r.readAsDataURL(b);
    });
  }
  function grab(a) {
    if (!a || !a.href || !a.hasAttribute('download')) return false;
    var b = blobs[a.href], name = a.getAttribute('download');
    if (b) { send(b, name, false); return true; }
    if (/^data:/.test(a.href)) { fetch(a.href).then(function (r) { return r.blob(); }).then(function (x) { send(x, name, false); }); return true; }
    return false;
  }
  var P = HTMLAnchorElement.prototype, click = P.click, disp = P.dispatchEvent;
  P.click = function () { if (!this.isConnected && grab(this)) return; return click.call(this); };
  P.dispatchEvent = function (e) { if (e && e.type === 'click' && !this.isConnected && grab(this)) return true; return disp.call(this, e); };
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[download]') : null;
    if (a && grab(a)) e.preventDefault();
  }, true);
  if (!navigator.share) {
    navigator.canShare = function (d) { return !!d && (!d.files || d.files.length === 1); };
    navigator.share = function (d) {
      d = d || {};
      if (d.files && d.files.length) return send(d.files[0], d.files[0].name, true);
      PTNative.share([d.text, d.url].filter(Boolean).join('\n')); return Promise.resolve();
    };
  }

  /* Web báo hết giờ bằng một chuỗi rung dài (trên 1,5 giây): đổi thành rung 1 phút của Android, chạm màn hình là tắt */
  var vib = navigator.vibrate && navigator.vibrate.bind(navigator);
  if (vib && PTNative.buzz) navigator.vibrate = function (p) {
    if (Array.isArray(p) && p.reduce(function (a, b) { return a + b; }, 0) > 1500) { PTNative.buzz(typeof appLang === 'function' ? appLang() === 'en' : document.documentElement.lang === 'en'); return true; }
    return vib(p);
  };

  /* Chữ giờ / pin sáng hay tối: nhìn nền đang nằm ở mép trên màn hình (app, màn đăng nhập, đồng hồ, xem ảnh...) */
  var last = null, wait = 0;
  function lum(c) { var m = /rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[, /]+([\d.]+))?/.exec(c); return !m || (m[4] !== undefined && +m[4] < .5) ? -1 : (.299 * m[1] + .587 * m[2] + .114 * m[3]) / 255; }
  function topDark() {
    var L = document.elementsFromPoint(innerWidth / 2, 3).concat(document.body, document.documentElement);
    for (var i = 0; i < L.length; i++) {
      var s = getComputedStyle(L[i]), v = lum(s.backgroundColor);
      if (v >= 0) return v < .5;
      if (/gradient/.test(s.backgroundImage)) { var g = lum(s.backgroundImage); if (g >= 0) return g < .5; }
    }
    return false;
  }
  /* Dải sau giờ / pin cùng màu nền trang, không thành một vạch riêng; vẫn mờ để chữ cuộn qua không chồng lên giờ */
  var css = document.createElement('style'), bg = '';
  css.textContent = 'body::before{background:color-mix(in srgb,var(--ptbg) 86%,transparent)!important}';
  function band() {
    var c = getComputedStyle(document.body).backgroundColor; if (lum(c) < 0) c = getComputedStyle(document.documentElement).backgroundColor;
    if (lum(c) < 0 || c === bg) return;
    bg = c; document.body.style.setProperty('--ptbg', c); if (!css.parentNode) document.head.appendChild(css);
  }
  window.__ptBars = function (force) {
    clearTimeout(wait);
    wait = setTimeout(function () { band(); var d = topDark(); if (force || d !== last) { last = d; PTNative.bars(d); } }, 150);
  };
  function watch() {
    new MutationObserver(function () { __ptBars(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-pal'] });
    new MutationObserver(function () { __ptBars(); }).observe(document.body, { childList: true });
    setInterval(function () { if (!document.hidden) __ptBars(); }, 2000);
    __ptBars(true);
  }
  if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch);
})();
