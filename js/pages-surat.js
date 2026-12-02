/* Surat Kilat Digital v2.2 — Surat Keluar: daftar, formulir dinamis, pratinjau, detail, komposisi PDF */
(function (w) {
  'use strict';
  var SKD = w.SKD, esc = SKD.esc, ic = SKD.ic, $ = SKD.$, $$ = SKD.$$, U = SKD.util, UI = SKD.ui;
  var STATUS = ['Draf', 'Menunggu Persetujuan', 'Revisi', 'Disetujui', 'Diterbitkan', 'Terkirim', 'Dibatalkan'];
  var KLAS = ['Biasa', 'Terbatas', 'Rahasia', 'Sangat Rahasia'];
  function hariIni() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function opsi(arr, sel, kosong) { return (kosong !== undefined ? '<option value="">' + esc(kosong) + '</option>' : '') + arr.map(function (x) { var v = typeof x === 'object' ? x.v : x, l = typeof x === 'object' ? x.l : x; return '<option value="' + esc(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join(''); }
  function bolehUbah(r) { return (r.status === 'Draf' || r.status === 'Revisi') && String(r.pemohon).toLowerCase() === String(SKD.state.user.email).toLowerCase(); }

  /* ---------- komposisi PDF di peramban penyetuju ---------- */
  SKD.selesaikanKomposisi = function (idSurat, lampiran) {
    return SKD.api('suratKomposisi', { idSurat: idSurat }).then(function (d) {
      var mulai = d.engine === 'B' ? SKD.engineB.komposisi(d) : Promise.resolve(U.b64ToBytes(d.pdfB64));
      return mulai.then(function (bytes) {
        return (lampiran && lampiran.length ? SKD.engineB.gabung(bytes, lampiran) : Promise.resolve(bytes));
      });
    }).then(function (bytes) {
      if (bytes.length > 6.5 * 1024 * 1024) throw new Error('PDF hasil (' + (bytes.length / 1048576).toFixed(1) + ' MB) melebihi batas unggah 6,5 MB. Kecilkan lampiran.');
      return SKD.api('suratFinal', { idSurat: idSurat, pdfB64: U.bytesToB64(bytes) }, { timeout: 120000 });
    });
  };

  /* ---------- pratinjau ---------- */
  function pratinjau(idSurat) {
    var m = SKD.modal({ judul: 'Pratinjau surat', lebar: 'sm:max-w-3xl', tanpaFokus: true, isi: '<div data-pv class="min-h-[200px]">' + UI.skel(1, 300) + '</div><p class="text-body-sm text-on-surface-variant mt-2">Pratinjau memakai isian yang sudah disimpan. Nomor, QR, dan tanda tangan final muncul setelah persetujuan.</p>' });
    var host = $('[data-pv]', m.isi);
    function muat() {
      SKD.api('suratPreview', { idSurat: idSurat }, { timeout: 120000 }).then(function (d) {
        return (d.engine === 'B' ? SKD.engineB.komposisi({ pdfB64: d.pdfB64, koordinat: d.koordinat, isian: d.isian, slot: d.slot, nomor: d.nomor, skema: d.skema, tanggal: hariIni() }, { pratinjau: true }) : Promise.resolve(U.b64ToBytes(d.pdfB64)))
          .then(function (b) { return SKD.pdf.tampil(host, b, { maks: 720 }); });
      }).catch(function (e) {
        host.innerHTML = e.code === 'LOCKED' ? '<div class="text-center py-8"><p class="text-body-md mb-3">' + esc(e.message) + '</p><button class="btn btn-primary btn-sm" data-ulang>Coba Lagi</button></div>' : UI.galat(e.message, 'pv');
        UI.pasangCoba(host, muat); var u = $('[data-ulang]', host); if (u) u.addEventListener('click', function () { host.innerHTML = UI.skel(1, 300); setTimeout(muat, 1500); });
      });
    }
    muat();
  }
  SKD.pratinjauSurat = pratinjau;

  /* ================= DAFTAR ================= */
  SKD.rute('/surat', function (ctx) {
    SKD.app(ctx, 'Surat Keluar', function (el) {
      var q = ctx.q, page = parseInt(q.page, 10) || 1, size = 20;
      var jenis = (SKD.state.boot && SKD.state.boot.master && SKD.state.boot.master.jenis) || [];
      el.innerHTML = '<div class="flex flex-wrap items-center gap-3 mb-4"><div class="mr-auto"><h1 class="text-headline-lg">Surat Keluar</h1><p class="text-body-sm text-on-surface-variant">Daftar surat yang Anda berhak melihatnya.</p></div>' + (SKD.can('surat.buat') ? '<a class="btn btn-primary" href="#/surat/baru">' + ic('add') + ' Buat Surat</a>' : '') + '</div>' +
        '<form class="card !p-3 mb-4 grid sm:grid-cols-2 lg:grid-cols-5 gap-2" data-f><input class="field lg:col-span-2" name="q" placeholder="Cari nomor, perihal, tujuan…" value="' + esc(q.q || '') + '" aria-label="Cari" maxlength="100">' +
        '<select class="field" name="status" aria-label="Status">' + opsi(STATUS, q.status, 'Semua status') + '</select>' +
        '<select class="field" name="idJenis" aria-label="Jenis">' + opsi(jenis.map(function (j) { return { v: j.ID_Jenis, l: j.Nama_Jenis }; }), q.idJenis, 'Semua jenis') + '</select>' +
        '<button class="btn btn-soft">' + ic('search', '!text-[18px]') + ' Terapkan</button>' +
        '<div class="sm:col-span-1"><label class="lbl" for="dr">Dari tanggal</label><input id="dr" type="date" class="field" name="dari" value="' + esc(q.dari || '') + '"></div><div><label class="lbl" for="sp">Sampai</label><input id="sp" type="date" class="field" name="sampai" value="' + esc(q.sampai || '') + '"></div></form>' +
        '<div class="card !p-2 lg:!p-3" data-isi>' + UI.skel(5, 56) + '</div>';
      $('[data-f]', el).addEventListener('submit', function (ev) { ev.preventDefault(); var o = {}; $$('[name]', ev.target).forEach(function (i) { o[i.name] = i.value; }); SKD.pergi('/surat' + U.o2q(o)); });
      function muat() {
        var req = { page: page, size: size, q: q.q || '', status: q.status || '', idJenis: q.idJenis || '', dari: q.dari || '', sampai: q.sampai || '' };
        SKD.swr('suratList', req, function (d) {
          var h = $('[data-isi]', el); if (!h || !ctx.masihAktif()) return;
          if (!d.items.length) { h.innerHTML = UI.kosong('mail', 'Belum ada surat', 'Ubah filter atau buat surat baru.'); return; }
          h.innerHTML = UI.tabel([
            { l: 'Nomor', f: function (r) { return '<a class="text-primary font-semibold wrapit" href="#/surat/' + esc(r.id) + '">' + esc(r.nomor || '(belum bernomor)') + '</a><div class="text-label-sm text-on-surface-variant">' + esc(r.jenis) + '</div>'; } },
            { l: 'Perihal', klamp: true, f: function (r) { return r.tertutup ? '<span class="text-on-surface-variant italic">[Dirahasiakan]</span>' : esc(r.perihal); } },
            { l: 'Tujuan', f: function (r) { return esc(r.tujuan || '–'); }, cls: 'md:max-w-[200px] wrapit' },
            { l: 'Tanggal', f: function (r) { return U.tgl(r.tanggal, true); } },
            { l: 'Klasifikasi', f: function (r) { return UI.badge(r.klasifikasi); } },
            { l: 'Status', f: function (r) { return UI.badge(r.status) + (r.tte === 'TTE Tersertifikasi' ? '<div class="text-label-sm text-ok mt-0.5">TTE</div>' : ''); } }
          ], d.items) + UI.pager(d.total, d.page, d.size);
          UI.pasangPager(h, function (n) { var o = {}; Object.keys(q).forEach(function (k) { o[k] = q[k]; }); o.page = n; SKD.pergi('/surat' + U.o2q(o)); });
        }, { onError: function (e, ada) { if (!ada && ctx.masihAktif()) { $('[data-isi]', el).innerHTML = UI.galat(e.message, 'sl'); UI.pasangCoba(el, muat); } } });
      }
      muat();
    });
  }, { login: true, izin: 'surat.read' });

  /* ================= FORMULIR ================= */
  function inputIsian(b, v, id) {
    var wajib = b.wajib ? ' required' : '', req = b.wajib ? '<span class="text-error" aria-hidden="true"> *</span>' : '', lab = '<label class="lbl" for="' + id + '">' + esc(b.label) + req + '</label>', bantu = b.bantu ? '<p class="text-label-sm text-on-surface-variant mt-1">' + esc(b.bantu) + '</p>' : '';
    v = v === undefined || v === null ? '' : v;
    if (b.tipe === 'area') return '<div>' + lab + '<textarea id="' + id + '" class="field" rows="3" maxlength="2000" data-k="' + esc(b.kunci) + '"' + wajib + '>' + esc(v) + '</textarea>' + bantu + '</div>';
    if (b.tipe === 'naskah') return '<div class="md:col-span-2">' + lab + '<textarea id="' + id + '" class="field" rows="10" maxlength="20000" data-k="' + esc(b.kunci) + '"' + wajib + '>' + esc(v) + '</textarea>' + bantu + '</div>';
    if (b.tipe === 'tanggal') return '<div>' + lab + '<input id="' + id + '" type="date" class="field" data-k="' + esc(b.kunci) + '" value="' + esc(v) + '"' + wajib + '>' + bantu + '</div>';
    if (b.tipe === 'angka') return '<div>' + lab + '<input id="' + id + '" class="field" inputmode="decimal" maxlength="30" data-k="' + esc(b.kunci) + '" value="' + esc(v) + '"' + wajib + '>' + bantu + '</div>';
    if (b.tipe === 'pilihan') return '<div>' + lab + '<select id="' + id + '" class="field" data-k="' + esc(b.kunci) + '"' + wajib + '>' + opsi(b.opsi || [], v, '— pilih —') + '</select>' + bantu + '</div>';
    return '<div>' + lab + '<input id="' + id + '" class="field" maxlength="300" data-k="' + esc(b.kunci) + '" value="' + esc(v) + '"' + wajib + '>' + bantu + '</div>';
  }
  function tabelDaftar(b, rows, id) {
    var kol = b.kolom || [];
    function baris(r, i) { return '<tr data-r="' + i + '">' + kol.map(function (k) { return '<td class="p-1"><input class="field !h-9 !text-body-sm" aria-label="' + esc(k.label) + '" data-c="' + esc(k.kunci) + '" maxlength="500" value="' + esc(r && r[k.kunci]) + '"' + (k.tipe === 'tanggal' ? ' type="date"' : '') + '></td>'; }).join('') + '<td class="p-1"><button type="button" class="btn btn-ghost btn-sm !px-2" data-del aria-label="Hapus baris">' + ic('delete', '!text-[18px]') + '</button></td></tr>'; }
    return '<div class="md:col-span-2" data-daftar="' + esc(b.kunci) + '"><div class="lbl">' + esc(b.label) + (b.wajib ? '<span class="text-error"> *</span>' : '') + '</div><div class="overflow-x-auto rounded-xl bg-surface-container-low"><table class="w-full"><thead><tr>' + kol.map(function (k) { return '<th class="th">' + esc(k.label) + '</th>'; }).join('') + '<th></th></tr></thead><tbody>' + (rows && rows.length ? rows : [{}]).map(baris).join('') + '</tbody></table></div><button type="button" class="btn btn-soft btn-sm mt-2" data-add>' + ic('add', '!text-[18px]') + ' Tambah baris</button></div>';
  }

  function formSurat(el, ctx, tpl, awal) {
    awal = awal || {}; var boot = SKD.state.boot || { master: {} }, M = boot.master || {}, sk = tpl.skema || { bidang: [], slot: [] }, idSurat = awal.idSurat || '';
    var punyaPerihal = sk.bidang.some(function (b) { return b.kunci === 'PERIHAL'; }), punyaTujuan = sk.bidang.some(function (b) { return b.kunci === 'TUJUAN'; }), punyaTembusan = sk.bidang.some(function (b) { return b.kunci === 'TEMBUSAN'; });
    var klasMin = Math.max(0, KLAS.indexOf(tpl.klasifikasi || 'Biasa')), isian = awal.isian || {}, slotPil = {};
    (awal.slot || []).forEach(function (z) { slotPil[z.slot] = z.idPejabat; });
    sk.slot.forEach(function (z) { if (!slotPil[z.slot] && z.pejabatId) slotPil[z.slot] = z.pejabatId; });
    var kopList = (M.kop || []).map(function (k) { return { v: k.ID_Kop, l: k.Nama_Cabang || k.ID_Kop }; }), unitList = (M.unit || []).map(function (x) { return { v: x.ID_Unit, l: (x.Kode_Unit ? x.Kode_Unit + ' — ' : '') + x.Nama_Unit }; }), klasArsip = (M.klasifikasi || []).map(function (k) { return { v: k.Kode_Klasifikasi, l: k.Kode_Klasifikasi + ' — ' + k.Uraian }; }), pj = (M.pejabat || []).map(function (p) { return { v: p.ID_Pejabat, l: p.Nama + ' — ' + p.Jabatan }; });
    var h = '<div class="mb-4"><a class="text-label-md text-primary" href="#/surat">← Surat Keluar</a><h1 class="text-headline-lg mt-1">' + (idSurat ? 'Ubah Surat' : 'Surat Baru') + '</h1><p class="text-body-sm text-on-surface-variant">Templat: <b>' + esc(tpl.nama) + '</b> · ' + UI.badge(tpl.engine === 'B' ? 'PDF/scan' : tpl.engine === 'C' ? 'Excel' : 'Word') + '</p></div>' +
      (awal.catatanRevisi ? '<div class="rounded-xl bg-warn-container text-warn px-4 py-3 mb-4 text-body-md" role="status"><b>Catatan revisi:</b> ' + esc(awal.catatanRevisi) + '</div>' : '') +
      '<div id="galat-form" class="hidden rounded-xl bg-error-container text-on-error-container px-4 py-3 mb-4 text-body-sm" role="alert"></div>' +
      '<form id="f-surat" class="space-y-4" novalidate>' +
      '<section class="card"><h2 class="text-headline-sm mb-3">Isi surat</h2><div class="grid md:grid-cols-2 gap-3">' +
        (punyaPerihal ? '' : '<div class="md:col-span-2"><label class="lbl" for="m-perihal">Perihal<span class="text-error"> *</span></label><input id="m-perihal" class="field" maxlength="300" value="' + esc(awal.perihal || '') + '" required></div>') +
        (punyaTujuan ? '' : '<div class="md:col-span-2"><label class="lbl" for="m-tujuan">Tujuan</label><input id="m-tujuan" class="field" maxlength="300" value="' + esc(awal.tujuan || '') + '"></div>') +
        sk.bidang.map(function (b, i) { var v = isian[b.kunci]; if (b.kunci === 'PERIHAL' && v === undefined) v = awal.perihal; if (b.kunci === 'TUJUAN' && v === undefined) v = awal.tujuan; if (b.kunci === 'TEMBUSAN' && v === undefined) v = awal.tembusan; return b.tipe === 'daftar' ? tabelDaftar(b, v, 'd' + i) : b.tipe === 'gambar' ? '' : inputIsian(b, v, 'f' + i); }).join('') +
        (punyaTembusan ? '' : '<div class="md:col-span-2"><label class="lbl" for="m-tembusan">Tembusan (opsional)</label><input id="m-tembusan" class="field" maxlength="500" value="' + esc(awal.tembusan || '') + '"></div>') +
      '</div></section>' +
      '<section class="card"><h2 class="text-headline-sm mb-3">Pengaturan surat</h2><div class="grid md:grid-cols-2 gap-3">' +
        '<div><label class="lbl" for="m-tgl">Tanggal surat</label><input id="m-tgl" type="date" class="field" value="' + esc(awal.tanggal || hariIni()) + '"></div>' +
        '<div><label class="lbl" for="m-klas">Klasifikasi keamanan</label><select id="m-klas" class="field">' + opsi(KLAS.slice(klasMin), awal.klasifikasi || KLAS[klasMin]) + '</select><p class="text-label-sm text-on-surface-variant mt-1">Rahasia dan Sangat Rahasia: isi hanya terlihat oleh yang berhak.</p></div>' +
        (kopList.length ? '<div><label class="lbl" for="m-kop">Kop surat</label><select id="m-kop" class="field">' + opsi(kopList, awal.idKop, 'Bawaan templat') + '</select></div>' : '') +
        (unitList.length ? '<div><label class="lbl" for="m-unit">Unit kerja</label><select id="m-unit" class="field">' + opsi(unitList, awal.idUnit || SKD.state.user.idUnit, 'Unit saya') + '</select></div>' : '') +
        (klasArsip.length ? '<div class="md:col-span-2"><label class="lbl" for="m-kode">Kode klasifikasi arsip</label><select id="m-kode" class="field">' + opsi(klasArsip, awal.kodeKlasifikasi, 'Bawaan jenis surat') + '</select></div>' : '') +
        '<div class="md:col-span-2"><label class="lbl" for="m-pen">Penerima internal (e-mail, pisahkan dengan koma atau baris baru; opsional)</label><textarea id="m-pen" class="field" rows="2" maxlength="1500">' + esc((awal.penerima || []).join(', ')) + '</textarea></div>' +
      '</div></section>' +
      (sk.slot.length ? '<section class="card"><h2 class="text-headline-sm mb-3">Penanda tangan</h2><div class="grid md:grid-cols-2 gap-3">' + sk.slot.map(function (z) { return '<div><label class="lbl" for="s' + z.slot + '">' + esc(z.label) + '<span class="text-error"> *</span></label><select id="s' + z.slot + '" class="field" data-slot="' + z.slot + '">' + opsi(pj, slotPil[z.slot], '— pilih pejabat —') + '</select></div>'; }).join('') + '</div><p class="text-label-sm text-on-surface-variant mt-2">Urutan persetujuan mengikuti nomor penanda tangan.</p></section>' : '') +
      '<div class="flex flex-wrap gap-2 sticky bottom-[72px] lg:bottom-0 py-3 bg-surface/95 backdrop-blur z-20 noprint"><button type="button" class="btn btn-soft" data-aksi="simpan">' + ic('save', '!text-[18px]') + ' Simpan Draf</button><button type="button" class="btn btn-soft" data-aksi="pratinjau">' + ic('visibility', '!text-[18px]') + ' Pratinjau</button><button type="button" class="btn btn-primary ml-auto" data-aksi="ajukan">' + ic('send', '!text-[18px]') + ' Simpan & Ajukan</button></div></form>';
    el.innerHTML = h;
    var form = $('#f-surat', el), kunciDraf = 'form:' + (idSurat || ('tpl:' + tpl.id));

    function kumpul() {
      var isi = {}, z = {};
      $$('[data-k]', form).forEach(function (i) { isi[i.getAttribute('data-k')] = i.value; });
      $$('[data-daftar]', form).forEach(function (d) { isi[d.getAttribute('data-daftar')] = $$('tbody tr', d).map(function (tr) { var o = {}; $$('[data-c]', tr).forEach(function (i) { o[i.getAttribute('data-c')] = i.value; }); return o; }).filter(function (o) { return Object.keys(o).some(function (k) { return String(o[k]).trim() !== ''; }); }); });
      $$('[data-slot]', form).forEach(function (s) { if (s.value) z[s.getAttribute('data-slot')] = s.value; });
      var pen = ($('#m-pen', form).value || '').split(/[\s,;]+/).filter(Boolean);
      var g = function (id) { var i = $(id, form); return i ? i.value : ''; };
      var perihal = punyaPerihal ? (isi.PERIHAL || '') : g('#m-perihal'), tujuan = punyaTujuan ? (isi.TUJUAN || '') : g('#m-tujuan'), tembusan = punyaTembusan ? (isi.TEMBUSAN || '') : g('#m-tembusan');
      return { idSurat: idSurat || undefined, idTemplate: tpl.id, isian: isi, perihal: perihal.trim(), tujuan: tujuan.trim(), tembusan: tembusan.trim(), klasifikasi: g('#m-klas'), tanggal: g('#m-tgl'), idKop: g('#m-kop'), idUnit: g('#m-unit'), kodeKlasifikasi: g('#m-kode'), slot: z, penerima: pen };
    }
    var simpanLokal = U.debounce(function () { SKD.idb.put('draf', kunciDraf, { t: Date.now(), v: kumpul() }); }, 700);
    form.addEventListener('input', simpanLokal); form.addEventListener('change', simpanLokal);
    form.addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-add]'), d = ev.target.closest('[data-del]');
      if (t) { var box = t.closest('[data-daftar]'), tb = $('tbody', box), tr = $('tr', tb).cloneNode(true); $$('input', tr).forEach(function (i) { i.value = ''; }); tb.appendChild(tr); simpanLokal(); }
      if (d) { var tb2 = d.closest('tbody'); if ($$('tr', tb2).length > 1) d.closest('tr').remove(); else $$('input', tb2).forEach(function (i) { i.value = ''; }); simpanLokal(); }
    });
    // pulihkan draf lokal (hanya untuk surat baru tanpa data server)
    if (!idSurat) SKD.idb.get('draf', kunciDraf).then(function (r) {
      if (!r || !r.v || Date.now() - r.t > 7 * 864e5) return;
      var v = r.v, any = Object.keys(v.isian || {}).some(function (k) { return v.isian[k] && (typeof v.isian[k] === 'string' ? v.isian[k].trim() : v.isian[k].length); });
      if (!any && !v.perihal) return;
      $$('[data-k]', form).forEach(function (i) { var k = i.getAttribute('data-k'); if (v.isian[k] !== undefined && typeof v.isian[k] === 'string') i.value = v.isian[k]; });
      [['#m-perihal', v.perihal], ['#m-tujuan', v.tujuan], ['#m-tembusan', v.tembusan]].forEach(function (p) { var i = $(p[0], form); if (i && p[1]) i.value = p[1]; });
      $$('[data-slot]', form).forEach(function (s) { var x = v.slot && v.slot[s.getAttribute('data-slot')]; if (x) s.value = x; });
      SKD.toast('Draf lokal terakhir dipulihkan.', 'info');
    });

    function tampilGalat(arr) { var g = $('#galat-form'); if (!arr || !arr.length) { g.classList.add('hidden'); return; } g.classList.remove('hidden'); g.innerHTML = '<b>Perlu dilengkapi sebelum diajukan:</b><ul class="list-disc pl-5 mt-1">' + arr.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; }
    function simpan(ajukan) {
      var d = kumpul(); d.draf = !ajukan;
      if (!d.perihal) { tampilGalat(['Perihal wajib diisi.']); var p = $('#m-perihal', form) || $('[data-k=PERIHAL]', form); if (p) p.focus(); return Promise.reject(new Error('Perihal wajib diisi.')); }
      if (navigator.onLine === false) { SKD.idb.put('draf', kunciDraf, { t: Date.now(), v: d }); SKD.toast('Anda offline. Draf disimpan di perangkat dan dapat dikirim saat online.', 'info'); return Promise.reject(new Error('offline')); }
      return SKD.api('suratSimpan', d).then(function (r) { idSurat = r.idSurat; tampilGalat(r.galat); SKD.idb.del('draf', kunciDraf); SKD.invalidasi('suratList'); return r; });
    }
    function tombol(b, fn) { var lama = b.innerHTML; b.disabled = true; b.innerHTML = 'Memproses…'; return fn().then(function (r) { b.disabled = false; b.innerHTML = lama; return r; }, function (e) { b.disabled = false; b.innerHTML = lama; throw e; }); }
    $$('[data-aksi]', form).forEach(function (b) {
      b.addEventListener('click', function () {
        var a = b.getAttribute('data-aksi');
        tombol(b, function () {
          if (a === 'simpan') return simpan(false).then(function (r) { SKD.toast('Draf tersimpan.', 'ok'); if (!ctx.q.id && !awal.idSurat) history.replaceState(null, '', '#/surat/' + r.idSurat + '/ubah'); });
          if (a === 'pratinjau') return simpan(false).then(function (r) { pratinjau(r.idSurat); });
          return simpan(true).then(function (r) { return SKD.api('suratAjukan', { idSurat: r.idSurat }).then(function (x) { SKD.invalidasi('suratList'); SKD.invalidasi('antrianSetuju'); SKD.toast('Surat diajukan. Nomor: ' + (x.nomor || 'diberikan saat disetujui'), 'ok'); if (x.peringatan && x.peringatan.length) SKD.modal({ judul: 'Perhatian', isi: '<ul class="list-disc pl-5 space-y-1 text-body-md">' + x.peringatan.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul><div class="flex justify-end mt-4"><button class="btn btn-primary" data-tutup>Mengerti</button></div>' }); SKD.pergi('/surat/' + r.idSurat); }); });
        }).catch(function (e) { if (e.message !== 'offline' && e.message !== 'Perihal wajib diisi.') { if (e.code === 'VALIDATION') tampilGalat([e.message]); SKD.galat(e); } });
      });
    });
  }

  /* pemilih templat */
  function pilihTemplat(el, ctx) {
    el.innerHTML = '<div class="mb-4"><a class="text-label-md text-primary" href="#/surat">← Surat Keluar</a><h1 class="text-headline-lg mt-1">Buat Surat Baru</h1><p class="text-body-sm text-on-surface-variant">Pilih templat. Formulir dibuat otomatis dari templat tersebut.</p></div><input class="field mb-4 max-w-md" type="search" placeholder="Cari templat…" aria-label="Cari templat" data-cari maxlength="80"><div data-isi>' + UI.skel(4, 90) + '</div>';
    var semua = [];
    function gambar() {
      var k = ($('[data-cari]', el).value || '').toLowerCase(), h = $('[data-isi]', el), arr = semua.filter(function (t) { return t.aktif === 'Aktif' && (!k || (t.nama + ' ' + (t.kodePustaka || '')).toLowerCase().indexOf(k) >= 0); });
      if (!arr.length) { h.innerHTML = UI.kosong('description', semua.length ? 'Tidak ada templat yang cocok' : 'Belum ada templat aktif', semua.length ? '' : 'Superadmin perlu memuat Pustaka atau mengunggah templat di menu Cloner & Template.', SKD.can('template.read') ? '<a class="btn btn-primary btn-sm mt-3" href="#/template">Buka Cloner & Template</a>' : ''); return; }
      h.innerHTML = '<div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">' + arr.map(function (t) { return '<a href="#/surat/baru?tpl=' + esc(t.id) + '" class="card !p-4 hover:shadow-md transition block"><div class="flex items-start gap-3"><span class="w-10 h-10 rounded-xl bg-primary-fixed text-primary grid place-items-center shrink-0">' + ic(t.engine === 'C' ? 'table_chart' : t.engine === 'B' ? 'picture_as_pdf' : 'description') + '</span><div class="min-w-0"><div class="text-label-lg wrapit clamp2">' + esc(t.nama) + '</div><div class="text-label-sm text-on-surface-variant mt-1">' + esc(t.jumlahBidang) + ' isian · ' + esc(t.jumlahSlot) + ' penanda tangan' + (t.memakaiQR ? ' · QR' : '') + '</div><div class="mt-2 flex flex-wrap gap-1">' + (t.klasifikasi && t.klasifikasi !== 'Biasa' ? UI.badge(t.klasifikasi) : '') + '</div></div></div></a>'; }).join('') + '</div>';
    }
    $('[data-cari]', el).addEventListener('input', U.debounce(gambar, 150));
    function muat() { SKD.swr('templatList', {}, function (d) { semua = d.items || d || []; if (ctx.masihAktif()) gambar(); }, { onError: function (e, ada) { if (!ada) { $('[data-isi]', el).innerHTML = UI.galat(e.message, 't'); UI.pasangCoba(el, muat); } } }); }
    muat();
  }

  SKD.rute('/surat/baru', function (ctx) {
    SKD.app(ctx, 'Surat Baru', function (el) {
      if (!ctx.q.tpl) { pilihTemplat(el, ctx); return; }
      el.innerHTML = UI.skel(4, 80);
      SKD.api('templatGet', { idTemplate: ctx.q.tpl }).then(function (t) { if (ctx.masihAktif()) formSurat(el, ctx, t, {}); }).catch(function (e) { el.innerHTML = '<div class="card">' + UI.galat(e.message, 'tg') + '</div>'; UI.pasangCoba(el, function () { SKD.arahkan(); }); });
    });
  }, { login: true, izin: 'surat.buat' });

  SKD.rute('/surat/:id/ubah', function (ctx) {
    SKD.app(ctx, 'Ubah Surat', function (el) {
      el.innerHTML = UI.skel(4, 80);
      SKD.api('suratGet', { idSurat: ctx.args[0] }).then(function (s) {
        if (s.tertutup) throw new Error('Surat ini dirahasiakan.');
        if (!bolehUbah(s.ringkas)) throw new Error('Surat ini tidak dapat diubah (status: ' + s.ringkas.status + '). Gunakan Salin untuk membuat draf baru.');
        return SKD.api('templatGet', { idTemplate: s.idTemplate }).then(function (t) {
          if (!ctx.masihAktif()) return;
          formSurat(el, ctx, t, { idSurat: s.ringkas.id, isian: s.isian, perihal: s.ringkas.perihal, tujuan: s.ringkas.tujuan, tembusan: s.tembusan, klasifikasi: s.ringkas.klasifikasi, tanggal: s.ringkas.tanggal, idKop: s.idKop, kodeKlasifikasi: s.kodeKlasifikasi, penerima: s.penerima, slot: s.slot, catatanRevisi: s.catatanRevisi });
        });
      }).catch(function (e) { el.innerHTML = '<div class="card">' + UI.galat(e.message, 'ub') + '<div class="text-center"><a class="btn btn-soft btn-sm" href="#/surat">Kembali ke daftar</a></div></div>'; UI.pasangCoba(el, function () { SKD.arahkan(); }); });
    });
  }, { login: true, izin: 'surat.buat' });

  /* ================= DETAIL ================= */
  SKD.rute('/surat/:id', function (ctx) {
    SKD.app(ctx, 'Detail Surat', function (el) {
      var id = ctx.args[0];
      el.innerHTML = UI.skel(4, 70);
      function muat() {
        SKD.api('suratGet', { idSurat: id }).then(function (s) { if (ctx.masihAktif()) gambar(s); }).catch(function (e) { el.innerHTML = '<div class="card">' + UI.galat(e.message, 'dt') + '<div class="text-center"><a class="btn btn-soft btn-sm" href="#/surat">Kembali ke daftar</a></div></div>'; UI.pasangCoba(el, muat); });
      }
      function baris(l, v) { return '<div class="flex flex-col sm:flex-row sm:gap-3 py-2 border-b border-outline-variant/40 last:border-0"><dt class="sm:w-44 shrink-0 text-label-md text-on-surface-variant">' + esc(l) + '</dt><dd class="text-body-md wrapit min-w-0">' + v + '</dd></div>'; }
      function gambar(s) {
        var r = s.ringkas, milik = String(r.pemohon).toLowerCase() === String(SKD.state.user.email).toLowerCase(), h = '';
        h += '<div class="mb-4"><a class="text-label-md text-primary" href="#/surat">← Surat Keluar</a><div class="flex flex-wrap items-start gap-3 mt-1"><div class="min-w-0 mr-auto"><h1 class="text-headline-lg wrapit">' + (s.tertutup ? '[Dirahasiakan]' : esc(r.perihal)) + '</h1><p class="text-body-md text-on-surface-variant wrapit">' + esc(r.nomor || '(belum bernomor)') + ' · ' + esc(r.jenis) + '</p></div><div class="flex flex-wrap gap-2">' + UI.badge(r.status) + UI.badge(r.klasifikasi) + '<span class="badge ' + (r.tte === 'TTE Tersertifikasi' ? 'b-ok' : 'b-info') + '">' + esc(r.tte) + '</span></div></div></div>';
        if (s.tertutup) { el.innerHTML = h + '<div class="card text-center py-10">' + ic('lock', '!text-[40px] text-outline') + '<p class="text-label-lg mt-2">Isi surat ini dirahasiakan</p><p class="text-body-sm text-on-surface-variant mt-1">Hanya pembuat, penanda tangan, dan pihak yang berhak yang dapat membukanya.</p></div>'; return; }
        if (s.catatanRevisi && r.status === 'Revisi') h += '<div class="rounded-xl bg-warn-container text-warn px-4 py-3 mb-4 text-body-md" role="status"><b>Perlu revisi:</b> ' + esc(s.catatanRevisi) + '</div>';
        if (s.alasanBatal) h += '<div class="rounded-xl bg-error-container text-on-error-container px-4 py-3 mb-4 text-body-md" role="status"><b>Dibatalkan:</b> ' + esc(s.alasanBatal) + '</div>';
        var aks = [];
        if (bolehUbah(r)) aks.push('<a class="btn btn-soft" href="#/surat/' + esc(r.id) + '/ubah">' + ic('edit', '!text-[18px]') + ' Ubah</a><button class="btn btn-primary" data-a="ajukan">' + ic('send', '!text-[18px]') + ' Ajukan</button>');
        if (r.status !== 'Dibatalkan' && !s.diterbitkan) aks.push('<button class="btn btn-soft" data-a="pratinjau">' + ic('visibility', '!text-[18px]') + ' Pratinjau</button>');
        if (r.ada_pdf || s.diterbitkan) aks.push('<button class="btn btn-primary" data-a="pdf">' + ic('download', '!text-[18px]') + ' Unduh PDF</button>');
        if (r.status === 'Disetujui' && s.perluFinalisasi && (s.slot || []).some(function (z) { return String(z.email).toLowerCase() === String(SKD.state.user.email).toLowerCase(); })) aks.push('<button class="btn btn-primary" data-a="final">' + ic('task_alt', '!text-[18px]') + ' Terbitkan PDF</button>');
        if (r.status === 'Diterbitkan' && SKD.can('distribusi.write')) aks.push('<button class="btn btn-soft" data-a="kirim">' + ic('local_shipping', '!text-[18px]') + ' Catat Pengiriman</button>');
        if (SKD.can('surat.buat')) aks.push('<button class="btn btn-soft" data-a="salin">' + ic('content_copy', '!text-[18px]') + ' Salin jadi Draf</button>');
        if (SKD.can('surat.batal') && ['Menunggu Persetujuan', 'Disetujui', 'Diterbitkan', 'Terkirim', 'Revisi', 'Draf'].indexOf(r.status) >= 0) aks.push('<button class="btn btn-ghost !text-error" data-a="batal">' + ic('block', '!text-[18px]') + ' Batalkan</button>');
        h += '<div class="flex flex-wrap gap-2 mb-4 noprint">' + aks.join('') + '</div>';
        h += '<div class="grid lg:grid-cols-3 gap-4"><section class="card lg:col-span-2"><h2 class="text-headline-sm mb-2">Rincian</h2><dl>' + baris('Tanggal', U.tgl(r.tanggal)) + baris('Tujuan', esc(r.tujuan || '–')) + (s.tembusan ? baris('Tembusan', esc(s.tembusan)) : '') + baris('Pembuat', esc(r.pemohon)) + baris('Kode klasifikasi', esc(s.kodeKlasifikasi || '–')) + (s.retensi ? baris('Jatuh retensi', U.tgl(s.retensi)) : '') + baris('Terakhir diubah', U.tglWaktu(r.diubah)) +
          (s.penerima && s.penerima.length ? baris('Penerima internal', s.penerima.map(esc).join('<br>')) : '') + '</dl>';
        var sk = s.isian || {}, kk = Object.keys(sk).filter(function (k) { return sk[k] !== '' && sk[k] !== null && !(Array.isArray(sk[k]) && !sk[k].length); });
        if (kk.length) h += '<h3 class="text-label-lg mt-4 mb-1">Isian surat</h3><dl>' + kk.map(function (k) { var v = sk[k]; return baris(k.replace(/_/g, ' '), Array.isArray(v) ? '<ul class="list-disc pl-4">' + v.map(function (x) { return '<li>' + Object.keys(x).map(function (c) { return esc(x[c]); }).join(' · ') + '</li>'; }).join('') + '</ul>' : '<span class="whitespace-pre-wrap">' + esc(v) + '</span>'); }).join('') + '</dl>';
        h += '</section><div class="space-y-4"><section class="card"><h2 class="text-headline-sm mb-2">Persetujuan</h2>' + ((s.slot || []).length ? '<ol class="space-y-3">' + (s.slot || []).map(function (z) {
          var p = (s.persetujuan || []).filter(function (x) { return Number(x.slot) === Number(z.slot); })[0] || {};
          return '<li class="flex gap-3"><span class="w-7 h-7 rounded-full bg-primary-fixed text-primary grid place-items-center text-label-md shrink-0">' + esc(z.slot) + '</span><div class="min-w-0"><div class="text-label-lg wrapit">' + esc(z.nama) + '</div><div class="text-body-sm text-on-surface-variant wrapit">' + esc(z.jabatan) + '</div><div class="mt-1">' + UI.badge(p.status || 'Menunggu') + (p.metode ? ' <span class="text-label-sm text-on-surface-variant">' + esc(p.metode) + '</span>' : '') + '</div>' + (p.waktu ? '<div class="text-label-sm text-outline">' + U.tglWaktu(p.waktu) + '</div>' : '') + (p.catatan ? '<div class="text-body-sm mt-1 wrapit">“' + esc(p.catatan) + '”</div>' : '') + '</div></li>';
        }).join('') + '</ol>' : '<p class="text-body-sm text-on-surface-variant">Belum ada penanda tangan dipilih.</p>') + '</section>' +
          (s.kodeVerifikasi ? '<section class="card"><h2 class="text-headline-sm mb-2">Verifikasi</h2><p class="text-body-sm text-on-surface-variant">Kode verifikasi</p><p class="text-headline-sm tracking-widest wrapit">' + esc(s.kodeVerifikasi) + '</p><a class="btn btn-soft btn-sm mt-2" target="_blank" rel="noopener" href="/v/' + esc(s.kodeVerifikasi) + '">' + ic('open_in_new', '!text-[18px]') + ' Buka halaman verifikasi</a>' + (s.hash ? '<p class="text-label-sm text-outline mt-3 break-all">SHA-256: ' + esc(s.hash) + '</p>' : '') + '</section>' : '') + '</div></div>';
        el.innerHTML = h;
        $$('[data-a]', el).forEach(function (b) { b.addEventListener('click', function () { aksi(b.getAttribute('data-a'), b, s); }); });
      }
      function jalankan(b, fn) { var lama = b.innerHTML; b.disabled = true; b.innerHTML = 'Memproses…'; return fn().catch(function (e) { SKD.galat(e); }).then(function () { b.disabled = false; b.innerHTML = lama; }); }
      function aksi(a, b, s) {
        var r = s.ringkas;
        if (a === 'pratinjau') return pratinjau(r.id);
        if (a === 'ajukan') return jalankan(b, function () { return SKD.api('suratAjukan', { idSurat: r.id }).then(function (x) { SKD.invalidasi('suratList'); SKD.toast('Surat diajukan.', 'ok'); if (x.peringatan && x.peringatan.length) SKD.toast(x.peringatan[0], 'info'); muat(); }); });
        if (a === 'salin') return jalankan(b, function () { return SKD.api('suratSalin', { idSurat: r.id }).then(function (x) { SKD.invalidasi('suratList'); SKD.toast('Draf baru dibuat dari surat ini.', 'ok'); SKD.pergi('/surat/' + x.idSurat + '/ubah'); }); });
        if (a === 'batal') return SKD.tanya('Batalkan surat', 'Alasan pembatalan (wajib)', { area: true, min: 5, maks: 300, ya: 'Batalkan surat' }).then(function (al) { if (!al) return; return jalankan(b, function () { return SKD.api('suratBatal', { idSurat: r.id, alasan: al }).then(function () { SKD.invalidasi(); SKD.toast('Surat dibatalkan.', 'ok'); muat(); }); }); });
        if (a === 'final') return jalankan(b, function () { return SKD.selesaikanKomposisi(r.id).then(function () { SKD.invalidasi(); SKD.toast('PDF diterbitkan.', 'ok'); muat(); }); });
        if (a === 'pdf') return jalankan(b, function () { return SKD.api('suratPdf', { idSurat: r.id }, { timeout: 120000 }).then(function (d) { var by = U.b64ToBytes(d.pdfB64); return U.sha256Hex(by).then(function (hx) { U.unduh(d.nama || 'surat.pdf', 'application/pdf', by); SKD.toast(hx === d.hash ? 'PDF diunduh. Sidik jari SHA-256 cocok dengan catatan server.' : 'PDF diunduh, tetapi sidik jari TIDAK cocok dengan catatan. Hubungi Superadmin.', hx === d.hash ? 'ok' : 'err'); }); }); });
        if (a === 'kirim') return kirim(r, muat);
      }
      muat();
    });
  }, { login: true, izin: 'surat.read' });

  function kirim(r, selesai) {
    var m = SKD.modal({ judul: 'Catat pengiriman', isi: '<form class="space-y-3"><div><label class="lbl" for="k-c">Cara pengiriman</label><select id="k-c" class="field">' + opsi(['Email', 'Kurir', 'Antar Langsung', 'Pos']) + '</select></div><div><label class="lbl" for="k-p">Penerima</label><input id="k-p" class="field" maxlength="200" required></div><div data-em><label class="lbl" for="k-e">E-mail tujuan</label><input id="k-e" type="email" class="field" maxlength="120"></div><div class="flex justify-end gap-2 pt-1"><button type="button" class="btn btn-soft" data-tutup>Batal</button><button class="btn btn-primary">Simpan</button></div></form>' });
    var sel = $('#k-c', m.isi); sel.addEventListener('change', function () { $('[data-em]', m.isi).classList.toggle('hidden', sel.value !== 'Email'); });
    $('form', m.isi).addEventListener('submit', function (ev) { ev.preventDefault(); var b = $('.btn-primary', m.isi); b.disabled = true; SKD.api('suratKirim', { idSurat: r.id, cara: sel.value, penerima: $('#k-p', m.isi).value.trim(), email: $('#k-e', m.isi).value.trim() }).then(function () { SKD.invalidasi(); SKD.tutupModal(); SKD.toast('Pengiriman dicatat.', 'ok'); selesai(); }).catch(function (e) { b.disabled = false; SKD.galat(e); }); });
  }
})(window);
