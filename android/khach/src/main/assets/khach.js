/* Chạy trong trang khách khi mở bằng app: bỏ lời mời "Thêm ra màn hình chính", thêm nút Đổi link khi link hỏng, báo màu nền cho thanh trạng thái. */
(function () {
  if (window.__ptKhach || !window.PTKhach) return; window.__ptKhach = true;
  try { localStorage.setItem('pt_client_a2hs_off', '1'); } catch (e) {}
  var last = '';
  function look() {
    if (!document.body) return;
    var ad = document.getElementById('a2hs'); if (ad) ad.remove();
    var bad = document.querySelector('#root > .center h2');
    if (bad && !document.getElementById('ptLink')) {
      var b = document.createElement('button'); b.id = 'ptLink'; b.className = 'btn'; b.textContent = document.documentElement.lang === 'en' ? 'Paste another link' : 'Dán link khác';
      b.style.marginTop = '14px'; b.onclick = function () { PTKhach.changeLink(); }; bad.parentNode.appendChild(b);
    }
    var c = getComputedStyle(document.body).backgroundColor; if (c !== last && /^rgb\(/.test(c)) { last = c; PTKhach.bars(c); }
  }
  new MutationObserver(function () { clearTimeout(look.t); look.t = setTimeout(look, 60); }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'data-theme', 'data-pal'] });
  look();
})();
