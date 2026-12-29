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
})();
