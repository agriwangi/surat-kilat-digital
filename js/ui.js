/* Surat Kilat Digital v2.2 — komponen UI: shell, tabel responsif, grafik SVG, PWA */
(function (w) {
  'use strict';
  var SKD = w.SKD, esc = SKD.esc, ic = SKD.ic, $ = SKD.$, $$ = SKD.$$, U = SKD.util, C = SKD.cfg;
  var UI = SKD.ui = {};

  /* ---------- status & badge ---------- */
  var BADGE = { 'Draf': 'b-mute', 'Menunggu Persetujuan': 'b-warn', 'Revisi': 'b-warn', 'Disetujui': 'b-info', 'Diterbitkan': 'b-ok', 'Terkirim': 'b-ok', 'Dibatalkan': 'b-err', 'Dimusnahkan': 'b-mute', 'Baru': 'b-info', 'Didisposisikan': 'b-warn', 'Selesai': 'b-ok', 'Diproses': 'b-warn', 'Menunggu': 'b-warn', 'Dikirim': 'b-info', 'Diterima': 'b-ok', 'Gagal': 'b-err', 'Lulus_Otomatis': 'b-ok', 'Perlu_Tinjauan': 'b-warn', 'Aktif': 'b-ok', 'Nonaktif': 'b-mute', 'Lulus': 'b-ok', 'Biasa': 'b-mute', 'Terbatas': 'b-info', 'Rahasia': 'b-warn', 'Sangat Rahasia': 'b-err' };
  UI.badge = function (s) { return '<span class="badge ' + (BADGE[s] || 'b-mute') + '">' + esc(String(s || '–').replace(/_/g, ' ')) + '</span>'; };

  UI.skel = function (n, tinggi) { var h = ''; for (var i = 0; i < (n || 4); i++) h += '<div class="skel mb-3" style="height:' + (tinggi || 52) + 'px"></div>'; return '<div aria-busy="true" aria-label="Memuat">' + h + '</div>'; };
  UI.kosong = function (ikon, judul, teks, aksi) { return '<div class="text-center py-10 px-4">' + ic(ikon || 'inbox', '!text-[40px] text-outline') + '<p class="text-label-lg mt-2">' + esc(judul) + '</p>' + (teks ? '<p class="text-body-sm text-on-surface-variant mt-1">' + esc(teks) + '</p>' : '') + (aksi || '') + '</div>'; };
  UI.galat = function (pesan, id) { return '<div class="text-center py-10 px-4" role="alert">' + ic('cloud_off', '!text-[40px] text-error') + '<p class="text-label-lg mt-2">Gagal memuat</p><p class="text-body-sm text-on-surface-variant mt-1 wrapit">' + esc(pesan) + '</p><button class="btn btn-primary btn-sm mt-3" data-coba="' + esc(id || '') + '">' + ic('refresh', '!text-[18px]') + ' Coba Lagi</button></div>'; };
  UI.pasangCoba = function (el, fn) { $$('[data-coba]', el).forEach(function (b) { b.addEventListener('click', fn); }); };

  UI.pager = function (total, page, size) {
    var hal = Math.max(1, Math.ceil(total / size)); if (hal <= 1) return '<p class="text-body-sm text-on-surface-variant py-2">' + U.angka(total) + ' data</p>';
    return '<div class="flex items-center justify-between gap-2 py-3"><span class="text-body-sm text-on-surface-variant">' + U.angka(total) + ' data · hal. ' + page + '/' + hal + '</span><div class="flex gap-2">' +
      '<button class="btn btn-soft btn-sm" data-hal="' + (page - 1) + '" ' + (page <= 1 ? 'disabled' : '') + '>' + ic('chevron_left', '!text-[18px]') + ' Sebelumnya</button>' +
      '<button class="btn btn-soft btn-sm" data-hal="' + (page + 1) + '" ' + (page >= hal ? 'disabled' : '') + '>Berikutnya ' + ic('chevron_right', '!text-[18px]') + '</button></div></div>';
  };
  UI.pasangPager = function (el, fn) { $$('[data-hal]', el).forEach(function (b) { b.addEventListener('click', function () { fn(Number(b.getAttribute('data-hal'))); }); }); };

  /* tabel -> kartu < 768px. kolom: {l: label, k: kunci | f: fungsi(row)->html (sudah aman), klamp: true, cls} */
  UI.tabel = function (kolom, rows, opt) {
    opt = opt || {};
    var h = '<div class="overflow-x-auto md:overflow-visible"><table class="resp w-full text-left"><thead><tr class="bg-surface-container-low">';
    kolom.forEach(function (c) { h += '<th class="th ' + (c.cls || '') + '">' + esc(c.l) + '</th>'; });
    h += '</tr></thead><tbody class="md:divide-y md:divide-outline-variant/40">';
    rows.forEach(function (r, i) {
      h += '<tr' + (opt.rowAttr ? ' ' + opt.rowAttr(r, i) : '') + ' class="' + (opt.klik ? 'cursor-pointer hover:bg-surface-container-low' : '') + '">';
      kolom.forEach(function (c) {
        var v = c.f ? c.f(r, i) : esc(r[c.k]);
        if (c.klamp) { var teks = String(c.f ? '' : (r[c.k] || '')); v = '<div class="clamp2 wrapit" data-klamp>' + v + '</div>' + (teks.length > 70 || c.f ? '<button type="button" class="text-label-sm text-primary mt-0.5 md:hidden" data-lihat>Lihat detail</button>' : ''); }
        h += '<td class="td ' + (c.cls || '') + '" data-l="' + esc(c.l) + '">' + v + '</td>';
      });
      h += '</tr>';
    });
    return h + '</tbody></table></div>';
  };
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-lihat]'); if (!b) return;
    ev.stopPropagation(); var d = b.previousElementSibling; if (!d) return;
    var buka = d.classList.toggle('clamp2'); b.textContent = buka ? 'Lihat detail' : 'Ringkas';
  });

  /* ---------- grafik SVG (palet tervalidasi: biru + cyan) ---------- */
  var tipEl = null;
  function tip(html, x, y) {
    if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'chart-tip rounded-lg px-3 py-2 text-body-sm shadow-lg bg-inverse-surface text-inverse-on-surface'; document.body.appendChild(tipEl); }
    tipEl.innerHTML = html; tipEl.style.display = 'block';
    var wd = tipEl.offsetWidth, lx = Math.min(Math.max(8, x + 12), innerWidth - wd - 8); tipEl.style.left = lx + 'px'; tipEl.style.top = Math.max(8, y - 44) + 'px';
  }
  function sembunyiTip() { if (tipEl) tipEl.style.display = 'none'; }
  document.addEventListener('scroll', sembunyiTip, true);

  UI.legenda = function (item) { return '<ul class="flex flex-wrap gap-x-4 gap-y-1 text-label-md text-on-surface-variant mb-2">' + item.map(function (s) { return '<li class="flex items-center gap-1.5"><span class="inline-block w-3 h-3 rounded-sm" style="background:rgb(var(' + s.v + '))"></span>' + esc(s.n) + '</li>'; }).join('') + '</ul>'; };

  /* batang berkelompok: data = {label[], seri:[{n, v:'--c1', nilai[]}]} */
  UI.batang = function (host, data, opt) {
    opt = opt || {}; var L = data.label, S = data.seri, W = 640, H = 220, ml = 34, mb = 26, mt = 12, mr = 8, pw = W - ml - mr, ph = H - mt - mb;
    var maks = 0; S.forEach(function (s) { s.nilai.forEach(function (v) { if (v > maks) maks = v; }); });
    var langkah = maks <= 5 ? 1 : Math.pow(10, Math.floor(Math.log10(maks))) * (maks / Math.pow(10, Math.floor(Math.log10(maks))) > 5 ? 2 : maks / Math.pow(10, Math.floor(Math.log10(maks))) > 2 ? 1 : 0.5);
    var atas = Math.max(langkah, Math.ceil(maks / langkah) * langkah);
    var g = '', i, k, gw = pw / L.length, bw = Math.min(14, (gw - 6) / S.length - 2);
    for (var t = 0; t <= atas; t += langkah) { var y = mt + ph - (t / atas) * ph; g += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + y + '" y2="' + y + '" stroke="rgb(var(--outline-variant))" stroke-opacity=".5" stroke-width="1"/><text x="' + (ml - 6) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11" fill="rgb(var(--on-surface-variant))">' + t + '</text>'; }
    for (i = 0; i < L.length; i++) {
      var cx = ml + gw * i + gw / 2, tot = S.length * bw + (S.length - 1) * 2, x0 = cx - tot / 2;
      g += '<text x="' + cx + '" y="' + (H - 8) + '" text-anchor="middle" font-size="11" fill="rgb(var(--on-surface-variant))">' + esc(String(L[i]).slice(0, 3)) + '</text>';
      for (k = 0; k < S.length; k++) {
        var v = S[k].nilai[i] || 0, bh = (v / atas) * ph, bx = x0 + k * (bw + 2), by = mt + ph - bh;
        if (v > 0) g += '<path d="M' + bx + ' ' + (by + bh) + 'V' + (by + 3) + 'Q' + bx + ' ' + by + ' ' + (bx + 3) + ' ' + by + 'H' + (bx + bw - 3) + 'Q' + (bx + bw) + ' ' + by + ' ' + (bx + bw) + ' ' + (by + 3) + 'V' + (by + bh) + 'Z" fill="rgb(var(' + S[k].v + '))"/>';
      }
      g += '<rect x="' + (ml + gw * i) + '" y="' + mt + '" width="' + gw + '" height="' + ph + '" fill="transparent" data-i="' + i + '" class="cursor-pointer"/>';
    }
    var tabelHtml = '<div class="overflow-x-auto"><table class="w-full text-body-sm"><thead><tr><th class="th">Bulan</th>' + S.map(function (s) { return '<th class="th">' + esc(s.n) + '</th>'; }).join('') + '</tr></thead><tbody>' + L.map(function (l, ix) { return '<tr class="border-t border-outline-variant/40"><td class="td">' + esc(l) + '</td>' + S.map(function (s) { return '<td class="td">' + (s.nilai[ix] || 0) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    host.innerHTML = '<div class="pt-2">' + UI.legenda(S) + '<div data-v="grafik"><svg viewBox="0 0 ' + W + ' ' + H + '" class="w-full h-auto" role="img" aria-label="' + esc(opt.aria || 'Grafik batang') + '">' + g + '</svg></div><div data-v="tabel" class="hidden">' + tabelHtml + '</div><button type="button" class="text-label-md text-primary mt-2" data-tog>Tampilkan tabel</button></div>';
    var gr = $('[data-v=grafik]', host), tb = $('[data-v=tabel]', host), bt = $('[data-tog]', host);
    bt.addEventListener('click', function () { var t = tb.classList.toggle('hidden'); gr.classList.toggle('hidden', !t); bt.textContent = t ? 'Tampilkan tabel' : 'Tampilkan grafik'; });
    $$('rect[data-i]', host).forEach(function (r) {
      function show(ev) { var ix = Number(r.getAttribute('data-i')); tip('<strong>' + esc(L[ix]) + '</strong><br>' + S.map(function (s) { return esc(s.n) + ': ' + (s.nilai[ix] || 0); }).join('<br>'), ev.clientX, ev.clientY); }
      r.addEventListener('mousemove', show); r.addEventListener('click', show); r.addEventListener('mouseleave', sembunyiTip);
    });
  };

  /* donat: item=[{n, v:'--k1', nilai}] */
  UI.donat = function (host, item, opt) {
    opt = opt || {}; var tot = item.reduce(function (a, b) { return a + (b.nilai || 0); }, 0), R = 62, r = 40, cx = 80, cy = 80, a0 = -Math.PI / 2, svg = '';
    if (!tot) { host.innerHTML = UI.kosong('donut_large', 'Belum ada data'); return; }
    item.forEach(function (s, i) {
      if (!s.nilai) return; var fr = s.nilai / tot, a1 = a0 + fr * Math.PI * 2 - (fr < 1 ? 0.03 : 0), big = a1 - a0 > Math.PI ? 1 : 0;
      var p = function (rad, a) { return (cx + rad * Math.cos(a)) + ' ' + (cy + rad * Math.sin(a)); };
      svg += fr >= 0.999 ? '<circle cx="' + cx + '" cy="' + cy + '" r="' + ((R + r) / 2) + '" fill="none" stroke="rgb(var(' + s.v + '))" stroke-width="' + (R - r) + '"/>'
        : '<path data-i="' + i + '" d="M' + p(R, a0) + 'A' + R + ' ' + R + ' 0 ' + big + ' 1 ' + p(R, a1) + 'L' + p(r, a1) + 'A' + r + ' ' + r + ' 0 ' + big + ' 0 ' + p(r, a0) + 'Z" fill="rgb(var(' + s.v + '))" class="cursor-pointer"/>';
      a0 += fr * Math.PI * 2;
    });
    svg += '<text x="80" y="78" text-anchor="middle" font-size="20" font-weight="700" fill="rgb(var(--on-surface))">' + U.angka(tot) + '</text><text x="80" y="94" text-anchor="middle" font-size="10" fill="rgb(var(--on-surface-variant))">' + esc(opt.pusat || 'total') + '</text>';
    host.innerHTML = '<div class="flex flex-col sm:flex-row items-center gap-4"><svg viewBox="0 0 160 160" class="w-40 h-40 shrink-0" role="img" aria-label="' + esc(opt.aria || 'Grafik donat') + '">' + svg + '</svg><ul class="w-full text-body-sm space-y-1.5">' + item.map(function (s) { return '<li class="flex items-center justify-between gap-3"><span class="flex items-center gap-2"><span class="inline-block w-3 h-3 rounded-sm" style="background:rgb(var(' + s.v + '))"></span>' + esc(s.n) + '</span><span class="font-semibold tabular-nums">' + U.angka(s.nilai) + ' <span class="text-on-surface-variant font-normal">(' + Math.round((s.nilai / tot) * 100) + '%)</span></span></li>'; }).join('') + '</ul></div>';
    $$('path[data-i]', host).forEach(function (pth) { var s = item[Number(pth.getAttribute('data-i'))]; function show(ev) { tip('<strong>' + esc(s.n) + '</strong><br>' + U.angka(s.nilai) + ' (' + Math.round((s.nilai / tot) * 100) + '%)', ev.clientX, ev.clientY); } pth.addEventListener('mousemove', show); pth.addEventListener('click', show); pth.addEventListener('mouseleave', sembunyiTip); });
  };

  /* ---------- shell ---------- */
  var NAV = [
    { id: 'dashboard', l: 'Dashboard', i: 'dashboard', p: '/dashboard', z: 'dashboard.read' },
    { id: 'surat-baru', l: 'Buat Surat', i: 'edit_square', p: '/surat/baru', z: 'surat.buat' },
    { id: 'surat', l: 'Surat Keluar', i: 'outgoing_mail', p: '/surat', z: 'surat.read' },
    { id: 'persetujuan', l: 'Persetujuan', i: 'verified', p: '/persetujuan', z: 'surat.setujui', lencana: true },
    { id: 'masuk', l: 'Surat Masuk', i: 'move_to_inbox', p: '/surat-masuk', z: 'masuk.read' },
    { id: 'disposisi', l: 'Disposisi', i: 'forward_to_inbox', p: '/disposisi', z: 'disposisi.read' },
    { id: 'distribusi', l: 'Distribusi & Ekspedisi', i: 'local_shipping', p: '/distribusi', z: 'distribusi.read' },
    { id: 'arsip', l: 'Buku Agenda & Arsip', i: 'inventory_2', p: '/arsip', z: 'arsip.read' },
    { id: 'retensi', l: 'Retensi', i: 'event_repeat', p: '/retensi', z: 'retensi.read' },
    { id: 'template', l: 'Cloner & Template', i: 'content_copy', p: '/template', z: 'template.read' },
    { id: 'master', l: 'Master Data', i: 'database', p: '/master', z: 'master.write' },
    { id: 'audit', l: 'Audit Log', i: 'policy', p: '/audit', z: 'audit.read' },
    { id: 'pengaturan', l: 'Pengaturan', i: 'settings', p: '/pengaturan', z: 'settings.read' }
  ];
  var BOTTOM = ['dashboard', 'surat', 'persetujuan', 'arsip'];
  UI.NAV = NAV;

  function navLink(n, kelas, lencana) {
    var b = n.lencana && lencana > 0 ? '<span class="ml-auto bg-error text-on-error rounded-full text-label-sm px-1.5 min-w-[20px] text-center" data-lencana>' + lencana + '</span>' : (n.lencana ? '<span class="ml-auto hidden bg-error text-on-error rounded-full text-label-sm px-1.5 min-w-[20px] text-center" data-lencana></span>' : '');
    return '<a href="#' + n.p + '" data-nav="' + n.id + '" class="' + kelas + '">' + ic(n.i) + '<span>' + esc(n.l) + '</span>' + b + '</a>';
  }

  UI.pasangShell = function () {
    if ($('#shell')) return;
    var u = SKD.state.user, bt = SKD.state.boot, lenc = bt && bt.lencana ? bt.lencana.persetujuan : 0;
    var item = NAV.filter(function (n) { return SKD.can(n.z); });
    var side = item.map(function (n) { return navLink(n, 'nav-a', lenc); }).join('');
    var bawah = item.filter(function (n) { return BOTTOM.indexOf(n.id) >= 0; }).map(function (n) { return '<a href="#' + n.p + '" data-nav="' + n.id + '" class="flex-1 flex flex-col items-center justify-center gap-0.5 py-2 text-label-sm text-on-surface-variant relative">' + ic(n.i) + '<span>' + esc(n.l.replace('Buku Agenda & Arsip', 'Arsip').replace('Surat Keluar', 'Surat')) + '</span>' + (n.lencana ? '<span class="absolute top-1 left-1/2 ml-2 hidden bg-error text-on-error rounded-full text-label-sm px-1 min-w-[16px] text-center" data-lencana></span>' : '') + '</a>'; }).join('');
    var root = $('#root');
    root.innerHTML =
      '<div id="shell" class="min-h-screen">' +
      '<aside class="hidden lg:flex fixed inset-y-0 left-0 w-[264px] flex-col px-4 py-5 z-40" style="background:rgb(var(--sidebar))" aria-label="Menu utama">' +
        '<a href="#/dashboard" class="flex items-center gap-2 px-2 mb-4 text-white">' + ic('bolt', '!text-[28px]') + '<span class="text-headline-sm">' + esc(C.NAMA_APP) + '</span></a>' +
        (SKD.can('surat.buat') ? '<a href="#/surat/baru" class="btn bg-white text-primary !h-11 mb-3 shadow">' + ic('add') + ' Buat Surat Baru</a>' : '') +
        '<nav class="flex-1 overflow-y-auto space-y-1 pr-1">' + side + '</nav>' +
        '<div class="mt-3 rounded-xl p-3 text-label-sm" style="background:rgb(255 255 255/.1);color:rgb(var(--sidebar-dim))"><div class="text-white text-label-md mb-1">Ringkasan Sistem</div><div data-ring>Memuat…</div></div>' +
        '<div class="mt-3 text-label-sm text-center" style="color:rgb(var(--sidebar-dim))">' + SKD.kredit() + '<br>' + esc(C.VERSI) + '</div>' +
      '</aside>' +
      '<div class="lg:ml-[264px] min-h-screen flex flex-col bg-surface lg:rounded-l-3xl">' +
        '<header class="sticky top-0 z-30 h-14 lg:h-16 flex items-center gap-2 px-3 lg:px-6 bg-surface/95 backdrop-blur border-b border-outline-variant/40 noprint">' +
          '<button class="btn btn-ghost !px-2 lg:hidden" data-menu aria-label="Buka menu">' + ic('menu') + '</button>' +
          '<span class="lg:hidden text-label-lg text-primary truncate">' + esc(C.NAMA_APP) + '</span>' +
          '<form class="hidden sm:flex flex-1 max-w-md ml-2 relative" data-cari role="search"><span class="absolute left-3 top-1/2 -translate-y-1/2 text-outline">' + ic('search', '!text-[20px]') + '</span><input class="field !pl-10 !h-10" type="search" placeholder="Cari nomor / perihal di arsip…" aria-label="Cari arsip" maxlength="100"></form>' +
          '<div class="ml-auto flex items-center gap-1">' +
            '<button class="btn btn-ghost !px-2" data-tema aria-label="Ganti tema">' + ic('contrast') + '</button>' +
            (SKD.can('notif.read') ? '<a class="btn btn-ghost !px-2 relative" href="#/notifikasi" aria-label="Notifikasi">' + ic('notifications') + '</a>' : '') +
            '<button class="flex items-center gap-2 pl-2 pr-1 py-1 rounded-full hover:bg-surface-container-high" data-user aria-label="Menu pengguna"><span class="hidden sm:block text-right leading-tight"><span class="block text-label-md truncate max-w-[150px]">' + esc(u.nama) + '</span><span class="block text-label-sm text-on-surface-variant">' + esc(u.peran) + '</span></span><span class="w-8 h-8 rounded-full bg-primary-container text-on-primary-container grid place-items-center text-label-lg">' + esc((u.nama || '?').charAt(0).toUpperCase()) + '</span></button>' +
          '</div>' +
        '</header>' +
        '<div id="banner"></div>' +
        '<main id="halaman" class="flex-1 w-full max-w-[1400px] mx-auto px-margin lg:px-margin-desktop py-4 pad-nav" tabindex="-1"></main>' +
        '<footer class="px-margin lg:px-margin-desktop pb-24 lg:pb-5 text-center text-label-sm text-on-surface-variant">' + SKD.kredit() + ' · ' + esc(C.NAMA_APP) + ' ' + esc(C.VERSI) + '</footer>' +
      '</div>' +
      '<nav class="lg:hidden fixed bottom-0 inset-x-0 z-40 flex bg-surface-container-lowest border-t border-outline-variant/50 noprint" style="padding-bottom:env(safe-area-inset-bottom)" aria-label="Navigasi bawah">' + bawah + '<button class="flex-1 flex flex-col items-center justify-center gap-0.5 py-2 text-label-sm text-on-surface-variant" data-menu>' + ic('apps') + '<span>Menu</span></button></nav>' +
      '</div>';
    $$('[data-menu]', root).forEach(function (b) { b.addEventListener('click', UI.menuMobil); });
    $('[data-tema]', root).addEventListener('click', function () { SKD.tema.ganti(); });
    $('[data-user]', root).addEventListener('click', UI.menuUser);
    $('[data-cari]', root).addEventListener('submit', function (ev) { ev.preventDefault(); var q = $('input', ev.target).value.trim(); SKD.pergi('/arsip' + U.o2q({ q: q })); });
    UI.tandaiNav(); UI.lencana(lenc); UI.ringkasan();
  };
  UI.tandaiNav = function () {
    var p = SKD.sekarang.path || '', aktif = '';
    NAV.forEach(function (n) { if (p === n.p || (n.p !== '/surat' && p.indexOf(n.p + '/') === 0) || (n.id === 'surat' && p === '/surat') || (n.id === 'surat' && /^\/surat\/(?!baru)/.test(p))) aktif = n.id; });
    if (p === '/surat/baru') aktif = 'surat-baru';
    $$('[data-nav]').forEach(function (a) {
      var on = a.getAttribute('data-nav') === aktif; a.classList.toggle('on', on);
      if (a.classList.contains('nav-a')) { } else { a.classList.toggle('text-primary', on); a.classList.toggle('text-on-surface-variant', !on); a.classList.toggle('font-bold', on); }
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  };
  UI.lencana = function (n) { $$('[data-lencana]').forEach(function (b) { b.textContent = n; b.classList.toggle('hidden', !(n > 0)); }); };
  UI.ringkasan = function () {
    var el = $('[data-ring]'); if (!el || !SKD.can('dashboard.read')) { if (el) el.textContent = esc(SKD.state.user.peran); return; }
    var th = new Date().getFullYear();
    SKD.swr('dashboard', { tahun: th }, function (d) { var k = d.kpi || {}; el.innerHTML = 'Terbit tahun ini: <b class="text-white">' + U.angka(k.terbit) + '</b><br>Menunggu persetujuan: <b class="text-white">' + U.angka(k.menunggu) + '</b>'; }, { onError: function () { el.textContent = 'Tidak tersedia'; } });
  };
  UI.menuMobil = function () {
    var item = NAV.filter(function (n) { return SKD.can(n.z); }), lenc = SKD.state.boot && SKD.state.boot.lencana ? SKD.state.boot.lencana.persetujuan : 0;
    var m = SKD.modal({ judul: 'Menu', tanpaFokus: true, isi: '<nav class="grid grid-cols-2 gap-2">' + item.map(function (n) { return '<a href="#' + n.p + '" data-tutup class="flex items-center gap-2 px-3 py-3 rounded-xl bg-surface-container-low text-label-lg">' + ic(n.i, 'text-primary') + '<span>' + esc(n.l) + '</span></a>'; }).join('') + '</nav>' });
  };
  UI.menuUser = function () {
    var u = SKD.state.user, b = SKD.state.boot || {};
    var m = SKD.modal({ judul: u.nama, tanpaFokus: true, isi:
      '<p class="text-body-sm text-on-surface-variant mb-3">' + esc(u.email) + ' · ' + esc(u.peran) + '</p><div class="space-y-2">' +
      '<button class="btn btn-soft w-full !justify-start" data-aksi="sandi">' + ic('key') + ' Ubah kata sandi</button>' +
      (SKD.can('surat.setujui') && b.punyaPejabat ? '<button class="btn btn-soft w-full !justify-start" data-aksi="pin">' + ic('pin') + ' ' + (b.pinAktif ? 'Ubah PIN persetujuan' : 'Buat PIN persetujuan') + '</button>' : '') +
      '<button class="btn btn-soft w-full !justify-start" data-aksi="tema">' + ic('contrast') + ' Ganti tema terang / gelap</button>' +
      '<button class="btn btn-danger w-full !justify-start" data-aksi="keluar">' + ic('logout') + ' Keluar</button></div>' });
    m.isi.addEventListener('click', function (ev) {
      var a = ev.target.closest('[data-aksi]'); if (!a) return; var k = a.getAttribute('data-aksi');
      if (k === 'keluar') { SKD.tutupModal(); SKD.keluar(); } else if (k === 'tema') SKD.tema.ganti(); else if (k === 'sandi') UI.ubahSandi(); else if (k === 'pin') UI.ubahPin();
    });
  };
  UI.ubahSandi = function () {
    var m = SKD.modal({ judul: 'Ubah kata sandi', isi: '<form class="space-y-3"><div><label class="lbl" for="s1">Kata sandi lama</label><input id="s1" type="password" class="field" autocomplete="current-password" required></div><div><label class="lbl" for="s2">Kata sandi baru (min. 8 karakter)</label><input id="s2" type="password" class="field" autocomplete="new-password" minlength="8" required></div><div class="flex justify-end gap-2 pt-2"><button type="button" class="btn btn-soft" data-tutup>Batal</button><button class="btn btn-primary">Simpan</button></div></form>' });
    $('form', m.isi).addEventListener('submit', function (ev) {
      ev.preventDefault(); var btn = $('.btn-primary', m.isi); btn.disabled = true;
      SKD.api('ubahSandi', { lama: $('#s1', m.isi).value, baru: $('#s2', m.isi).value }).then(function (d) { var s = SKD.sesi.baca() || {}; s.token = d.token; SKD.sesi.simpan(s); SKD.tutupModal(); SKD.toast('Kata sandi diperbarui.', 'ok'); }).catch(function (e) { btn.disabled = false; SKD.galat(e); });
    });
  };
  UI.ubahPin = function () {
    var ada = SKD.state.boot && SKD.state.boot.pinAktif;
    var m = SKD.modal({ judul: ada ? 'Ubah PIN persetujuan' : 'Buat PIN persetujuan', isi: '<form class="space-y-3">' + (ada ? '<div><label class="lbl" for="p1">PIN lama (6 angka)</label><input id="p1" class="field tracking-[.4em]" type="password" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" autocomplete="off" required></div>' : '') + '<div><label class="lbl" for="p2">PIN baru (6 angka)</label><input id="p2" class="field tracking-[.4em]" type="password" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" autocomplete="off" required></div><p class="text-body-sm text-on-surface-variant">PIN dipakai untuk menyetujui surat. 5 kali salah mengunci PIN selama 15 menit.</p><div class="flex justify-end gap-2"><button type="button" class="btn btn-soft" data-tutup>Batal</button><button class="btn btn-primary">Simpan</button></div></form>' });
    $('form', m.isi).addEventListener('submit', function (ev) {
      ev.preventDefault(); var btn = $('.btn-primary', m.isi); btn.disabled = true;
      SKD.api('ubahPin', { pinLama: ada ? $('#p1', m.isi).value : '', pinBaru: $('#p2', m.isi).value }).then(function () { SKD.state.boot.pinAktif = true; SKD.tutupModal(); SKD.toast('PIN disimpan.', 'ok'); }).catch(function (e) { btn.disabled = false; SKD.galat(e); });
    });
  };

  /* Pastikan sesi dimuat & shell terpasang, lalu panggil fn(el). */
  SKD.app = function (ctx, judul, fn) {
    var s = SKD.sesi.baca();
    if (!s || !s.token) { SKD.pergi('/masuk'); return; }
    if (!SKD.state.user) SKD.state.user = s.user;
    UI.pasangShell(); UI.tandaiNav();
    document.title = judul + ' — ' + C.NAMA_APP;
    var el = $('#halaman'); el.innerHTML = '<div class="max-w-[1400px]">' + UI.skel(3, 64) + '</div>';
    var siap = SKD.state.boot ? Promise.resolve() : UI.muatBoot();
    siap.then(function () { if (!ctx.masihAktif()) return; fn(el, ctx); try { el.focus({ preventScroll: true }); } catch (e) {} });
  };
  UI.muatBoot = function () {
    return new Promise(function (ok) {
      var selesai = false;
      SKD.swr('bootstrap', {}, function (d) {
        SKD.state.boot = d; if (d.user) { SKD.state.user = d.user; var s = SKD.sesi.baca(); if (s) { s.user = d.user; SKD.sesi.simpan(s); } }
        UI.lencana(d.lencana ? d.lencana.persetujuan : 0);
        if (!selesai) { selesai = true; ok(); }
      }, { onError: function (e) { if (!selesai) { selesai = true; SKD.state.boot = { konfig: {}, master: { unit: [], jenis: [], klasifikasi: [], kop: [], pejabat: [] }, lencana: { persetujuan: 0 } }; ok(); SKD.galat(e); } } });
    });
  };
  SKD.refreshBoot = function () { return SKD.api('bootstrap', {}).then(function (d) { SKD.state.boot = d; UI.lencana(d.lencana ? d.lencana.persetujuan : 0); return d; }); };

  /* ---------- PWA: pasang aplikasi, iOS, in-app browser ---------- */
  var tundaPasang = null;
  w.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); tundaPasang = e; UI.banner(); });
  function mandiri() { return (w.matchMedia && w.matchMedia('(display-mode: standalone)').matches) || w.navigator.standalone === true; }
  UI.banner = function () {
    var el = $('#banner'); if (!el || mandiri()) return;
    var ua = navigator.userAgent || '', ios = /iPad|iPhone|iPod/.test(ua) && !w.MSStream, inApp = /FBAN|FBAV|Instagram|Line\/|MicroMessenger|TikTok|; wv\)/i.test(ua), html = '';
    if (inApp) html = '<div class="mx-3 mt-2 rounded-xl bg-warn-container text-warn px-4 py-2.5 text-body-sm flex items-center gap-2">' + ic('open_in_browser') + '<span>Anda membuka dari aplikasi lain. Untuk fitur lengkap, buka tautan ini di Chrome atau Safari.</span></div>';
    else if (!LSget('skd_pasang_tutup') && (tundaPasang || ios)) html = '<div class="mx-3 mt-2 rounded-xl bg-primary-fixed text-primary px-4 py-2.5 text-body-sm flex items-center gap-3">' + ic('download') + '<span class="flex-1">Pasang Surat Kilat Digital di layar utama agar terbuka cepat.</span><button class="btn btn-primary btn-sm" data-pasang>Pasang</button><button class="btn btn-ghost btn-sm !px-2" data-tutup-banner aria-label="Tutup">' + ic('close', '!text-[18px]') + '</button></div>';
    el.innerHTML = html;
    var p = $('[data-pasang]', el), t = $('[data-tutup-banner]', el);
    if (p) p.addEventListener('click', function () {
      if (tundaPasang) { tundaPasang.prompt(); tundaPasang.userChoice.then(function () { tundaPasang = null; el.innerHTML = ''; }); }
      else SKD.modal({ judul: 'Pasang di iPhone / iPad', isi: '<ol class="list-decimal pl-5 space-y-2 text-body-md"><li>Buka halaman ini di <b>Safari</b>.</li><li>Ketuk tombol <b>Bagikan</b> (ikon kotak dengan panah ke atas).</li><li>Pilih <b>Tambahkan ke Layar Utama</b>.</li><li>Ketuk <b>Tambah</b>. Ikon aplikasi muncul di layar utama.</li></ol>' });
    });
    if (t) t.addEventListener('click', function () { SKD.LS.set('skd_pasang_tutup', 1); el.innerHTML = ''; });
  };
  function LSget(k) { return SKD.LS.get(k); }
})(window);
