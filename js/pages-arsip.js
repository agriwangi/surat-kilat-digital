/* Surat Kilat Digital v2.2 — Buku Agenda & Arsip, Retensi, Audit Log */
(function (w) {
  'use strict';
  var SKD = w.SKD, esc = SKD.esc, ic = SKD.ic, $ = SKD.$, $$ = SKD.$$, U = SKD.util, UI = SKD.ui;
  var KLAS = ['Biasa', 'Terbatas', 'Rahasia', 'Sangat Rahasia'];
  function opsi(arr, sel, kosong) { return (kosong !== undefined ? '<option value="">' + esc(kosong) + '</option>' : '') + arr.map(function (x) { var v = typeof x === 'object' ? x.v : x, l = typeof x === 'object' ? x.l : x; return '<option value="' + esc(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join(''); }

  /* ================= ARSIP ================= */
  SKD.rute('/arsip', function (ctx) {
    SKD.app(ctx, 'Buku Agenda & Arsip', function (el) {
      var q = ctx.q, page = parseInt(q.page, 10) || 1, M = (SKD.state.boot && SKD.state.boot.master) || {};
      var kl = (M.klasifikasi || []).map(function (k) { return { v: k.Kode_Klasifikasi, l: k.Kode_Klasifikasi + ' — ' + k.Uraian }; });
      el.innerHTML = '<div class="flex flex-wrap items-center gap-3 mb-4"><div class="mr-auto"><h1 class="text-headline-lg">Buku Agenda &amp; Arsip</h1><p class="text-body-sm text-on-surface-variant">Surat keluar yang sudah terbit dan surat masuk. Ekspor mengikuti filter yang sedang dipakai.</p></div><div class="flex gap-2 noprint"><button class="btn btn-soft" data-x="xlsx">' + ic('table_view', '!text-[18px]') + ' Excel</button><button class="btn btn-soft" data-x="pdf">' + ic('picture_as_pdf', '!text-[18px]') + ' PDF</button></div></div>' +
        '<form class="card !p-3 mb-4 grid sm:grid-cols-2 lg:grid-cols-6 gap-2" data-f><input class="field lg:col-span-2" name="q" placeholder="Cari nomor, perihal, pihak…" value="' + esc(q.q || '') + '" aria-label="Cari" maxlength="100">' +
        '<select class="field" name="klasifikasi" aria-label="Klasifikasi keamanan">' + opsi(KLAS, q.klasifikasi, 'Semua keamanan') + '</select>' +
        '<select class="field" name="kode" aria-label="Kode klasifikasi arsip">' + opsi(kl, q.kode, 'Semua kode arsip') + '</select>' +
        '<div><label class="lbl" for="a-d">Dari</label><input id="a-d" type="date" class="field" name="dari" value="' + esc(q.dari || '') + '"></div><div><label class="lbl" for="a-s">Sampai</label><input id="a-s" type="date" class="field" name="sampai" value="' + esc(q.sampai || '') + '"></div>' +
        '<button class="btn btn-soft lg:col-span-6 sm:col-span-2">' + ic('search', '!text-[18px]') + ' Terapkan filter</button></form><div class="card !p-2 lg:!p-3" data-isi>' + UI.skel(5, 56) + '</div>';
      $('[data-f]', el).addEventListener('submit', function (ev) { ev.preventDefault(); var o = {}; $$('[name]', ev.target).forEach(function (i) { o[i.name] = i.value; }); SKD.pergi('/arsip' + U.o2q(o)); });
      var filter = { q: q.q || '', klasifikasi: q.klasifikasi || '', kode: q.kode || '', dari: q.dari || '', sampai: q.sampai || '' };
      function muat() {
        SKD.api('arsipList', { page: page, size: 25, q: filter.q, klasifikasi: filter.klasifikasi, kode: filter.kode, dari: filter.dari, sampai: filter.sampai }).then(function (d) {
          if (!ctx.masihAktif()) return; var h = $('[data-isi]', el);
          if (!d.items.length) { h.innerHTML = UI.kosong('folder_open', 'Arsip kosong untuk filter ini', 'Surat yang sudah terbit atau tercatat masuk akan muncul di sini.'); return; }
          h.innerHTML = UI.tabel([
            { l: 'Jenis', f: function (r) { return '<span class="badge ' + (r.jenis === 'Keluar' ? 'b-info' : 'b-ok') + '">' + esc(r.jenis) + '</span>'; } },
            { l: 'Nomor', f: function (r) { var a = r.jenis === 'Keluar' ? '<a class="text-primary font-semibold wrapit" href="#/surat/' + esc(r.id) + '">' + esc(r.nomor || r.id) + '</a>' : '<span class="font-semibold wrapit">' + esc(r.nomor) + '</span>'; return a + '<div class="text-label-sm text-on-surface-variant">' + U.tgl(r.tanggal, true) + '</div>'; } },
            { l: 'Perihal', klamp: true, f: function (r) { return esc(r.perihal); } },
            { l: 'Pihak', f: function (r) { return esc(r.pihak || '–'); }, cls: 'wrapit' },
            { l: 'Kode', f: function (r) { return esc(r.kode); } },
            { l: 'Klasifikasi', f: function (r) { return UI.badge(r.klasifikasi); } },
            { l: 'Jatuh retensi', f: function (r) { return r.jatuhRetensi ? U.tgl(r.jatuhRetensi, true) : 'Permanen'; } }
          ], d.items) + UI.pager(d.total, d.page, d.size);
          UI.pasangPager(h, function (n) { var o = {}; Object.keys(q).forEach(function (k) { o[k] = q[k]; }); o.page = n; SKD.pergi('/arsip' + U.o2q(o)); });
        }).catch(function (e) { $('[data-isi]', el).innerHTML = UI.galat(e.message, 'ar'); UI.pasangCoba(el, muat); });
      }
      muat();
      $$('[data-x]', el).forEach(function (b) {
        b.addEventListener('click', function () {
          var lama = b.innerHTML; b.disabled = true; b.textContent = 'Menyiapkan…';
          SKD.api('arsipEkspor', filter, { timeout: 90000 }).then(function (d) {
            var head = ['Jenis', 'Nomor', 'Tanggal', 'Perihal', 'Pihak', 'Kode arsip', 'Klasifikasi', 'Status', 'Jatuh retensi'];
            var rows = d.items.map(function (r) { return [r.jenis, r.nomor, r.tanggal, r.perihal, r.pihak, r.kode, r.klasifikasi, r.status, r.jatuhRetensi || 'Permanen']; });
            var ket = 'Dibuat ' + U.tglWaktu(d.dibuat) + ' oleh ' + d.oleh + ' — ' + d.total + ' baris' + (d.terpotong ? ' (dipotong 5.000)' : '') + (filter.dari || filter.sampai ? ' — periode ' + (filter.dari || '…') + ' s.d. ' + (filter.sampai || '…') : ''), nm = 'arsip-surat_' + SKD.cfg.VERSI + '_' + new Date().toISOString().slice(0, 10);
            if (b.getAttribute('data-x') === 'xlsx') { SKD.ekspor.xlsx(nm + '.xlsx', head, rows, { sheet: 'Arsip', judul: 'Buku Agenda & Arsip — ' + ket }); SKD.toast('Excel diunduh (' + d.total + ' baris).' + (d.terpotong ? ' Hasil dipotong 5.000 baris; persempit filter.' : ''), 'ok'); return; }
            return SKD.ekspor.pdf(nm + '.pdf', 'Buku Agenda & Arsip', ket, head, rows, { lebar: [1, 3, 2, 5, 3, 2, 2, 2, 2] }).then(function () { SKD.toast('PDF diunduh.', 'ok'); });
          }).catch(SKD.galat).then(function () { b.disabled = false; b.innerHTML = lama; });
        });
      });
    });
  }, { login: true, izin: 'arsip.read' });

  /* ================= RETENSI ================= */
  SKD.rute('/retensi', function (ctx) {
    SKD.app(ctx, 'Retensi', function (el) {
      el.innerHTML = '<div class="mb-4"><h1 class="text-headline-lg">Retensi &amp; Pemusnahan</h1><p class="text-body-sm text-on-surface-variant">Arsip yang mendekati atau melewati masa retensi. Pemusnahan hanya untuk yang sudah jatuh tempo dan menghasilkan berita acara.</p></div><div data-isi>' + UI.skel(4, 56) + '</div>';
      var items = [];
      function muat() {
        SKD.api('retensiList', {}).then(function (d) {
          if (!ctx.masihAktif()) return; items = d.items; var h = $('[data-isi]', el), tulis = SKD.can('retensi.write');
          h.innerHTML = '<section class="card !p-2 lg:!p-3 mb-6">' + (items.length ? (tulis ? '<div class="flex flex-wrap items-center gap-2 p-2 noprint"><label class="inline-flex items-center gap-2 text-label-md"><input type="checkbox" data-semua class="w-4 h-4"> Pilih semua</label><span class="mr-auto text-body-sm text-on-surface-variant" data-jml>0 dipilih</span><button class="btn btn-soft btn-sm" data-a="Perpanjang">Perpanjang</button><button class="btn btn-soft btn-sm" data-a="Permanen">Jadikan Permanen</button><button class="btn btn-danger btn-sm" data-a="Musnah">' + ic('delete_forever', '!text-[18px]') + ' Musnahkan</button></div>' : '') +
            UI.tabel([].concat(tulis ? [{ l: 'Pilih', f: function (r, i) { return '<input type="checkbox" class="w-4 h-4" data-pil="' + i + '" aria-label="Pilih ' + esc(r.nomor) + '">'; } }] : [], [
              { l: 'Jenis', f: function (r) { return esc(r.jenis); } },
              { l: 'Nomor', f: function (r) { return '<span class="font-semibold wrapit">' + esc(r.nomor || r.id) + '</span>'; } },
              { l: 'Perihal', klamp: true, f: function (r) { return esc(r.perihal); } },
              { l: 'Kode', f: function (r) { return esc(r.kode) + '<div class="text-label-sm text-on-surface-variant wrapit">' + esc(r.uraian) + '</div>'; } },
              { l: 'Nasib akhir', f: function (r) { return esc(r.nasib || '–'); } },
              { l: 'Jatuh retensi', f: function (r) { return U.tgl(r.jatuhRetensi, true) + (r.lewat ? '<div class="text-label-sm text-error">Sudah jatuh tempo</div>' : '<div class="text-label-sm text-warn">Akan jatuh tempo</div>'); } }
            ]), items) : UI.kosong('verified', 'Tidak ada arsip yang jatuh tempo dalam ' + d.peringatanHari + ' hari', '')) + '</section>' +
            '<section class="card"><h2 class="text-headline-sm mb-2">Berita acara pemusnahan</h2>' + (d.beritaAcara.length ? UI.tabel([{ l: 'ID', f: function (b) { return esc(b.id); } }, { l: 'Tanggal', f: function (b) { return U.tgl(b.tanggal, true); } }, { l: 'Jumlah arsip', f: function (b) { return esc(b.jumlah); } }, { l: 'Disahkan oleh', f: function (b) { return esc(b.oleh); }, cls: 'wrapit' }, { l: 'Berkas', f: function (b, i) { return '<button class="btn btn-soft btn-sm" data-ba="' + i + '">' + ic('download', '!text-[16px]') + ' PDF</button>'; } }], d.beritaAcara) : '<p class="text-body-sm text-on-surface-variant">Belum ada berita acara.</p>') + '</section>';
          function terpilih() { return $$('[data-pil]', h).filter(function (c) { return c.checked; }).map(function (c) { return items[Number(c.getAttribute('data-pil'))]; }); }
          function hitung() { var j = $('[data-jml]', h); if (j) j.textContent = terpilih().length + ' dipilih'; }
          var all = $('[data-semua]', h); if (all) all.addEventListener('change', function () { $$('[data-pil]', h).forEach(function (c) { c.checked = all.checked; }); hitung(); });
          $$('[data-pil]', h).forEach(function (c) { c.addEventListener('change', hitung); });
          $$('[data-a]', h).forEach(function (b) { b.addEventListener('click', function () {
            var pil = terpilih(), a = b.getAttribute('data-a'); if (!pil.length) { SKD.toast('Pilih minimal satu arsip.', 'err'); return; }
            var ket = a === 'Musnah' ? 'Memusnahkan ' + pil.length + ' arsip yang sudah jatuh tempo. Tindakan ini tidak dapat dibatalkan dan menghasilkan berita acara. Arsip yang belum jatuh tempo otomatis dilewati.' : a === 'Permanen' ? pil.length + ' arsip dijadikan permanen (tanpa jatuh tempo).' : pil.length + ' arsip diperpanjang masa retensinya.';
            var bantu = a === 'Perpanjang' ? SKD.tanya('Perpanjang retensi', 'Tambah berapa tahun? (1–30)', { mode: 'numeric', maks: 2, ya: 'Perpanjang' }).then(function (v) { return v === null ? null : Math.max(1, Math.min(30, parseInt(v, 10) || 1)); }) : SKD.konfirmasi(a === 'Musnah' ? 'Musnahkan arsip' : 'Jadikan permanen', ket, a === 'Musnah' ? 'Ya, musnahkan' : 'Ya, lanjut', a === 'Musnah').then(function (ya) { return ya ? 1 : null; });
            bantu.then(function (tahun) {
              if (tahun === null) return; b.disabled = true;
              return SKD.api('retensiCatat', { ids: pil.map(function (r) { return r.id; }), aksi: a, tahun: tahun }).then(function (r) { SKD.invalidasi(); SKD.toast(r.diproses + ' arsip diproses' + (r.dilewati ? ', ' + r.dilewati + ' dilewati.' : '.'), 'ok'); muat(); });
            }).catch(function (e) { b.disabled = false; SKD.galat(e); });
          }); });
          $$('[data-ba]', h).forEach(function (b) { b.addEventListener('click', function () {
            var ba = d.beritaAcara[Number(b.getAttribute('data-ba'))];
            SKD.ekspor.pdf('berita-acara-' + ba.id + '_' + SKD.cfg.VERSI + '.pdf', 'Berita Acara Pemusnahan Arsip', 'Nomor ' + ba.id + ' — ' + U.tgl(ba.tanggal), ['No. BA', 'Tanggal', 'Jumlah arsip', 'Disahkan oleh'], [[ba.id, ba.tanggal, ba.jumlah, ba.oleh]], { lebar: [3, 2, 2, 4] }).catch(SKD.galat);
          }); });
        }).catch(function (e) { $('[data-isi]', el).innerHTML = UI.galat(e.message, 'rt'); UI.pasangCoba(el, muat); });
      }
      muat();
    });
  }, { login: true, izin: 'retensi.read' });

  /* ================= AUDIT LOG ================= */
  SKD.rute('/audit', function (ctx) {
    SKD.app(ctx, 'Audit Log', function (el) {
      var q = ctx.q, page = parseInt(q.page, 10) || 1;
      el.innerHTML = '<div class="flex flex-wrap items-center gap-3 mb-4"><div class="mr-auto"><h1 class="text-headline-lg">Audit Log</h1><p class="text-body-sm text-on-surface-variant">Catatan append-only berantai hash. Tidak dapat diubah atau dihapus dari aplikasi.</p></div><button class="btn btn-primary" data-ver>' + ic('verified_user', '!text-[18px]') + ' Verifikasi Integritas Log</button></div><div data-hasil class="mb-4"></div>' +
        '<form class="card !p-3 mb-4 grid sm:grid-cols-3 gap-2" data-f><input class="field sm:col-span-2" name="q" placeholder="Cari e-mail, aksi, ID, detail…" value="' + esc(q.q || '') + '" aria-label="Cari" maxlength="100"><button class="btn btn-soft">' + ic('search', '!text-[18px]') + ' Cari</button></form><div class="card !p-2 lg:!p-3" data-isi>' + UI.skel(6, 48) + '</div>';
      $('[data-f]', el).addEventListener('submit', function (ev) { ev.preventDefault(); SKD.pergi('/audit' + U.o2q({ q: $('[name=q]', ev.target).value })); });
      $('[data-ver]', el).addEventListener('click', function (ev) {
        var b = ev.currentTarget, lama = b.innerHTML, box = $('[data-hasil]', el); b.disabled = true; b.textContent = 'Memverifikasi…'; box.innerHTML = '';
        SKD.api('auditVerifikasi', {}, { timeout: 120000 }).then(function (r) {
          box.innerHTML = r.utuh ? '<div class="rounded-xl bg-ok-container text-ok px-4 py-3 text-body-md" role="status">' + ic('verified', '!text-[20px] align-middle') + ' <b>Log utuh.</b> ' + esc(r.baris) + ' baris diperiksa; rantai hash tidak terputus.</div>'
            : '<div class="rounded-xl bg-error-container text-on-error-container px-4 py-3 text-body-md" role="alert">' + ic('gpp_bad', '!text-[20px] align-middle') + ' <b>Log terindikasi rusak</b> pada baris ' + esc(r.barisRusak) + '. Segera amankan salinan spreadsheet dan hubungi Superadmin.</div>';
          muat();
        }).catch(SKD.galat).then(function () { b.disabled = false; b.innerHTML = lama; });
      });
      function muat() {
        SKD.api('auditList', { page: page, size: 50, q: q.q || '' }).then(function (d) {
          if (!ctx.masihAktif()) return; var h = $('[data-isi]', el);
          if (!d.items.length) { h.innerHTML = UI.kosong('history', 'Tidak ada catatan', ''); return; }
          h.innerHTML = UI.tabel([
            { l: 'Waktu', f: function (r) { return U.tglWaktu(r.waktu); } },
            { l: 'Pengguna', f: function (r) { return esc(r.email); }, cls: 'wrapit' },
            { l: 'Aksi', f: function (r) { return '<span class="font-semibold wrapit">' + esc(r.aksi) + '</span>'; } },
            { l: 'ID', f: function (r) { return esc(r.id || '–'); }, cls: 'wrapit' },
            { l: 'Detail', klamp: true, f: function (r) { return esc(r.detail); } }
          ], d.items) + UI.pager(d.total, d.page, d.size);
          UI.pasangPager(h, function (n) { SKD.pergi('/audit' + U.o2q({ q: q.q || '', page: n })); });
        }).catch(function (e) { $('[data-isi]', el).innerHTML = UI.galat(e.message, 'au'); UI.pasangCoba(el, muat); });
      }
      muat();
    });
  }, { login: true, izin: 'audit.read' });
})(window);
