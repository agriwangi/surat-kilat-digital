/* Surat Kilat Digital v2.2 — Cloner & Template: daftar, unggah berpotongan, Pustaka, detail, penanda, format kembar
   Pencipta: A Mustopa F — Tlp. 085956686001 */
(function (w) {
  'use strict';
  var SKD = w.SKD, esc = SKD.esc, ic = SKD.ic, $ = SKD.$, $$ = SKD.$$, U = SKD.util, UI = SKD.ui;
  var TPL = SKD.tpl = SKD.tpl || {};

  var ENGINE = { A: 'Engine A · Word (Docs)', B: 'Engine B · PDF atau scan', C: 'Engine C · Excel (Sheets)' };
  var ENGINE_PENDEK = { A: 'A · Word', B: 'B · PDF', C: 'C · Excel' };
  var KELAS_AKTIF = { Aktif: 'b-ok', Draf: 'b-mute', 'Menunggu keputusan': 'b-warn', Nonaktif: 'b-err', Dibuang: 'b-err' };
  var KELAS_FID = { Terverifikasi: 'b-ok', Lulus_Otomatis: 'b-info', Perlu_Tinjauan: 'b-warn', 'Belum diuji': 'b-mute' };
  var TIPE = [{ v: 'teks', l: 'Teks pendek' }, { v: 'area', l: 'Teks panjang' }, { v: 'naskah', l: 'Naskah (paragraf)' }, { v: 'tanggal', l: 'Tanggal' }, { v: 'angka', l: 'Angka' }, { v: 'pilihan', l: 'Pilihan' }, { v: 'gambar', l: 'Gambar' }];

  TPL.esc = esc;
  TPL.bAktif = function (s) { return '<span class="badge ' + (KELAS_AKTIF[s] || 'b-mute') + '">' + esc(s || '–') + '</span>'; };
  TPL.bFid = function (s) { return '<span class="badge ' + (KELAS_FID[s] || 'b-mute') + '">' + esc(String(s || 'Belum diuji').replace(/_/g, ' ')) + '</span>'; };
  TPL.ENGINE = ENGINE;

  function opsi(arr, sel, kosong) {
    return (kosong !== undefined ? '<option value="">' + esc(kosong) + '</option>' : '') + arr.map(function (x) {
      var v = typeof x === 'object' ? x.v : x, l = typeof x === 'object' ? x.l : x;
      return '<option value="' + esc(v) + '"' + (String(v) === String(sel === undefined || sel === null ? '' : sel) ? ' selected' : '') + '>' + esc(l) + '</option>';
    }).join('');
  }
  function jenisPeta() {
    var M = (SKD.state.boot && SKD.state.boot.master) || {}, o = {};
    (M.jenis || []).forEach(function (j) { o[j.ID_Jenis] = j.Nama_Jenis; });
    return o;
  }
  function tabBar(base, id, daftar, aktif) {
    return '<div class="flex gap-1 overflow-x-auto border-b border-outline-variant/50 mb-4" role="tablist">' + daftar.map(function (t) {
      var on = t.id === aktif;
      return '<a role="tab" aria-selected="' + on + '" href="#' + base + (id ? '/' + encodeURIComponent(id) : '') + '?tab=' + t.id + '" class="px-4 py-2.5 text-label-lg whitespace-nowrap border-b-2 ' + (on ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant hover:text-on-surface') + '">' + esc(t.l) + '</a>';
    }).join('') + '</div>';
  }
  function sibuk(b, teks) { var lama = b.innerHTML; b.disabled = true; b.textContent = teks; return function () { b.disabled = false; b.innerHTML = lama; }; }
  TPL.sibuk = sibuk;

  /* ---------- unggah berpotongan (Cache Apps Script) ---------- */
  function coba(fn, n) { return fn().catch(function (e) { if (n > 0) return coba(fn, n - 1); throw e; }); }
  TPL.unggah = function (file, meta, prog) {
    var fmt = String(file.name.split('.').pop() || '').toLowerCase();
    return U.fileToB64(file).then(function (b64) {
      return SKD.api('unggahMulai', Object.assign({ format: fmt, ukuran: file.size, nama: file.name }, meta)).then(function (m) {
        var n = Math.max(1, Math.ceil(b64.length / m.ukuranPotong)), p = Promise.resolve();
        function potong(i) {
          return function () {
            return coba(function () { return SKD.api('unggahPotong', { idUnggah: m.idUnggah, no: i, b64: b64.slice(i * m.ukuranPotong, (i + 1) * m.ukuranPotong) }, { timeout: 60000 }); }, 2).then(function () { if (prog) prog(i + 1, n); });
          };
        }
        for (var i = 0; i < n; i++) p = p.then(potong(i));
        return p.then(function () { return SKD.api('unggahSelesai', { idUnggah: m.idUnggah, total: n }, { timeout: 330000 }); });
      });
    });
  };

  function modalUnggah(selesai) {
    var jenis = jenisPeta();
    var m = SKD.modal({ judul: 'Unggah template baru', lebar: 'sm:max-w-xl', kunci: false, isi:
      '<form data-uf class="grid gap-3">' +
        '<p class="text-body-sm text-on-surface-variant">Word (.docx) untuk surat bergaya dokumen, Excel (.xlsx) untuk formulir tabel, PDF untuk formulir atau surat bercetak yang tidak boleh berubah tata letaknya. Maksimal 10 MB. Berkas lama (.doc atau .xls) simpan dahulu sebagai .docx atau .xlsx.</p>' +
        '<div><label class="lbl" for="uf-b">Berkas template</label><input class="field" id="uf-b" name="berkas" type="file" accept=".docx,.xlsx,.pdf" required></div>' +
        '<div class="grid sm:grid-cols-2 gap-3"><div><label class="lbl" for="uf-j">Jenis surat</label><select class="field" id="uf-j" name="idJenis">' + opsi(Object.keys(jenis).map(function (k) { return { v: k, l: jenis[k] }; }), 'J-BIASA') + '</select></div>' +
        '<div><label class="lbl" for="uf-k">Ukuran kertas</label><select class="field" id="uf-k" name="kertas"><option value="F4">F4 (215 × 330 mm)</option><option value="A4">A4 (210 × 297 mm)</option></select></div></div>' +
        '<div data-prog class="hidden" aria-live="polite"><div class="h-2 rounded-full bg-surface-container-high overflow-hidden"><div class="h-2 bg-primary" style="width:0%" data-bar></div></div><p class="text-body-sm text-on-surface-variant mt-1" data-ket></p></div>' +
        '<div data-hasil></div>' +
        '<div class="flex justify-end gap-2 pt-2"><button type="button" class="btn btn-ghost" data-tutup>Tutup</button><button class="btn btn-primary" type="submit">Unggah dan pindai</button></div>' +
      '</form>' });
    var form = $('[data-uf]', m.isi), inp = $('#uf-b', m.isi), kertas = $('#uf-k', m.isi);
    inp.addEventListener('change', function () {
      var f = inp.files[0]; if (!f) return;
      var e = String(f.name.split('.').pop() || '').toLowerCase();
      kertas.value = e === 'docx' ? 'F4' : 'A4';
      if (f.size > 10 * 1024 * 1024) { SKD.toast('Ukuran berkas maksimal 10 MB.', 'err'); inp.value = ''; }
    });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var f = inp.files[0]; if (!f) return;
      var e = String(f.name.split('.').pop() || '').toLowerCase();
      if (['docx', 'xlsx', 'pdf'].indexOf(e) < 0) { SKD.toast('Format harus .docx, .xlsx, atau .pdf.', 'err'); return; }
      var b = $('button[type=submit]', form), pulih = sibuk(b, 'Mengunggah…'), pr = $('[data-prog]', m.isi);
      pr.classList.remove('hidden'); $('[data-ket]', m.isi).textContent = 'Menyiapkan…';
      TPL.unggah(f, { tujuan: 'TEMPLATE', idJenis: form.idJenis.value, kertas: kertas.value }, function (i, n) {
        $('[data-bar]', m.isi).style.width = Math.round(i / n * 90) + '%'; $('[data-ket]', m.isi).textContent = 'Mengirim potongan ' + i + ' dari ' + n + '…';
      }).then(function (h) {
        $('[data-bar]', m.isi).style.width = '100%'; $('[data-ket]', m.isi).textContent = 'Selesai.';
        SKD.invalidasi('templatList'); pulih(); b.classList.add('hidden');
        var peringatan = h.fontAudit && h.fontAudit.tidakKompatibel && h.fontAudit.tidakKompatibel.length ? '<p class="text-body-sm text-warn mt-2">' + ic('warning', '!text-[18px] align-middle') + ' ' + esc(h.fontAudit.catatan) + '</p>' : '';
        var kembar = h.kembar ? '<div class="rounded-xl bg-warn-container text-on-surface p-3 mt-2" role="alert"><p class="text-label-lg">Mirip dengan template yang sudah ada</p><p class="text-body-sm">Kemiripan format ' + Math.round(h.kembar.skor * 100) + '% dengan “' + esc(h.kembar.nama) + '”. Template baru ditahan sampai Anda memutuskan: buang, simpan keduanya, atau pakai yang baru.</p></div>' : '';
        $('[data-hasil]', m.isi).innerHTML = '<div class="rounded-xl bg-surface-container-low p-3"><p class="text-label-lg">' + ic('check_circle', 'text-ok align-middle') + ' Template terdaftar</p><p class="text-body-sm text-on-surface-variant mt-1">' + esc(ENGINE[h.engine]) + ' · kertas ' + esc(h.kertas) + ' · ' + h.jumlahPenanda + ' penanda terdeteksi.</p>' + peringatan + kembar +
          '<a class="btn btn-primary btn-sm mt-3" href="#/template/' + encodeURIComponent(h.idTemplate) + (h.kembar ? '?tab=kembar' : '?tab=tag') + '" data-tutup>' + (h.kembar ? 'Putuskan format kembar' : 'Periksa penanda') + '</a></div>';
        if (selesai) selesai(h);
      }).catch(function (er) { pulih(); pr.classList.add('hidden'); SKD.galat(er); });
    });
  }

  /* ================= DAFTAR ================= */
  function tabDaftar(host, ctx) {
    var tulis = SKD.can('template.write'), jenis = jenisPeta();
    SKD.api('templatList', {}).then(function (d) {
      if (!ctx.masihAktif()) return;
      var items = d.items || [];
      host.innerHTML = '<div class="flex flex-wrap items-center gap-3 mb-3"><input class="field max-w-xs" data-q type="search" placeholder="Cari nama atau kode…" aria-label="Cari template">' +
        '<select class="field max-w-[11rem]" data-st aria-label="Filter status">' + opsi(['Aktif', 'Draf', 'Menunggu keputusan', 'Nonaktif'], '', 'Semua status') + '</select>' +
        '<select class="field max-w-[11rem]" data-en aria-label="Filter engine">' + opsi([{ v: 'A', l: 'Word (A)' }, { v: 'B', l: 'PDF (B)' }, { v: 'C', l: 'Excel (C)' }], '', 'Semua engine') + '</select>' +
        '<span class="text-body-sm text-on-surface-variant mr-auto" data-n></span>' + (tulis ? '<button class="btn btn-primary" data-unggah>' + ic('upload_file', '!text-[18px]') + ' Unggah template</button>' : '') + '</div><div class="card !p-2 lg:!p-3" data-tbl></div>';
      function gambar() {
        var q = $('[data-q]', host).value.toLowerCase(), st = $('[data-st]', host).value, en = $('[data-en]', host).value;
        var rows = items.filter(function (t) { return (!q || (t.nama + ' ' + (t.kodePustaka || '')).toLowerCase().indexOf(q) >= 0) && (!st || t.aktif === st) && (!en || t.engine === en); });
        $('[data-n]', host).textContent = rows.length + ' dari ' + items.length + ' template';
        var tb = $('[data-tbl]', host);
        if (!rows.length) { tb.innerHTML = UI.kosong('content_copy', items.length ? 'Tidak ada yang cocok' : 'Belum ada template', items.length ? 'Ubah filter atau kata kunci.' : 'Unggah template pertama, atau muat 41 template bawaan dari tab Pustaka.'); return; }
        tb.innerHTML = UI.tabel([
          { l: 'Template', f: function (t) { return '<a class="text-primary font-semibold wrapit" href="#/template/' + encodeURIComponent(t.id) + '">' + esc(t.nama) + '</a>' + (t.kodePustaka ? '<div class="text-body-sm text-on-surface-variant">' + esc(t.kodePustaka) + '</div>' : ''); } },
          { l: 'Jenis', f: function (t) { return esc(jenis[t.idJenis] || t.idJenis || '–'); }, cls: 'wrapit' },
          { l: 'Engine', f: function (t) { return '<span class="badge b-info">' + esc(ENGINE_PENDEK[t.engine] || t.engine) + '</span>'; } },
          { l: 'Kertas', f: function (t) { return esc(t.kertas); } },
          { l: 'Penanda', f: function (t) { return t.jumlahBidang + ' isian · ' + t.jumlahSlot + ' TTD' + (t.memakaiQR ? ' · QR' : ''); } },
          { l: 'Keamanan', f: function (t) { return UI.badge(t.klasifikasi); } },
          { l: 'Fidelitas', f: function (t) { return TPL.bFid(t.fidelity) + (t.skor !== '' && t.skor !== undefined && t.skor !== null ? '<div class="text-body-sm text-on-surface-variant mt-0.5">' + esc(String(t.skor)) + '%</div>' : ''); } },
          { l: 'Status', f: function (t) { return TPL.bAktif(t.aktif); } },
          { l: 'Aksi', f: function (t) { return '<a class="btn btn-soft btn-sm" href="#/template/' + encodeURIComponent(t.id) + '">Kelola</a>'; } }
        ], rows);
      }
      gambar();
      $$('[data-q],[data-st],[data-en]', host).forEach(function (i) { i.addEventListener('input', U.debounce(gambar, 120)); });
      var u = $('[data-unggah]', host); if (u) u.addEventListener('click', function () { modalUnggah(function () { SKD.invalidasi('templatList'); }); });
    }).catch(function (e) { if (!ctx.masihAktif()) return; host.innerHTML = UI.galat(e.message, 'tl'); UI.pasangCoba(host, function () { host.innerHTML = UI.skel(5, 56); tabDaftar(host, ctx); }); });
  }

  /* ================= PUSTAKA (41 template bawaan) ================= */
  function tabPustaka(host, ctx) {
    var tulis = SKD.can('template.write');
    function muat() {
      SKD.api('pustakaStatus', {}).then(function (d) {
        if (!ctx.masihAktif()) return;
        var sisa = d.total - d.terpasang;
        host.innerHTML = '<div class="grid sm:grid-cols-3 gap-3 mb-4">' +
          [['Total di registri', d.total, 'library_books'], ['Berkas ditemukan di Drive', d.berkasAda, 'folder_open'], ['Sudah terpasang', d.terpasang, 'task_alt']].map(function (x) { return '<div class="card flex items-center gap-3"><span class="w-11 h-11 rounded-xl bg-primary-fixed text-primary grid place-items-center">' + ic(x[2]) + '</span><div><p class="text-headline-sm">' + x[1] + '</p><p class="text-body-sm text-on-surface-variant">' + esc(x[0]) + '</p></div></div>'; }).join('') + '</div>' +
          '<div class="card mb-4"><p class="text-body-md">Letakkan berkas bawaan (nama diawali kode, mis. <span class="font-mono">T01_…docx</span>) di folder <strong>' + esc(d.folder) + '</strong> pada Google Drive, lalu tekan muat. Proses aman diulang: template yang sudah terpasang dilewati, dan pemuatan dilanjutkan otomatis oleh pemicu bila belum selesai dalam satu putaran.</p>' +
          (tulis ? '<div class="flex flex-col sm:flex-row sm:flex-wrap gap-2 mt-3"><button class="btn btn-primary !h-auto py-2 !whitespace-normal" data-muat' + (sisa === 0 ? ' disabled' : '') + '>' + ic('download', '!text-[18px]') + ' Muat template bawaan' + (sisa ? ' (' + sisa + ' tersisa)' : '') + '</button><button class="btn btn-soft !h-auto py-2 !whitespace-normal" data-aktifkan>' + ic('verified', '!text-[18px]') + ' Setujui dan aktifkan yang lulus otomatis</button></div><div class="mt-3" data-lap aria-live="polite"></div>' : '') +
          (d.dibuang && d.dibuang.length ? '<details class="mt-3"><summary class="text-label-lg cursor-pointer">Template yang sengaja dibuang dari registri (' + d.dibuang.length + ')</summary><ul class="text-body-sm text-on-surface-variant mt-2 list-disc pl-5">' + d.dibuang.map(function (x) { return '<li class="wrapit">' + esc(typeof x === 'string' ? x : (x.kode || '') + (x.alasan ? ' — ' + x.alasan : '')) + '</li>'; }).join('') + '</ul></details>' : '') + '</div>' +
          '<div class="card !p-2 lg:!p-3" data-tbl></div>';
        $('[data-tbl]', host).innerHTML = UI.tabel([
          { l: 'Kode', f: function (r) { return '<span class="font-mono text-body-sm wrapit">' + esc(r.kode) + '</span>'; } },
          { l: 'Nama', f: function (r) { return (r.idTemplate ? '<a class="text-primary font-semibold wrapit" href="#/template/' + encodeURIComponent(r.idTemplate) + '">' + esc(r.nama) + '</a>' : '<span class="wrapit">' + esc(r.nama) + '</span>') + (r.rahasia ? ' <span class="badge b-err">Rahasia</span>' : ''); } },
          { l: 'Format', f: function (r) { return esc(String(r.format).toUpperCase()); } },
          { l: 'Berkas', f: function (r) { return r.berkasAda ? '<span class="badge b-ok">Ada</span>' : (r.terpasang ? '–' : '<span class="badge b-warn">Belum ada</span>'); } },
          { l: 'Terpasang', f: function (r) { return r.terpasang ? '<span class="badge b-ok">Ya</span>' : '<span class="badge b-mute">Belum</span>'; } },
          { l: 'Fidelitas', f: function (r) { return r.terpasang ? TPL.bFid(r.fidelity) : '–'; } },
          { l: 'Status', f: function (r) { return r.terpasang ? TPL.bAktif(r.aktif) : '–'; } }
        ], d.items);
        var bm = $('[data-muat]', host), ba = $('[data-aktifkan]', host);
        if (bm) bm.addEventListener('click', function () { jalankan(false, bm); });
        if (ba) ba.addEventListener('click', function () {
          SKD.konfirmasi('Aktifkan template yang lulus otomatis?', 'Template Pustaka yang skor fidelitasnya sudah mencapai ambang akan ditandai terverifikasi dan langsung aktif. Template yang perlu tinjauan tidak disentuh. Ini keputusan Anda sebagai Superadmin dan tercatat di Audit Log.', 'Ya, aktifkan', false).then(function (ya) { if (ya) jalankan(true, ba); });
        });
      }).catch(function (e) { if (!ctx.masihAktif()) return; host.innerHTML = UI.galat(e.message, 'pu'); UI.pasangCoba(host, function () { host.innerHTML = UI.skel(5, 56); muat(); }); });
    }
    function jalankan(aktifkan, tombol) {
      var lap = $('[data-lap]', host), pulih = sibuk(tombol, 'Memproses…'), total = { dimuat: 0, gagal: [], hilang: [], diaktifkan: 0 }, putaran = 0;
      $$('[data-muat],[data-aktifkan]', host).forEach(function (b) { b.disabled = true; });
      function tulisLap(teks) { lap.innerHTML = '<p class="text-body-sm text-on-surface-variant">' + esc(teks) + '</p>'; }
      function satu() {
        putaran++; tulisLap('Putaran ' + putaran + ': memasang template… (bisa beberapa menit, jangan tutup halaman)');
        return SKD.api('pustakaMuat', { aktifkanLulus: !!aktifkan }, { timeout: 330000 }).then(function (r) {
          total.dimuat += r.dimuat; total.gagal = total.gagal.concat(r.gagal || []); total.hilang = r.daftarHilang || []; total.diaktifkan += r.diaktifkan || 0;
          if (!r.selesai && r.dimuat > 0 && putaran < 12) return satu();
          return r;
        });
      }
      satu().then(function (r) {
        SKD.invalidasi('templatList'); SKD.invalidasi('pustakaStatus'); pulih();
        var h = '<div class="rounded-xl bg-surface-container-low p-3"><p class="text-label-lg">Selesai</p><ul class="text-body-sm text-on-surface-variant mt-1 list-disc pl-5"><li>' + total.dimuat + ' template baru terpasang</li>' + (aktifkan ? '<li>' + total.diaktifkan + ' template diaktifkan</li>' : '') +
          (total.hilang.length ? '<li>' + total.hilang.length + ' berkas belum ada di folder Pustaka</li>' : '') + (r && !r.selesai ? '<li>Sisa ' + r.sisa + ' template akan dilanjutkan otomatis oleh pemicu</li>' : '') + '</ul>' +
          (total.gagal.length ? '<p class="text-label-lg text-error mt-2">Gagal (' + total.gagal.length + ')</p><ul class="text-body-sm list-disc pl-5">' + total.gagal.map(function (g) { return '<li class="wrapit">' + esc(g.kode) + ': ' + esc(g.galat) + '</li>'; }).join('') + '</ul>' : '') + '</div>';
        muat(); setTimeout(function () { var l = $('[data-lap]', host); if (l) l.innerHTML = h; }, 400);
      }).catch(function (e) { pulih(); $$('[data-muat],[data-aktifkan]', host).forEach(function (b) { b.disabled = false; }); SKD.galat(e); });
    }
    muat();
  }

  SKD.rute('/template', function (ctx) {
    SKD.app(ctx, 'Cloner & Template', function (el) {
      var aktif = ctx.q.tab === 'pustaka' ? 'pustaka' : 'daftar';
      el.innerHTML = '<div class="mb-2"><h1 class="text-headline-lg">Cloner &amp; Template</h1><p class="text-body-sm text-on-surface-variant">Ubah dokumen Word, Excel, atau PDF menjadi template surat yang siap dipakai. Template baru aktif setelah lolos Gerbang Fidelitas.</p></div>' +
        tabBar('/template', '', [{ id: 'daftar', l: 'Template' }, { id: 'pustaka', l: 'Pustaka bawaan' }], aktif) + '<div data-tab>' + UI.skel(5, 56) + '</div>';
      var host = $('[data-tab]', el);
      if (aktif === 'pustaka') tabPustaka(host, ctx); else tabDaftar(host, ctx);
    });
  }, { login: true, izin: 'template.read' });

  /* ================= DETAIL ================= */
  function fakta(label, nilai) { return '<div><dt class="text-label-sm text-on-surface-variant">' + esc(label) + '</dt><dd class="text-body-md wrapit">' + nilai + '</dd></div>'; }

  function tabRingkas(host, d, ctx, muat) {
    var t = d.templat, tulis = SKD.can('template.write'), cat = t.catatan || {}, fa = cat.fontAudit, jenis = jenisPeta();
    var bisaAktif = t.fidelity === 'Terverifikasi' && t.aktif !== 'Menunggu keputusan' && t.aktif !== 'Dibuang';
    host.innerHTML = '<div class="grid grid-cols-1 lg:grid-cols-3 gap-4"><section class="card min-w-0 lg:col-span-2"><h2 class="text-headline-sm mb-3">Informasi template</h2><dl class="grid sm:grid-cols-2 gap-3">' +
      fakta('Nama', esc(t.nama)) + fakta('Jenis surat', esc(jenis[t.idJenis] || t.idJenis || '–')) + fakta('Engine', esc(ENGINE[t.engine] || t.engine)) + fakta('Format asal', esc(String(t.format).toUpperCase())) +
      fakta('Kertas', esc(t.kertas)) + fakta('Versi', 'v' + esc(String(t.versi))) + fakta('Klasifikasi keamanan bawaan', UI.badge(t.klasifikasi)) + fakta('Kop surat', t.kopMode === 'DINAMIS' ? 'Dinamis (dari Master Data)' : 'Tertanam di dokumen') +
      fakta('Penanda', t.jumlahBidang + ' isian · ' + t.jumlahSlot + ' penanda tangan' + (t.memakaiQR ? ' · memakai QR' : '')) + fakta('Kode Pustaka', esc(t.kodePustaka || '–')) +
      fakta('Skor fidelitas', t.skor !== '' && t.skor !== undefined && t.skor !== null ? esc(String(t.skor)) + '%' : '–') + fakta('Diverifikasi oleh', esc(t.diverifikasiOleh || '–')) +
      fakta('Diperbarui', t.diperbarui ? esc(U.tglWaktu(t.diperbarui)) : '–') + fakta('Antrean proses', d.antrean ? d.antrean + ' berjalan' : 'Tidak ada') + '</dl></section>' +
      '<section class="card min-w-0"><h2 class="text-headline-sm mb-3">Tindakan</h2><div class="grid gap-2">' +
        '<button class="btn btn-soft" data-pra>' + ic('visibility', '!text-[18px]') + ' Pratinjau hasil uji</button>' +
        '<button class="btn btn-soft" data-asli>' + ic('download', '!text-[18px]') + ' Unduh berkas asli</button>' +
        (tulis ? (t.aktif === 'Aktif' ? '<button class="btn btn-danger" data-off>' + ic('block', '!text-[18px]') + ' Nonaktifkan</button>'
          : '<button class="btn btn-primary" data-on' + (bisaAktif ? '' : ' disabled') + '>' + ic('check_circle', '!text-[18px]') + ' Aktifkan template</button>' + (bisaAktif ? '' : '<p class="text-body-sm text-on-surface-variant">' + (t.aktif === 'Menunggu keputusan' ? 'Selesaikan keputusan format kembar dulu (tab Format kembar).' : 'Aktifkan setelah lolos Gerbang Fidelitas dan disetujui secara visual (tab Gerbang Fidelitas).') + '</p>')) : '') +
      '</div></section></div>' +
      (fa ? '<section class="card mt-4"><h2 class="text-headline-sm mb-2">Audit font</h2><p class="text-body-md">' + esc(fa.catatan || '') + '</p>' + (fa.dipakai && fa.dipakai.length ? '<p class="text-body-sm text-on-surface-variant mt-1">Font dipakai: ' + fa.dipakai.map(esc).join(', ') + '</p>' : '') + '</section>' : '') +
      (cat.pustaka ? '<section class="card mt-4"><h2 class="text-headline-sm mb-2">Hasil uji bawaan Pustaka</h2><p class="text-body-md">Halaman asli ' + esc(String(cat.pustaka.halamanAsli)) + ' · halaman template ' + esc(String(cat.pustaka.halamanTemplat)) + ' · skor uji luring ' + esc(String(cat.pustaka.skorOffline)) + '%' + (cat.pustaka.catatan ? ' — ' + esc(cat.pustaka.catatan) : '') + '</p></section>' : '') +
      '<section class="card mt-4"><h2 class="text-headline-sm mb-2">Riwayat</h2>' + (d.log.length ? '<ul>' + d.log.slice().reverse().map(function (r) {
        return '<li class="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 border-b border-outline-variant/40 last:border-0"><span class="badge b-info">' + esc(r.tahap) + '</span><span class="text-body-sm text-on-surface-variant">' + esc(U.tglWaktu(r.waktu)) + '</span>' +
          (r.skor !== '' && r.skor !== undefined ? '<span class="text-body-sm">skor ' + esc(String(r.skor)) + '%</span>' : '') + (r.halamanAsli ? '<span class="text-body-sm">halaman ' + esc(String(r.halamanAsli)) + (r.halamanHasil ? ' → ' + esc(String(r.halamanHasil)) : '') + '</span>' : '') + (r.oleh ? '<span class="text-body-sm wrapit">oleh ' + esc(r.oleh) + '</span>' : '') + '</li>';
      }).join('') + '</ul>' : '<p class="text-body-sm text-on-surface-variant">Belum ada riwayat.</p>') + '</section>';
    $('[data-pra]', host).addEventListener('click', function () { TPL.pratinjauUji(t); });
    $('[data-asli]', host).addEventListener('click', function (ev) {
      var b = ev.currentTarget, pulih = sibuk(b, 'Mengunduh…');
      SKD.api('berkasAsli', { idTemplate: t.id, tipe: 'asli' }, { timeout: 90000 }).then(function (r) { U.unduh(r.nama, r.mime, U.b64ToBytes(r.b64)); pulih(); }, function (e) { pulih(); SKD.galat(e); });
    });
    function ganti(aktif) {
      var p = aktif ? Promise.resolve(true) : SKD.konfirmasi('Nonaktifkan template?', 'Template tidak muncul lagi saat membuat surat. Surat yang sudah dibuat tidak terpengaruh.', 'Ya, nonaktifkan', true);
      p.then(function (ya) { if (!ya) return; SKD.api('templatAktif', { idTemplate: t.id, aktif: aktif }).then(function () { SKD.toast(aktif ? 'Template aktif.' : 'Template dinonaktifkan.', 'ok'); SKD.invalidasi('templatList'); return SKD.refreshBoot(); }).then(muat, SKD.galat); });
    }
    var on = $('[data-on]', host), off = $('[data-off]', host);
    if (on) on.addEventListener('click', function () { ganti(true); });
    if (off) off.addEventListener('click', function () { ganti(false); });
  }

  TPL.pratinjauUji = function (t) {
    var m = SKD.modal({ judul: 'Pratinjau hasil uji', lebar: 'sm:max-w-3xl', isi: '<p class="text-body-sm text-on-surface-variant mb-3">Template dirender ke PDF apa adanya. Penanda <span class="font-mono">{{…}}</span> tampil sebagai teks karena belum diisi.</p><div data-pdf>' + UI.skel(1, 320) + '</div>' });
    SKD.api('templatUji', { idTemplate: t.id }, { timeout: 150000 }).then(function (r) {
      $('[data-pdf]', m.isi).setAttribute('data-halaman', r.halaman);
      return SKD.pdf.tampil($('[data-pdf]', m.isi), U.b64ToBytes(r.pdfB64), { maks: 720 });
    }).catch(function (e) { $('[data-pdf]', m.isi).innerHTML = UI.galat(e.message, 'uji'); });
  };

  /* ---------- Penanda (tag) ---------- */
  function barisBidang(b, baru, B) {
    var daftar = b.tipe === 'daftar';
    return '<div class="card !p-3 grid gap-2 md:grid-cols-12 items-start" data-bd="' + esc(b.kunci) + '"' + (baru ? ' data-baru="1"' : '') + '>' +
      '<div class="md:col-span-3"><label class="lbl">Penanda</label>' + (baru ? '<input class="field font-mono" data-f="kunci" placeholder="NAMA_KUNCI" maxlength="41" pattern="[A-Z][A-Z0-9_]{0,40}" value="' + esc(b.kunci) + '">' : '<p class="font-mono text-body-sm wrapit py-2">{{' + esc(b.kunci) + '}}</p>') + (b.kategori ? '<span class="badge b-mute">' + esc(b.kategori) + '</span>' : '') + '</div>' +
      '<div class="md:col-span-4"><label class="lbl">Label di formulir</label><input class="field" data-f="label" maxlength="80" value="' + esc(b.label || '') + '"></div>' +
      '<div class="md:col-span-3"><label class="lbl">Jenis isian</label><select class="field" data-f="tipe"' + (daftar ? ' disabled' : '') + '>' + (daftar ? '<option value="daftar" selected>Tabel berulang</option>' : opsi(TIPE, b.tipe || 'teks')) + '</select></div>' +
      '<div class="md:col-span-2 flex items-center gap-2 md:pt-7"><label class="flex items-center gap-2 text-body-md"><input type="checkbox" data-f="wajib" class="w-5 h-5 accent-[rgb(var(--primary))]"' + (b.wajib ? ' checked' : '') + '> Wajib</label></div>' +
      '<div class="md:col-span-12' + ((b.tipe || 'teks') === 'pilihan' ? '' : ' hidden') + '" data-opsi><label class="lbl">Pilihan (satu per baris)</label><textarea class="field" rows="3" data-f="opsi">' + esc((b.opsi || []).join('\n')) + '</textarea></div>' +
      (daftar && b.kolom && b.kolom.length ? '<div class="md:col-span-12 text-body-sm text-on-surface-variant">Kolom: ' + b.kolom.map(function (k) { return esc(k.label || k.kunci); }).join(', ') + '</div>' : '') + '</div>';
  }

  function tabTag(host, d, ctx, muat) {
    var t = d.templat, sk = t.skema || { bidang: [], slot: [] }, tulis = SKD.can('template.write'), B = t.engine === 'B';
    var aiOk = !B && tulis && SKD.state.boot && SKD.state.boot.konfig && String(SKD.state.boot.konfig.AI_AKTIF) === 'true' && ['Rahasia', 'Sangat Rahasia'].indexOf(t.klasifikasi) < 0;
    host.innerHTML = '<div class="rounded-xl bg-surface-container-low p-3 mb-4 text-body-sm text-on-surface-variant">' + ic('info', '!text-[18px] align-middle') + ' ' +
      (B ? 'Template PDF tidak memiliki penanda di dalam berkasnya. Daftarkan isian di sini, lalu letakkan kotaknya di tab Koordinat.' : 'Penanda dibaca dari tulisan <span class="font-mono">{{KUNCI}}</span> di dokumen. Untuk menambah atau menghapus penanda, ubah dokumen lalu unggah ulang atau tekan Pindai ulang.') +
      ' Menyimpan perubahan membuat versi baru dan mengulang Gerbang Fidelitas.</div>' +
      (tulis ? '<div class="flex flex-wrap gap-2 mb-4">' + (B ? '<button class="btn btn-soft" data-tambah>' + ic('add', '!text-[18px]') + ' Tambah isian</button>' : '<button class="btn btn-soft" data-pindai>' + ic('refresh', '!text-[18px]') + ' Pindai ulang dari berkas</button>') +
        (aiOk ? '<button class="btn btn-soft" data-ai>' + ic('auto_awesome', '!text-[18px]') + ' Saran AI</button>' : '') + '</div>' : '') +
      '<h2 class="text-headline-sm mb-2">Isian formulir</h2><div class="grid gap-2 mb-5" data-bidang>' + (sk.bidang.length ? sk.bidang.map(function (b) { return barisBidang(b, false, B); }).join('') : '<p class="text-body-sm text-on-surface-variant">Belum ada isian.</p>') + '</div>' +
      '<h2 class="text-headline-sm mb-2">Penanda tangan</h2><div class="grid gap-2 mb-5" data-slot>' + (sk.slot.length ? sk.slot.map(function (s) { return barisSlot(s); }).join('') : '<p class="text-body-sm text-on-surface-variant">Template ini belum memakai penanda tangan.</p>') + '</div>' +
      (B && tulis ? '<div class="flex flex-wrap items-center gap-3 mb-5"><button class="btn btn-soft btn-sm" data-slot-tambah>' + ic('add', '!text-[18px]') + ' Tambah penanda tangan</button><label class="flex items-center gap-2 text-body-md"><input type="checkbox" data-qr class="w-5 h-5 accent-[rgb(var(--primary))]"' + (sk.memakaiQR ? ' checked' : '') + '> Cetak kode QR verifikasi</label></div>' : (sk.memakaiQR ? '<p class="text-body-sm text-on-surface-variant mb-5">' + ic('qr_code_2', '!text-[18px] align-middle') + ' Template ini memakai kode QR verifikasi.</p>' : '')) +
      (tulis ? '<div class="flex justify-end"><button class="btn btn-primary" data-simpan>' + ic('save', '!text-[18px]') + ' Simpan penanda</button></div>' : '');
    function pasangOpsi(scope) { $$('[data-f=tipe]', scope).forEach(function (s) { s.addEventListener('change', function () { var o = $('[data-opsi]', s.closest('[data-bd]')); if (o) o.classList.toggle('hidden', s.value !== 'pilihan'); }); }); }
    pasangOpsi(host);
    if (!tulis) { $$('input,select,textarea', host).forEach(function (i) { i.disabled = true; }); return; }

    var pind = $('[data-pindai]', host);
    if (pind) pind.addEventListener('click', function () {
      SKD.konfirmasi('Pindai ulang penanda?', 'Dokumen dibaca lagi dan daftar isian disusun ulang. Label dan jenis yang sudah Anda ubah dipertahankan untuk penanda yang masih ada.', 'Pindai', false).then(function (ya) {
        if (!ya) return;
        var pulih = sibuk(pind, 'Memindai…');
        SKD.api('klonTag', { idTemplate: t.id, pindaiUlang: true }, { timeout: 120000 }).then(function (r) {
          pulih(); SKD.toast('Dipindai. Versi ' + r.versi + (r.hilang.length ? '. Penanda yang tidak ada lagi: ' + r.hilang.join(', ') : '.'), r.hilang.length ? 'info' : 'ok'); SKD.invalidasi('templatList'); muat();
        }, function (e) { pulih(); SKD.galat(e); });
      });
    });
    var tb = $('[data-tambah]', host);
    if (tb) tb.addEventListener('click', function () {
      var wadah = $('[data-bidang]', host); if (!$('[data-bd]', wadah)) wadah.innerHTML = '';
      var tmp = document.createElement('div'); tmp.innerHTML = barisBidang({ kunci: '', label: '', tipe: 'teks', wajib: false, opsi: [] }, true, true);
      var el = tmp.firstChild; wadah.appendChild(el); pasangOpsi(el); $('[data-f=kunci]', el).focus();
    });
    var st = $('[data-slot-tambah]', host);
    if (st) st.addEventListener('click', function () {
      var wadah = $('[data-slot]', host), ada = $$('[data-sl]', wadah).map(function (x) { return Number(x.getAttribute('data-sl')); }), no = 1;
      while (ada.indexOf(no) >= 0) no++;
      if (no > 5) { SKD.toast('Maksimal 5 penanda tangan.', 'err'); return; }
      if (!ada.length) wadah.innerHTML = '';
      var tmp = document.createElement('div'); tmp.innerHTML = barisSlot({ slot: no, label: 'Penanda Tangan ' + no, wajibSetuju: true, penanda: [] }); wadah.appendChild(tmp.firstChild);
    });
    var ai = $('[data-ai]', host);
    if (ai) ai.addEventListener('click', function () {
      var pulih = sibuk(ai, 'Meminta saran…');
      SKD.api('klonAI', { idTemplate: t.id }, { timeout: 90000 }).then(function (r) {
        pulih(); var s = r.saran || {}, lab = s.label || {}, kunci = Object.keys(lab);
        var m = SKD.modal({ judul: 'Saran AI', lebar: 'sm:max-w-xl', isi: '<p class="text-body-sm text-on-surface-variant mb-3">' + esc(r.catatan || '') + ' Data pribadi di dalam dokumen disamarkan sebelum dikirim.</p>' +
          '<dl class="grid gap-2 mb-3">' + fakta('Jenis surat yang disarankan', esc(s.jenis || '–')) + fakta('Kode klasifikasi arsip yang disarankan', esc(s.klasifikasi || '–')) + '</dl>' +
          (kunci.length ? '<table class="w-full text-body-sm mb-3"><thead><tr><th class="text-left py-1">Penanda</th><th class="text-left py-1">Label yang disarankan</th></tr></thead><tbody>' + kunci.map(function (k) { return '<tr class="border-t border-outline-variant/40"><td class="py-1 font-mono wrapit">' + esc(k) + '</td><td class="py-1 wrapit">' + esc(lab[k]) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="text-body-sm mb-3">Tidak ada saran label.</p>') +
          '<div class="flex justify-end gap-2"><button class="btn btn-ghost" data-tutup>Tutup</button>' + (kunci.length ? '<button class="btn btn-primary" data-terap>Isi label ke formulir</button>' : '') + '</div>' });
        var tr = $('[data-terap]', m.isi);
        if (tr) tr.addEventListener('click', function () {
          var n = 0; kunci.forEach(function (k) { var row = $('[data-bd="' + k.replace(/"/g, '') + '"] [data-f=label]', host); if (row) { row.value = String(lab[k]).slice(0, 80); n++; } });
          SKD.tutupModal(); SKD.toast(n + ' label diisi. Periksa lalu tekan Simpan penanda.', 'info');
        });
      }, function (e) { pulih(); SKD.galat(e); });
    });
    $('[data-simpan]', host).addEventListener('click', function (ev) {
      var b = ev.currentTarget, bidang = [], slot = [], galat = '';
      $$('[data-bd]', host).forEach(function (r) {
        var baru = r.getAttribute('data-baru') === '1', kunci = baru ? ($('[data-f=kunci]', r).value || '').trim().toUpperCase() : r.getAttribute('data-bd');
        if (baru && !kunci) return;
        if (baru && !/^[A-Z][A-Z0-9_]{0,40}$/.test(kunci)) { galat = 'Penanda “' + kunci + '” tidak valid. Pakai huruf besar, angka, dan garis bawah, diawali huruf.'; return; }
        if (baru && $$('[data-bd="' + kunci + '"]', host).length) { galat = 'Penanda ' + kunci + ' sudah ada.'; return; }
        var tipe = $('[data-f=tipe]', r).value, o = { kunci: kunci, label: ($('[data-f=label]', r).value || '').trim(), tipe: tipe, wajib: $('[data-f=wajib]', r).checked };
        if (tipe === 'pilihan') { o.opsi = ($('[data-f=opsi]', r).value || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); if (!o.opsi.length) galat = 'Isian pilihan “' + kunci + '” perlu minimal satu pilihan.'; }
        bidang.push(o);
      });
      $$('[data-sl]', host).forEach(function (r) { slot.push({ slot: Number(r.getAttribute('data-sl')), label: ($('[data-f=label]', r).value || '').trim(), wajibSetuju: $('[data-f=wajib]', r).checked }); });
      if (galat) { SKD.toast(galat, 'err'); return; }
      var data = { idTemplate: t.id, bidang: bidang, slot: slot };
      if (B) data.memakaiQR = $('[data-qr]', host) ? $('[data-qr]', host).checked : !!sk.memakaiQR;
      var pulih = sibuk(b, 'Menyimpan…');
      SKD.api('klonTag', data).then(function (r) { pulih(); SKD.toast('Tersimpan sebagai versi ' + r.versi + '. Jalankan Gerbang Fidelitas ulang.', 'ok'); SKD.invalidasi('templatList'); muat(); }, function (e) { pulih(); SKD.galat(e); });
    });
  }
  function barisSlot(s) {
    return '<div class="card !p-3 grid gap-2 md:grid-cols-12 items-end" data-sl="' + esc(String(s.slot)) + '"><div class="md:col-span-2"><p class="text-label-lg py-2">Slot ' + esc(String(s.slot)) + '</p></div>' +
      '<div class="md:col-span-6"><label class="lbl">Label</label><input class="field" data-f="label" maxlength="60" value="' + esc(s.label || '') + '"></div>' +
      '<div class="md:col-span-4"><label class="flex items-center gap-2 text-body-md py-2"><input type="checkbox" data-f="wajib" class="w-5 h-5 accent-[rgb(var(--primary))]"' + (s.wajibSetuju !== false ? ' checked' : '') + '> Wajib menyetujui</label></div>' +
      (s.penanda && s.penanda.length ? '<div class="md:col-span-12 text-body-sm text-on-surface-variant">Penanda terbaca: ' + s.penanda.map(esc).join(', ') + '</div>' : '') + '</div>';
  }

  /* ---------- Format kembar ---------- */
  function tabKembar(host, d, ctx, muat) {
    var t = d.templat, tulis = SKD.can('template.write');
    if (!t.duplikatDari) { host.innerHTML = UI.kosong('compare', 'Tidak ada format kembar', 'Template ini tidak terdeteksi mirip dengan template lain.'); return; }
    host.innerHTML = UI.skel(3, 120);
    SKD.api('templatGet', { idTemplate: t.duplikatDari }).then(function (lama) {
      if (!ctx.masihAktif()) return;
      var kb = (t.skema.bidang || []).map(function (b) { return b.kunci; }), kl = (lama.skema.bidang || []).map(function (b) { return b.kunci; });
      var sama = kb.filter(function (k) { return kl.indexOf(k) >= 0; }), hanyaB = kb.filter(function (k) { return kl.indexOf(k) < 0; }), hanyaL = kl.filter(function (k) { return kb.indexOf(k) < 0; });
      var uni = sama.length + hanyaB.length + hanyaL.length, mirip = uni ? Math.round(sama.length / uni * 100) : 100;
      function kolom(judul, x, tanda, khusus) {
        return '<section class="card"><h2 class="text-headline-sm mb-1">' + esc(judul) + '</h2><p class="text-body-sm text-on-surface-variant wrapit mb-3">' + esc(x.nama) + '</p><dl class="grid grid-cols-2 gap-3 mb-3">' +
          fakta('Engine', esc(ENGINE_PENDEK[x.engine] || x.engine)) + fakta('Kertas', esc(x.kertas)) + fakta('Isian', String(x.jumlahBidang)) + fakta('Penanda tangan', String(x.jumlahSlot)) + fakta('Format asal', esc(String(x.format).toUpperCase())) + fakta('Status', TPL.bAktif(x.aktif)) + '</dl>' +
          '<p class="text-label-lg mb-1">Penanda</p><div class="flex flex-wrap gap-1.5">' + (x.skema.bidang || []).map(function (b) {
            var uniq = khusus.indexOf(b.kunci) >= 0; return '<span class="badge ' + (uniq ? 'b-warn' : 'b-mute') + ' font-mono" title="' + (uniq ? 'Hanya ada di template ini' : 'Ada di kedua template') + '">' + esc(b.kunci) + '</span>';
          }).join('') + ((x.skema.bidang || []).length ? '' : '<span class="text-body-sm text-on-surface-variant">Tidak ada.</span>') + '</div>' + (tanda || '') + '</section>';
      }
      host.innerHTML = '<div class="rounded-xl bg-surface-container-low p-3 mb-4"><p class="text-label-lg">Kemiripan penanda: ' + mirip + '%</p><p class="text-body-sm text-on-surface-variant">Perbandingan memakai penanda dan atribut format, bukan isi teks mentah. Lencana kuning menandai penanda yang hanya ada di salah satu template.</p></div>' +
        '<div class="grid md:grid-cols-2 gap-4">' + kolom('Template baru', t, '', hanyaB) + kolom('Template yang sudah ada', lama, '', hanyaL) + '</div>' +
        (t.aktif === 'Menunggu keputusan' && tulis ? '<section class="card mt-4"><h2 class="text-headline-sm mb-3">Keputusan</h2><div class="grid sm:grid-cols-3 gap-2">' +
          '<button class="btn btn-danger" data-k="BUANG">' + ic('delete', '!text-[18px]') + ' Buang yang baru</button>' +
          '<button class="btn btn-soft" data-k="TETAP_KEDUANYA">' + ic('content_copy', '!text-[18px]') + ' Simpan keduanya</button>' +
          '<button class="btn btn-primary" data-k="GUNAKAN_BARU">' + ic('swap_horiz', '!text-[18px]') + ' Pakai yang baru</button></div>' +
          '<p class="text-body-sm text-on-surface-variant mt-3">“Pakai yang baru” menonaktifkan template lama, sedangkan surat yang sudah terbit tetap utuh. Template baru tetap harus lolos Gerbang Fidelitas sebelum aktif.</p></section>'
          : (t.aktif === 'Menunggu keputusan' ? '' : '<p class="text-body-sm text-on-surface-variant mt-4">Keputusan sudah diambil. Status template baru: ' + esc(t.aktif) + '.</p>'));
      var PESAN = { BUANG: ['Buang template baru?', 'Template baru dihapus dari daftar. Berkasnya tetap tersimpan di Drive.', 'Ya, buang', true], TETAP_KEDUANYA: ['Simpan keduanya?', 'Kedua template dipertahankan sebagai draf terpisah.', 'Simpan keduanya', false], GUNAKAN_BARU: ['Pakai template baru?', 'Template lama dinonaktifkan dan yang baru menjadi draf menunggu Gerbang Fidelitas.', 'Ya, pakai yang baru', true] };
      $$('[data-k]', host).forEach(function (b) {
        b.addEventListener('click', function () {
          var k = b.getAttribute('data-k'), p = PESAN[k];
          SKD.konfirmasi(p[0], p[1], p[2], p[3]).then(function (ya) {
            if (!ya) return;
            SKD.api('kembarKeputusan', { idTemplate: t.id, keputusan: k }).then(function () { SKD.toast('Keputusan disimpan.', 'ok'); SKD.invalidasi('templatList'); if (k === 'BUANG') SKD.pergi('/template'); else muat(); }, SKD.galat);
          });
        });
      });
    }).catch(function (e) { if (!ctx.masihAktif()) return; host.innerHTML = UI.galat(e.message, 'kb'); UI.pasangCoba(host, function () { tabKembar(host, d, ctx, muat); }); });
  }

  SKD.rute('/template/:id', function (ctx) {
    SKD.app(ctx, 'Template', function (el) {
      var id = decodeURIComponent(ctx.args[0]);
      el.innerHTML = '<div data-kepala>' + UI.skel(1, 60) + '</div><div data-tab>' + UI.skel(4, 90) + '</div>';
      function muat() {
        SKD.api('klonStatus', { idTemplate: id }).then(function (d) {
          if (!ctx.masihAktif()) return;
          var t = d.templat, tabs = [{ id: 'ringkas', l: 'Ringkasan' }, { id: 'tag', l: 'Penanda' }];
          if (t.engine === 'B') tabs.push({ id: 'koordinat', l: 'Koordinat' });
          tabs.push({ id: 'gerbang', l: 'Gerbang Fidelitas' });
          if (t.duplikatDari) tabs.push({ id: 'kembar', l: t.aktif === 'Menunggu keputusan' ? 'Format kembar •' : 'Format kembar' });
          var aktif = tabs.some(function (x) { return x.id === ctx.q.tab; }) ? ctx.q.tab : (t.aktif === 'Menunggu keputusan' ? 'kembar' : 'ringkas');
          $('[data-kepala]', el).innerHTML = '<a class="text-label-lg text-primary inline-flex items-center gap-1 mb-2" href="#/template">' + ic('arrow_back', '!text-[18px]') + ' Semua template</a>' +
            '<div class="flex flex-wrap items-center gap-2 mb-1"><h1 class="text-headline-lg wrapit">' + esc(t.nama) + '</h1></div><div class="flex flex-wrap items-center gap-2 mb-3"><span class="badge b-info">' + esc(ENGINE_PENDEK[t.engine]) + '</span>' + TPL.bAktif(t.aktif) + TPL.bFid(t.fidelity) + '<span class="text-body-sm text-on-surface-variant">v' + esc(String(t.versi)) + '</span></div>' +
            tabBar('/template', id, tabs, aktif);
          var host = $('[data-tab]', el); host.innerHTML = '';
          if (aktif === 'tag') tabTag(host, d, ctx, muat);
          else if (aktif === 'koordinat' && TPL.koordinat) TPL.koordinat(host, d, ctx, muat);
          else if (aktif === 'gerbang' && TPL.gerbang) TPL.gerbang(host, d, ctx, muat);
          else if (aktif === 'kembar') tabKembar(host, d, ctx, muat);
          else tabRingkas(host, d, ctx, muat);
        }).catch(function (e) { if (!ctx.masihAktif()) return; el.innerHTML = UI.galat(e.message, 'td'); UI.pasangCoba(el, function () { el.innerHTML = '<div data-kepala>' + UI.skel(1, 60) + '</div><div data-tab>' + UI.skel(4, 90) + '</div>'; muat(); }); });
      }
      muat();
    });
  }, { login: true, izin: 'template.read' });
})(window);
