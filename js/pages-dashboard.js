/* Surat Kilat Digital v2.2 — Dashboard & Notifikasi */
(function (w) {
  'use strict';
  var SKD = w.SKD, esc = SKD.esc, ic = SKD.ic, $ = SKD.$, $$ = SKD.$$, U = SKD.util, UI = SKD.ui;

  var KPI = [
    ['terbit', 'Surat terbit', 'mark_email_read', '/surat?status=Diterbitkan'], ['menunggu', 'Menunggu persetujuan', 'hourglass_top', '/surat?status=Menunggu Persetujuan'],
    ['revisi', 'Perlu revisi', 'edit_note', '/surat?status=Revisi'], ['drafSaya', 'Draf saya', 'draft', '/surat?status=Draf'],
    ['masuk', 'Surat masuk', 'move_to_inbox', '/surat-masuk'], ['disposisiAktif', 'Disposisi aktif', 'forward_to_inbox', '/disposisi'],
    ['disposisiTelat', 'Disposisi terlambat', 'alarm', '/disposisi'], ['antrianSaya', 'Antrean saya', 'verified', '/persetujuan']
  ];
  function idxBulan(v, bawaan) { var n = parseInt(v, 10); return isFinite(n) && n >= 0 && n <= 11 ? n : bawaan; }

  SKD.rute('/dashboard', function (ctx) {
    SKD.app(ctx, 'Dashboard', function (el) {
      var th = new Date().getFullYear(), q = ctx.q, tahun = parseInt(q.tahun, 10) || th, b1 = idxBulan(q.b1, 0), b2 = idxBulan(q.b2, 11), data = null;
      if (b1 > b2) { var t = b1; b1 = b2; b2 = t; }
      var yrs = ''; for (var y = th; y >= th - 5; y--) yrs += '<option value="' + y + '"' + (y === tahun ? ' selected' : '') + '>' + y + '</option>';
      var bl = function (sel) { return U.BLN.map(function (m, i) { return '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>' + m + '</option>'; }).join(''); };
      el.innerHTML = '<div class="flex flex-wrap items-end gap-3 mb-4"><div class="mr-auto"><h1 class="text-headline-lg">Dashboard</h1><p class="text-body-sm text-on-surface-variant">Ringkasan persuratan ' + esc(SKD.state.user.nama) + '</p></div>' +
        '<div class="flex flex-wrap items-end gap-2" data-filter><div><label class="lbl" for="f-th">Tahun</label><select id="f-th" class="field !h-10 !w-24">' + yrs + '</select></div><div><label class="lbl" for="f-b1">Dari bulan</label><select id="f-b1" class="field !h-10 !w-32">' + bl(b1) + '</select></div><div><label class="lbl" for="f-b2">Sampai</label><select id="f-b2" class="field !h-10 !w-32">' + bl(b2) + '</select></div>' +
        '<button class="btn btn-soft btn-sm !h-10" data-x="xlsx">' + ic('table_view', '!text-[18px]') + ' Excel</button><button class="btn btn-soft btn-sm !h-10" data-x="pdf">' + ic('picture_as_pdf', '!text-[18px]') + ' PDF</button></div></div>' +
        '<div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4" data-kpi aria-busy="true" aria-label="Memuat">' + '<div class="skel" style="height:92px"></div><div class="skel" style="height:92px"></div><div class="skel" style="height:92px"></div><div class="skel" style="height:92px"></div>' + '</div>' +
        '<div class="grid lg:grid-cols-3 gap-4 mb-4"><section class="card lg:col-span-2 pt-4"><h2 class="text-headline-sm mb-1 pt-1">Tren pembuatan surat</h2><div data-tren>' + UI.skel(1, 240) + '</div></section><section class="card pt-4"><h2 class="text-headline-sm mb-2 pt-1">Klasifikasi surat</h2><div data-klas>' + UI.skel(1, 180) + '</div></section></div>' +
        '<div class="grid lg:grid-cols-3 gap-4"><section class="card lg:col-span-2 pt-4"><div class="flex items-center justify-between pt-1 mb-2"><h2 class="text-headline-sm">Surat terbaru</h2>' + (SKD.can('surat.read') ? '<a class="text-label-md text-primary" href="#/surat">Lihat semua</a>' : '') + '</div><div data-terbaru>' + UI.skel(3, 48) + '</div></section><section class="card pt-4"><h2 class="text-headline-sm mb-2 pt-1">Status surat</h2><div data-status>' + UI.skel(1, 140) + '</div></section></div>';

      function gambar(d) {
        data = d; var k = d.kpi || {};
        $('[data-kpi]', el).innerHTML = KPI.filter(function (x) { return k[x[0]] !== undefined; }).map(function (x) { return '<a href="#' + x[3] + '" class="card !p-3 lg:!p-4 flex items-center gap-3 hover:shadow-md transition"><span class="w-10 h-10 rounded-xl bg-primary-fixed text-primary grid place-items-center shrink-0">' + ic(x[2]) + '</span><span class="min-w-0"><span class="block text-headline-md leading-7">' + U.angka(k[x[0]]) + '</span><span class="block text-label-md text-on-surface-variant truncate">' + esc(x[1]) + '</span></span></a>'; }).join('');
        var bu = d.bulanan || { keluar: [], masuk: [] }, lab = (d.label && d.label.length === 12 ? d.label : U.BLN);
        UI.batang($('[data-tren]', el), { label: lab.slice(b1, b2 + 1), seri: [{ n: 'Surat keluar', v: '--c1', nilai: (bu.keluar || []).slice(b1, b2 + 1) }, { n: 'Surat masuk', v: '--c2', nilai: (bu.masuk || []).slice(b1, b2 + 1) }] }, { aria: 'Tren surat keluar dan masuk per bulan' });
        var kl = d.klasifikasi || [], wr = ['--k1', '--k2', '--k3', '--k4'];
        UI.donat($('[data-klas]', el), kl.map(function (x, i) { return { n: x.nama, v: wr[i % 4], nilai: x.nilai }; }), { pusat: 'surat', aria: 'Komposisi klasifikasi surat' });
        var st = d.status || [], wr2 = ['--k1', '--k2', '--k3', '--k4', '--c2'];
        UI.donat($('[data-status]', el), st.filter(function (x) { return x.nilai > 0; }).slice(0, 5).map(function (x, i) { return { n: x.nama, v: wr2[i % 5], nilai: x.nilai }; }), { pusat: 'surat', aria: 'Komposisi status surat' });
      }
      function muat() {
        SKD.swr('dashboard', { tahun: tahun }, function (d) { if (ctx.masihAktif()) gambar(d); }, { onError: function (e, ada) { if (!ada && ctx.masihAktif()) { $('[data-kpi]', el).innerHTML = '<div class="col-span-full card">' + UI.galat(e.message, 'dash') + '</div>'; UI.pasangCoba(el, muat); } } });
      }
      muat();
      if (SKD.can('surat.read')) SKD.swr('suratList', { page: 1, size: 6 }, function (d) {
        var h = $('[data-terbaru]', el); if (!h || !ctx.masihAktif()) return;
        h.innerHTML = d.items.length ? UI.tabel([{ l: 'Nomor', f: function (r) { return '<a class="text-primary font-semibold wrapit" href="#/surat/' + esc(r.id) + '">' + esc(r.nomor || '(belum bernomor)') + '</a>'; } }, { l: 'Perihal', k: 'perihal', klamp: true }, { l: 'Tanggal', f: function (r) { return U.tgl(r.tanggal, true); } }, { l: 'Status', f: function (r) { return UI.badge(r.status); } }], d.items) : UI.kosong('mail', 'Belum ada surat', 'Surat yang Anda buat akan muncul di sini.', SKD.can('surat.buat') ? '<a class="btn btn-primary btn-sm mt-3" href="#/surat/baru">Buat surat</a>' : '');
      }, { onError: function () { var h = $('[data-terbaru]', el); if (h) h.innerHTML = UI.galat('Daftar surat tidak dapat dimuat.', 'tb'); } });
      else $('[data-terbaru]', el).innerHTML = UI.kosong('lock', 'Tidak ada akses ke daftar surat');

      function ubahFilter() { var u = { tahun: $('#f-th', el).value, b1: $('#f-b1', el).value, b2: $('#f-b2', el).value }; SKD.pergi('/dashboard' + U.o2q(u)); }
      $$('select', $('[data-filter]', el)).forEach(function (s) { s.addEventListener('change', ubahFilter); });
      $$('[data-x]', el).forEach(function (b) {
        b.addEventListener('click', function () {
          if (!data) { SKD.toast('Data belum siap.', 'err'); return; }
          var bu = data.bulanan || { keluar: [], masuk: [] }, lab = (data.label && data.label.length === 12 ? data.label : U.BLN), rows = [];
          for (var i = b1; i <= b2; i++) rows.push([lab[i], bu.keluar[i] || 0, bu.masuk[i] || 0]);
          var ket = 'Tahun ' + tahun + ', ' + lab[b1] + ' s.d. ' + lab[b2], nm = 'dashboard-surat-' + tahun + '-' + (b1 + 1) + 'sd' + (b2 + 1) + '_' + SKD.cfg.VERSI;
          if (b.getAttribute('data-x') === 'xlsx') { SKD.ekspor.xlsx(nm + '.xlsx', ['Bulan', 'Surat keluar', 'Surat masuk'], rows, { sheet: 'Tren', judul: 'Tren Surat — ' + ket }); SKD.toast('Excel diunduh.', 'ok'); }
          else SKD.ekspor.pdf(nm + '.pdf', 'Tren Surat', ket, ['Bulan', 'Surat keluar', 'Surat masuk'], rows, { lebar: [3, 2, 2] }).then(function () { SKD.toast('PDF diunduh.', 'ok'); }).catch(SKD.galat);
        });
      });
    });
  }, { login: true, izin: 'dashboard.read' });

  /* ---------- NOTIFIKASI ---------- */
  SKD.rute('/notifikasi', function (ctx) {
    SKD.app(ctx, 'Notifikasi', function (el) {
      el.innerHTML = '<h1 class="text-headline-lg mb-1">Notifikasi</h1><p class="text-body-sm text-on-surface-variant mb-4">Pemberitahuan terbaru untuk akun Anda.</p><div class="card" data-isi>' + UI.skel(4, 56) + '</div>';
      function muat() {
        SKD.swr('notifList', { size: 50 }, function (d) {
          var h = $('[data-isi]', el); if (!h || !ctx.masihAktif()) return;
          h.innerHTML = d.items.length ? '<ul class="divide-y divide-outline-variant/40">' + d.items.map(function (n) {
            var p = n.prioritas === 'Tinggi' || n.prioritas === 'Segera' ? 'b-err' : 'b-mute';
            return '<li class="py-3 flex gap-3"><span class="w-9 h-9 rounded-full bg-primary-fixed text-primary grid place-items-center shrink-0">' + ic('notifications') + '</span><div class="min-w-0 flex-1"><div class="flex flex-wrap items-center gap-2"><span class="text-label-lg wrapit">' + esc(n.subjek) + '</span>' + (n.prioritas && n.prioritas !== 'Normal' ? '<span class="badge ' + p + '">' + esc(n.prioritas) + '</span>' : '') + '</div><p class="text-body-sm text-on-surface-variant wrapit clamp2">' + esc(n.isi) + '</p><p class="text-label-sm text-outline mt-0.5">' + U.tglWaktu(n.waktu) + ' · ' + esc(n.status) + '</p></div></li>';
          }).join('') + '</ul>' : UI.kosong('notifications_off', 'Belum ada notifikasi');
        }, { onError: function (e, ada) { if (!ada) { $('[data-isi]', el).innerHTML = UI.galat(e.message, 'n'); UI.pasangCoba(el, muat); } } });
      }
      muat();
    });
  }, { login: true, izin: 'notif.read' });
})(window);
