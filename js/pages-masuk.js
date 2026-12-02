/* Surat Kilat Digital v2.2 — Surat Masuk, Disposisi, Distribusi & Ekspedisi */
(function (w) {
  'use strict';
  var SKD = w.SKD, esc = SKD.esc, ic = SKD.ic, $ = SKD.$, $$ = SKD.$$, U = SKD.util, UI = SKD.ui;
  var KLAS = ['Biasa', 'Terbatas', 'Rahasia', 'Sangat Rahasia'];
  function hariIni() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function opsi(arr, sel, kosong) { return (kosong !== undefined ? '<option value="">' + esc(kosong) + '</option>' : '') + arr.map(function (x) { var v = typeof x === 'object' ? x.v : x, l = typeof x === 'object' ? x.l : x; return '<option value="' + esc(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join(''); }
  function bacaBerkas(f, maksMB, mimeOk) {
    return new Promise(function (ok, no) {
      if (!f) return ok(null);
      if (mimeOk.indexOf(f.type) < 0) return no(new Error('Jenis berkas tidak diizinkan. Gunakan PDF, JPG, atau PNG.'));
      if (f.size > maksMB * 1048576) return no(new Error('Ukuran berkas maksimal ' + maksMB + ' MB.'));
      U.fileToB64(f).then(function (b) { ok({ b64: b, mime: f.type }); }, no);
    });
  }
  function lihatBerkas(judul, d) {
    var m = SKD.modal({ judul: judul, lebar: 'sm:max-w-3xl', isi: '<div data-pv class="min-h-[120px]"></div>' }), host = $('[data-pv]', m.isi);
    if (d.mime === 'application/pdf') SKD.pdf.tampil(host, U.b64ToBytes(d.b64), { maks: 720 }).catch(function (e) { host.innerHTML = UI.galat(e.message, 'pv'); });
    else host.innerHTML = '<img class="max-w-full mx-auto rounded-lg" alt="Scan surat" src="data:' + esc(d.mime) + ';base64,' + esc(d.b64) + '">';
    $('[data-isi]', m.el).insertAdjacentHTML('beforeend', '<div class="mt-3 flex justify-end"><button class="btn btn-soft btn-sm" data-unduh>' + ic('download', '!text-[18px]') + ' Unduh</button></div>');
    $('[data-unduh]', m.el).addEventListener('click', function () { U.unduh(d.nama || 'scan', d.mime, U.b64ToBytes(d.b64)); });
  }

  /* ================= SURAT MASUK ================= */
  SKD.rute('/surat-masuk', function (ctx) {
    SKD.app(ctx, 'Surat Masuk', function (el) {
      var q = ctx.q, page = parseInt(q.page, 10) || 1;
      el.innerHTML = '<div class="flex flex-wrap items-center gap-3 mb-4"><div class="mr-auto"><h1 class="text-headline-lg">Surat Masuk</h1><p class="text-body-sm text-on-surface-variant">Buku agenda surat masuk beserta scan arsipnya.</p></div>' + (SKD.can('masuk.write') ? '<button class="btn btn-primary" data-baru>' + ic('add') + ' Catat Surat Masuk</button>' : '') + '</div>' +
        '<form class="card !p-3 mb-4 grid sm:grid-cols-3 gap-2" data-f><input class="field" name="q" placeholder="Cari asal, perihal, nomor agenda…" value="' + esc(q.q || '') + '" aria-label="Cari" maxlength="100"><select class="field" name="status" aria-label="Status">' + opsi(['Baru', 'Didisposisikan', 'Selesai'], q.status, 'Semua status') + '</select><button class="btn btn-soft">' + ic('search', '!text-[18px]') + ' Terapkan</button></form>' +
        '<div class="card !p-2 lg:!p-3" data-isi>' + UI.skel(5, 56) + '</div>';
      $('[data-f]', el).addEventListener('submit', function (ev) { ev.preventDefault(); var o = {}; $$('[name]', ev.target).forEach(function (i) { o[i.name] = i.value; }); SKD.pergi('/surat-masuk' + U.o2q(o)); });
      var nb = $('[data-baru]', el); if (nb) nb.addEventListener('click', function () { formMasuk(function () { SKD.invalidasi('masukList'); SKD.arahkan(); }); });
      var items = [];
      function muat() {
        SKD.swr('masukList', { page: page, size: 20, q: q.q || '', status: q.status || '' }, function (d) {
          var h = $('[data-isi]', el); if (!h || !ctx.masihAktif()) return; items = d.items;
          if (!d.items.length) { h.innerHTML = UI.kosong('inbox', 'Belum ada surat masuk', 'Surat yang dicatat akan tampil di sini.'); return; }
          h.innerHTML = UI.tabel([
            { l: 'No. Agenda', f: function (r) { return '<span class="font-semibold">' + esc(r.agenda) + '</span><div class="text-label-sm text-on-surface-variant">' + U.tgl(r.tanggal, true) + '</div>'; } },
            { l: 'Asal', f: function (r) { return r.tertutup ? '<span class="italic text-on-surface-variant">[Dirahasiakan]</span>' : esc(r.asal) + (r.nomorAsal ? '<div class="text-label-sm text-on-surface-variant wrapit">' + esc(r.nomorAsal) + '</div>' : ''); }, cls: 'wrapit' },
            { l: 'Perihal', klamp: true, f: function (r) { return esc(r.perihal); } },
            { l: 'Klasifikasi', f: function (r) { return UI.badge(r.klasifikasi); } },
            { l: 'Status', f: function (r) { return UI.badge(r.status); } },
            { l: 'Aksi', f: function (r) { return r.tertutup ? '' : '<div class="flex flex-wrap gap-1">' + (r.adaScan ? '<button class="btn btn-soft btn-sm" data-scan="' + esc(r.id) + '">' + ic('visibility', '!text-[16px]') + ' Scan</button>' : '') + (SKD.can('disposisi.beri') ? '<button class="btn btn-soft btn-sm" data-dis="' + esc(r.id) + '">' + ic('forward_to_inbox', '!text-[16px]') + ' Disposisi</button>' : '') + '</div>'; } }
          ], d.items) + UI.pager(d.total, d.page, d.size);
          UI.pasangPager(h, function (n) { var o = {}; Object.keys(q).forEach(function (k) { o[k] = q[k]; }); o.page = n; SKD.pergi('/surat-masuk' + U.o2q(o)); });
          $$('[data-scan]', h).forEach(function (b) { b.addEventListener('click', function () { var lama = b.innerHTML; b.disabled = true; SKD.api('masukScan', { id: b.getAttribute('data-scan') }, { timeout: 90000 }).then(function (r) { b.disabled = false; b.innerHTML = lama; lihatBerkas('Scan surat masuk', r); }).catch(function (e) { b.disabled = false; b.innerHTML = lama; SKD.galat(e); }); }); });
          $$('[data-dis]', h).forEach(function (b) { b.addEventListener('click', function () { var r = items.filter(function (x) { return x.id === b.getAttribute('data-dis'); })[0]; formDisposisi(r, function () { SKD.invalidasi('masukList'); SKD.invalidasi('disposisiList'); SKD.arahkan(); }); }); });
        }, { onError: function (e, ada) { if (!ada && ctx.masihAktif()) { $('[data-isi]', el).innerHTML = UI.galat(e.message, 'sm'); UI.pasangCoba(el, muat); } } });
      }
      muat();
    });
  }, { login: true, izin: 'masuk.read' });

  function formMasuk(selesai) {
    var M = (SKD.state.boot && SKD.state.boot.master) || {}, kl = (M.klasifikasi || []).map(function (k) { return { v: k.Kode_Klasifikasi, l: k.Kode_Klasifikasi + ' — ' + k.Uraian }; });
    var m = SKD.modal({ judul: 'Catat surat masuk', lebar: 'sm:max-w-xl', isi: '<form class="space-y-3" novalidate><div class="grid sm:grid-cols-2 gap-3"><div class="sm:col-span-2"><label class="lbl" for="m-asal">Asal instansi<span class="text-error"> *</span></label><input id="m-asal" class="field" maxlength="200" required></div><div><label class="lbl" for="m-no">Nomor surat asal</label><input id="m-no" class="field" maxlength="100"></div><div><label class="lbl" for="m-tgl">Tanggal diterima</label><input id="m-tgl" type="date" class="field" value="' + hariIni() + '"></div><div class="sm:col-span-2"><label class="lbl" for="m-per">Perihal<span class="text-error"> *</span></label><input id="m-per" class="field" maxlength="300" required></div><div><label class="lbl" for="m-kl">Klasifikasi keamanan</label><select id="m-kl" class="field">' + opsi(KLAS, 'Biasa') + '</select></div>' +
      (kl.length ? '<div><label class="lbl" for="m-kd">Kode klasifikasi arsip</label><select id="m-kd" class="field">' + opsi(kl, '', 'Bawaan (000.1)') + '</select></div>' : '') +
      '<div class="sm:col-span-2"><label class="lbl" for="m-pn">Penerima ditunjuk (e-mail, pisahkan koma; opsional)</label><input id="m-pn" class="field" maxlength="500"><p class="text-label-sm text-on-surface-variant mt-1">Untuk surat Rahasia, hanya pencatat, penerima ditunjuk, dan penerima disposisi yang dapat membuka isinya.</p></div><div class="sm:col-span-2"><label class="lbl" for="m-sc">Scan surat (PDF/JPG/PNG, maks. 8 MB)</label><input id="m-sc" type="file" accept="application/pdf,image/jpeg,image/png" class="field !h-auto py-2"></div></div><p class="text-body-sm text-error hidden" data-err role="alert"></p><div class="flex justify-end gap-2"><button type="button" class="btn btn-soft" data-tutup>Batal</button><button class="btn btn-primary" data-simpan>Simpan</button></div></form>' });
    var form = $('form', m.isi), err = $('[data-err]', m.isi);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault(); err.classList.add('hidden');
      var asal = $('#m-asal', m.isi).value.trim(), per = $('#m-per', m.isi).value.trim();
      if (!asal || !per) { err.textContent = 'Asal instansi dan perihal wajib diisi.'; err.classList.remove('hidden'); return; }
      var btn = $('[data-simpan]', m.isi); btn.disabled = true; btn.textContent = 'Menyimpan…';
      bacaBerkas($('#m-sc', m.isi).files[0], 8, ['application/pdf', 'image/jpeg', 'image/png']).then(function (sc) {
        var kd = $('#m-kd', m.isi);
        return SKD.api('masukSimpan', { asal: asal, nomorAsal: $('#m-no', m.isi).value.trim(), tanggalTerima: $('#m-tgl', m.isi).value, perihal: per, klasifikasi: $('#m-kl', m.isi).value, kodeKlasifikasi: kd ? kd.value : '', penerima: $('#m-pn', m.isi).value.split(/[\s,;]+/).filter(Boolean), scanB64: sc ? sc.b64 : '', mime: sc ? sc.mime : '' }, { timeout: 120000 });
      }).then(function (r) { SKD.tutupModal(); SKD.toast('Tercatat. Nomor agenda: ' + r.agenda, 'ok'); selesai(); })
        .catch(function (e) { btn.disabled = false; btn.textContent = 'Simpan'; err.textContent = e.message; err.classList.remove('hidden'); });
    });
  }

  function formDisposisi(r, selesai) {
    var m = SKD.modal({ judul: 'Beri disposisi', isi: '<form class="space-y-3" novalidate><p class="text-body-md wrapit"><b>' + esc(r ? r.agenda : '') + '</b> — ' + esc(r ? r.perihal : '') + '</p><div><label class="lbl" for="d-k">Kepada (e-mail pengguna terdaftar)<span class="text-error"> *</span></label><input id="d-k" class="field" type="email" list="d-dl" maxlength="120" required autocomplete="off"><datalist id="d-dl"></datalist></div><div><label class="lbl" for="d-i">Instruksi<span class="text-error"> *</span></label><textarea id="d-i" class="field" rows="3" maxlength="500" required></textarea></div><div class="grid grid-cols-2 gap-3"><div><label class="lbl" for="d-p">Prioritas</label><select id="d-p" class="field">' + opsi(['Rendah', 'Normal', 'Tinggi', 'Segera'], 'Normal') + '</select></div><div><label class="lbl" for="d-b">Batas waktu</label><input id="d-b" type="date" class="field" min="' + hariIni() + '"></div></div><p class="text-body-sm text-error hidden" data-err role="alert"></p><div class="flex justify-end gap-2"><button type="button" class="btn btn-soft" data-tutup>Batal</button><button class="btn btn-primary" data-simpan>Kirim disposisi</button></div></form>' });
    if (SKD.can('user.read')) SKD.api('penggunaList', {}).then(function (d) { var dl = $('#d-dl', m.isi); if (dl) dl.innerHTML = (Array.isArray(d) ? d : (d.items || [])).filter(function (x) { return x.aktif !== false; }).map(function (x) { return '<option value="' + esc(x.email) + '">' + esc(x.nama) + '</option>'; }).join(''); }).catch(function () {});
    var err = $('[data-err]', m.isi);
    $('form', m.isi).addEventListener('submit', function (ev) {
      ev.preventDefault(); var btn = $('[data-simpan]', m.isi); btn.disabled = true; err.classList.add('hidden');
      SKD.api('disposisiBeri', { idMasuk: r.id, kepada: $('#d-k', m.isi).value.trim(), instruksi: $('#d-i', m.isi).value.trim(), prioritas: $('#d-p', m.isi).value, batas: $('#d-b', m.isi).value }).then(function () { SKD.tutupModal(); SKD.toast('Disposisi dikirim.', 'ok'); selesai(); }).catch(function (e) { btn.disabled = false; err.textContent = e.message; err.classList.remove('hidden'); });
    });
  }

  /* ================= DISPOSISI ================= */
  SKD.rute('/disposisi', function (ctx) {
    SKD.app(ctx, 'Disposisi', function (el) {
      var q = ctx.q, page = parseInt(q.page, 10) || 1, semua = SKD.can('disposisi.beri') || SKD.peran() === 'SUPERADMIN';
      el.innerHTML = '<div class="mb-4"><h1 class="text-headline-lg">Disposisi</h1><p class="text-body-sm text-on-surface-variant">' + (semua ? 'Seluruh disposisi yang diberikan.' : 'Disposisi yang ditujukan kepada Anda.') + '</p></div><form class="card !p-3 mb-4 flex gap-2" data-f><select class="field max-w-xs" name="status" aria-label="Status">' + opsi(['Baru', 'Diproses', 'Selesai'], q.status, 'Semua status') + '</select><button class="btn btn-soft">Terapkan</button></form><div data-isi>' + UI.skel(3, 96) + '</div>';
      $('[data-f]', el).addEventListener('submit', function (ev) { ev.preventDefault(); SKD.pergi('/disposisi' + U.o2q({ status: $('[name=status]', ev.target).value })); });
      function muat() {
        SKD.api('disposisiList', { page: page, size: 30, status: q.status || '' }).then(function (d) {
          if (!ctx.masihAktif()) return; var h = $('[data-isi]', el);
          if (!d.items.length) { h.innerHTML = UI.kosong('assignment', 'Belum ada disposisi', ''); return; }
          h.innerHTML = '<div class="grid gap-3">' + d.items.map(function (x, i) {
            var untukSaya = String(x.kepada).toLowerCase() === String(SKD.state.user.email).toLowerCase(), telat = x.batas && x.status !== 'Selesai' && x.batas < hariIni();
            return '<article class="card !p-4"><div class="flex flex-wrap items-start gap-3"><div class="min-w-0 mr-auto"><div class="text-label-lg wrapit clamp2">' + esc(x.perihal) + '</div><div class="text-body-sm text-on-surface-variant wrapit">' + esc(x.agenda) + ' · dari ' + esc(x.dari) + ' → ' + esc(x.kepada) + '</div><p class="text-body-md mt-2 wrapit whitespace-pre-wrap">' + esc(x.instruksi) + '</p><div class="mt-2 flex flex-wrap gap-1.5">' + UI.badge(x.status) + '<span class="badge b-info">' + esc(x.prioritas) + '</span>' + (x.batas ? '<span class="badge ' + (telat ? 'b-err' : 'b-info') + '">Batas ' + U.tgl(x.batas, true) + (telat ? ' (terlambat)' : '') + '</span>' : '') + '</div>' + (x.catatan ? '<p class="text-body-sm mt-2 wrapit">Catatan: ' + esc(x.catatan) + '</p>' : '') + '</div>' +
              (untukSaya && x.status !== 'Selesai' ? '<div class="flex gap-2 noprint">' + (x.status === 'Baru' ? '<button class="btn btn-soft btn-sm" data-t="Diproses" data-i="' + i + '">Tandai Diproses</button>' : '') + '<button class="btn btn-primary btn-sm" data-t="Selesai" data-i="' + i + '">' + ic('check', '!text-[18px]') + ' Selesai</button></div>' : '') + '</div></article>';
          }).join('') + '</div>' + UI.pager(d.total, d.page, d.size);
          UI.pasangPager(h, function (n) { SKD.pergi('/disposisi' + U.o2q({ status: q.status || '', page: n })); });
          $$('[data-t]', h).forEach(function (b) { b.addEventListener('click', function () {
            var x = d.items[Number(b.getAttribute('data-i'))], st = b.getAttribute('data-t');
            SKD.tanya(st === 'Selesai' ? 'Selesaikan disposisi' : 'Proses disposisi', 'Catatan tindak lanjut (opsional)', { area: true, ya: 'Simpan' }).then(function (c) {
              if (c === null || c === undefined) return; b.disabled = true;
              SKD.api('disposisiTindak', { id: x.id, status: st, catatan: c }).then(function () { SKD.invalidasi(); SKD.toast('Disposisi diperbarui.', 'ok'); muat(); }).catch(function (e) { b.disabled = false; SKD.galat(e); });
            });
          }); });
        }).catch(function (e) { $('[data-isi]', el).innerHTML = UI.galat(e.message, 'ds'); UI.pasangCoba(el, muat); });
      }
      muat();
    });
  }, { login: true, izin: 'disposisi.read' });

  /* ================= DISTRIBUSI & EKSPEDISI ================= */
  SKD.rute('/distribusi', function (ctx) {
    SKD.app(ctx, 'Distribusi', function (el) {
      var q = ctx.q, page = parseInt(q.page, 10) || 1;
      el.innerHTML = '<div class="mb-4"><h1 class="text-headline-lg">Distribusi &amp; Ekspedisi</h1><p class="text-body-sm text-on-surface-variant">Catatan pengiriman surat keluar dan bukti terima.</p></div><div data-info class="mb-3"></div><form class="card !p-3 mb-4 flex gap-2" data-f><select class="field max-w-xs" name="status" aria-label="Status">' + opsi(['Dikirim', 'Diterima', 'Gagal'], q.status, 'Semua status') + '</select><button class="btn btn-soft">Terapkan</button></form><div class="card !p-2 lg:!p-3" data-isi>' + UI.skel(4, 56) + '</div>';
      $('[data-f]', el).addEventListener('submit', function (ev) { ev.preventDefault(); SKD.pergi('/distribusi' + U.o2q({ status: $('[name=status]', ev.target).value })); });
      function muat() {
        SKD.api('ekspedisiList', { page: page, size: 30, status: q.status || '' }).then(function (d) {
          if (!ctx.masihAktif()) return; var h = $('[data-isi]', el);
          $('[data-info]', el).innerHTML = d.siapKirim ? '<div class="rounded-xl bg-primary-fixed text-on-surface px-4 py-3 text-body-md">' + ic('info', '!text-[18px] align-middle') + ' <b>' + d.siapKirim + '</b> surat berstatus <b>Diterbitkan</b> belum dicatat pengirimannya. Buka detail surat → <i>Catat Pengiriman</i>.</div>' : '';
          if (!d.items.length) { h.innerHTML = UI.kosong('local_shipping', 'Belum ada catatan pengiriman', ''); return; }
          h.innerHTML = UI.tabel([
            { l: 'Surat', f: function (r) { return '<a class="text-primary font-semibold wrapit" href="#/surat/' + esc(r.idSurat) + '">' + esc(r.nomor || r.idSurat) + '</a>'; } },
            { l: 'Perihal', klamp: true, f: function (r) { return esc(r.perihal); } },
            { l: 'Tanggal', f: function (r) { return U.tgl(r.tanggal, true); } },
            { l: 'Cara', f: function (r) { return esc(r.cara); } },
            { l: 'Penerima', f: function (r) { return esc(r.penerima || '–'); }, cls: 'wrapit' },
            { l: 'Status', f: function (r) { return UI.badge(r.status) + (r.adaBukti ? '<div class="text-label-sm text-ok">Bukti ada</div>' : ''); } },
            { l: 'Aksi', f: function (r) { return SKD.can('distribusi.write') ? '<button class="btn btn-soft btn-sm" data-ub="' + esc(r.id) + '">Perbarui</button>' : ''; } }
          ], d.items) + UI.pager(d.total, d.page, d.size);
          UI.pasangPager(h, function (n) { SKD.pergi('/distribusi' + U.o2q({ status: q.status || '', page: n })); });
          $$('[data-ub]', h).forEach(function (b) { b.addEventListener('click', function () { perbarui(d.items.filter(function (x) { return x.id === b.getAttribute('data-ub'); })[0], muat); }); });
        }).catch(function (e) { $('[data-isi]', el).innerHTML = UI.galat(e.message, 'ek'); UI.pasangCoba(el, muat); });
      }
      muat();
    });
  }, { login: true, izin: 'distribusi.read' });

  function perbarui(r, selesai) {
    var m = SKD.modal({ judul: 'Perbarui pengiriman', isi: '<form class="space-y-3"><p class="text-body-md wrapit"><b>' + esc(r.nomor || r.idSurat) + '</b></p><div><label class="lbl" for="e-s">Status</label><select id="e-s" class="field">' + opsi(['Dikirim', 'Diterima', 'Gagal'], r.status) + '</select></div><div><label class="lbl" for="e-p">Penerima</label><input id="e-p" class="field" maxlength="200" value="' + esc(r.penerima) + '"></div><div><label class="lbl" for="e-b">Bukti terima (JPG/PNG/PDF, maks. 4 MB)</label><input id="e-b" type="file" accept="application/pdf,image/jpeg,image/png" class="field !h-auto py-2"></div><p class="text-body-sm text-error hidden" data-err role="alert"></p><div class="flex justify-end gap-2"><button type="button" class="btn btn-soft" data-tutup>Batal</button><button class="btn btn-primary" data-simpan>Simpan</button></div></form>' });
    var err = $('[data-err]', m.isi);
    $('form', m.isi).addEventListener('submit', function (ev) {
      ev.preventDefault(); var btn = $('[data-simpan]', m.isi); btn.disabled = true; err.classList.add('hidden');
      bacaBerkas($('#e-b', m.isi).files[0], 4, ['application/pdf', 'image/jpeg', 'image/png']).then(function (b) {
        return SKD.api('ekspedisiSimpan', { id: r.id, status: $('#e-s', m.isi).value, penerima: $('#e-p', m.isi).value.trim(), buktiB64: b ? b.b64 : '', mime: b ? b.mime : '' }, { timeout: 90000 });
      }).then(function () { SKD.tutupModal(); SKD.invalidasi(); SKD.toast('Pengiriman diperbarui.', 'ok'); selesai(); }).catch(function (e) { btn.disabled = false; err.textContent = e.message; err.classList.remove('hidden'); });
    });
  }
})(window);
