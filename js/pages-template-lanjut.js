/* Surat Kilat Digital v2.2 — Template (lanjutan): editor koordinat (Engine B) dan Gerbang Fidelitas
   Dimuat SETELAH pages-template.js. Pencipta: A Mustopa F — Tlp. 085956686001 */
(function (w) {
  'use strict';
  var SKD = w.SKD, esc = SKD.esc, ic = SKD.ic, $ = SKD.$, $$ = SKD.$$, U = SKD.util, UI = SKD.ui, TPL = SKD.tpl;

  var JENIS = [
    { v: 'BIDANG', l: 'Isian formulir' }, { v: 'TTD', l: 'Tanda tangan' }, { v: 'QR', l: 'Kode QR' },
    { v: 'NAMA', l: 'Nama penanda tangan' }, { v: 'JABATAN', l: 'Jabatan' }, { v: 'NIP', l: 'NIP' },
    { v: 'KODE', l: 'Kode verifikasi' }, { v: 'NOMOR', l: 'Nomor surat' }, { v: 'TANGGAL', l: 'Tanggal terbit' }
  ];
  var WARNA = { BIDANG: '37,99,235', TTD: '22,163,74', QR: '147,51,234', NAMA: '217,119,6', JABATAN: '217,119,6', NIP: '217,119,6', KODE: '71,85,105', NOMOR: '220,38,38', TANGGAL: '8,145,178' };
  var BUTUH_SLOT = ['TTD', 'QR', 'NAMA', 'JABATAN', 'NIP'];

  function opsi(arr, sel) {
    return arr.map(function (x) {
      var v = typeof x === 'object' ? x.v : x, l = typeof x === 'object' ? x.l : x;
      return '<option value="' + esc(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + esc(l) + '</option>';
    }).join('');
  }
  function ambilKotak(t) {
    var k = t.koordinat;
    return (Array.isArray(k) ? k : (k && k.kotak) || []).map(function (x) { return JSON.parse(JSON.stringify(x)); });
  }
  function ambang() {
    var c = SKD.state.boot && SKD.state.boot.konfig, n = c ? Number(c.AMBANG_FIDELITY) : NaN;
    return isFinite(n) ? n : 98;
  }
  function ambilBerkas(id, tipe) {
    return SKD.api('berkasAsli', { idTemplate: id, tipe: tipe }, { timeout: 120000 }).then(function (r) { return U.b64ToBytes(r.b64); });
  }

  /* data contoh untuk pratinjau komposisi */
  function dataContoh(t, kotak, pdfBytes) {
    var isian = {}, sk = t.skema || { bidang: [], slot: [] };
    (sk.bidang || []).forEach(function (b) { isian[b.kunci] = b.tipe === 'tanggal' ? '2026-01-15' : b.tipe === 'angka' ? '1500000' : 'Contoh ' + (b.label || b.kunci); });
    var nSlot = {}; kotak.forEach(function (k) { if (BUTUH_SLOT.indexOf(k.jenis) >= 0) nSlot[k.slot] = true; });
    (sk.slot || []).forEach(function (s) { nSlot[s.slot] = true; });
    return {
      pdfBytes: pdfBytes, koordinat: { kotak: kotak }, isian: isian, skema: sk,
      slot: Object.keys(nSlot).map(function (n) { return { slot: Number(n), nama: 'Nama Pejabat ' + n, jabatan: 'Jabatan ' + n, nip: '19800101 200501 1 001' }; }),
      nomor: '001/CONTOH/I/2026', tanggal: '15 Januari 2026', kode: 'SKD-CONTOH-0000', url: 'https://contoh.example/v/SKD-CONTOH-0000', spesimen: {}
    };
  }

  /* ================= EDITOR KOORDINAT ================= */
  TPL.koordinat = function (host, d, ctx, muat) {
    var t = d.templat, tulis = SKD.can('template.write'), kotak = ambilKotak(t), pilih = -1, kotorAwal = JSON.stringify(kotak), halaman = [];
    host.innerHTML = '<div class="rounded-xl bg-surface-container-low p-3 mb-4 text-body-sm text-on-surface-variant">' + ic('info', '!text-[18px] align-middle') +
      ' Tarik kotak ke posisi yang tepat di atas PDF, lalu tarik sudut kanan bawah untuk mengubah ukuran. Kotak <b>Isian formulir</b> hanya bisa memakai isian yang sudah didaftarkan di tab Penanda. Posisi disimpan sebagai persentase halaman sehingga tetap tepat di ukuran layar apa pun.</div>' +
      '<div class="grid grid-cols-1 lg:grid-cols-3 gap-4"><div class="min-w-0 lg:col-span-2"><div class="card !p-2"><div data-pdf>' + UI.skel(1, 360) + '</div></div></div>' +
      '<div class="min-w-0 lg:sticky lg:top-20 self-start grid gap-3" data-panel></div></div>';
    var hostPdf = $('[data-pdf]', host), panel = $('[data-panel]', host);

    function kunciBidang() { return ((t.skema && t.skema.bidang) || []).filter(function (b) { return b.tipe !== 'daftar'; }).map(function (b) { return b.kunci; }); }
    function lapisan() { return $$('[data-lap]', hostPdf); }

    function gambarKotak() {
      lapisan().forEach(function (l) { l.innerHTML = ''; });
      kotak.forEach(function (k, i) {
        var lap = $('[data-lap="' + k.halaman + '"]', hostPdf); if (!lap) return;
        var el = document.createElement('div'), c = WARNA[k.jenis] || '37,99,235', on = i === pilih;
        el.setAttribute('data-k', i); el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0');
        el.setAttribute('aria-label', 'Kotak ' + k.jenis + ' ' + (k.kunci || ''));
        el.style.cssText = 'position:absolute;left:' + (k.x * 100) + '%;top:' + (k.y * 100) + '%;width:' + (k.w * 100) + '%;height:' + (k.h * 100) +
          '%;border:2px ' + (on ? 'solid' : 'dashed') + ' rgb(' + c + ');background:rgba(' + c + ',' + (on ? '0.22' : '0.10') + ');touch-action:none;cursor:' + (tulis ? 'move' : 'pointer') + ';overflow:hidden;box-sizing:border-box';
        el.innerHTML = '<span style="position:absolute;left:2px;top:0;font:600 10px/12px Inter,sans-serif;color:rgb(' + c + ');white-space:nowrap">' + esc(k.jenis === 'BIDANG' ? k.kunci : k.jenis + (BUTUH_SLOT.indexOf(k.jenis) >= 0 ? ' ' + k.slot : '')) + '</span>' +
          (tulis ? '<span data-rs style="position:absolute;right:0;bottom:0;width:16px;height:16px;background:rgb(' + c + ');cursor:nwse-resize;touch-action:none"></span>' : '');
        lap.appendChild(el);
      });
    }

    function panelUbah() {
      var k = kotak[pilih], bd = kunciBidang();
      var h = '<section class="card"><h2 class="text-headline-sm mb-3">Tambah kotak</h2>' +
        (tulis ? '<div class="grid grid-cols-2 gap-2"><div class="col-span-2"><label class="lbl" for="kt-j">Jenis</label><select class="field" id="kt-j">' + opsi(JENIS, 'BIDANG') + '</select></div>' +
        '<div><label class="lbl" for="kt-h">Halaman</label><select class="field" id="kt-h">' + halaman.map(function (n) { return '<option value="' + n + '">' + n + '</option>'; }).join('') + '</select></div>' +
        '<div class="flex items-end"><button class="btn btn-primary w-full" data-tambah>' + ic('add', '!text-[18px]') + ' Tambah</button></div></div>' : '<p class="text-body-sm text-on-surface-variant">Anda hanya dapat melihat posisi kotak.</p>') + '</section>';
      if (k) {
        h += '<section class="card"><h2 class="text-headline-sm mb-3">Kotak terpilih</h2><div class="grid grid-cols-2 gap-2">' +
          '<div class="col-span-2"><label class="lbl" for="kp-j">Jenis</label><select class="field" id="kp-j" data-p="jenis">' + opsi(JENIS, k.jenis) + '</select></div>' +
          (k.jenis === 'BIDANG' ? '<div class="col-span-2"><label class="lbl" for="kp-k">Isian</label><select class="field" id="kp-k" data-p="kunci">' + (bd.length ? opsi(bd, k.kunci) : '<option value="">Belum ada isian terdaftar</option>') + '</select></div>' : '') +
          (BUTUH_SLOT.indexOf(k.jenis) >= 0 ? '<div><label class="lbl" for="kp-s">Slot penanda tangan</label><select class="field" id="kp-s" data-p="slot">' + opsi([1, 2, 3, 4, 5], k.slot) + '</select></div>' : '') +
          '<div><label class="lbl" for="kp-h">Halaman</label><select class="field" id="kp-h" data-p="halaman">' + opsi(halaman, k.halaman) + '</select></div>' +
          (['TTD', 'QR'].indexOf(k.jenis) < 0 ? '<div><label class="lbl" for="kp-f">Ukuran huruf</label><input class="field" id="kp-f" data-p="ukuranFont" type="number" min="6" max="40" value="' + esc(String(k.ukuranFont || 11)) + '"></div>' +
            '<div><label class="lbl" for="kp-r">Rata</label><select class="field" id="kp-r" data-p="rata">' + opsi([{ v: 'kiri', l: 'Kiri' }, { v: 'tengah', l: 'Tengah' }, { v: 'kanan', l: 'Kanan' }], k.rata || 'kiri') + '</select></div>' : '') +
          '</div>' + (tulis ? '<button class="btn btn-danger btn-sm mt-3" data-hapus>' + ic('delete', '!text-[18px]') + ' Hapus kotak</button>' : '') + '</section>';
      }
      h += '<section class="card"><p class="text-body-sm text-on-surface-variant mb-3">' + kotak.length + ' kotak' + (JSON.stringify(kotak) !== kotorAwal ? ' · <b class="text-warn">ada perubahan belum disimpan</b>' : '') + '</p><div class="grid gap-2">' +
        '<button class="btn btn-soft" data-contoh>' + ic('visibility', '!text-[18px]') + ' Pratinjau dengan data contoh</button>' +
        (tulis ? '<button class="btn btn-primary" data-simpan>' + ic('save', '!text-[18px]') + ' Simpan koordinat</button>' : '') + '</div></section>';
      panel.innerHTML = h;

      var tb = $('[data-tambah]', panel);
      if (tb) tb.addEventListener('click', function () {
        var jenis = $('#kt-j', panel).value, hal = Number($('#kt-h', panel).value) || 1, bd2 = kunciBidang();
        if (jenis === 'BIDANG' && !bd2.length) { SKD.toast('Daftarkan isian dulu di tab Penanda.', 'err'); return; }
        var lebar = jenis === 'TTD' ? 0.22 : jenis === 'QR' ? 0.12 : 0.3, tinggi = jenis === 'TTD' ? 0.07 : jenis === 'QR' ? 0.08 : 0.03;
        kotak.push({ jenis: jenis, kunci: jenis === 'BIDANG' ? bd2[0] : '', slot: 1, halaman: hal, x: 0.35, y: 0.4, w: lebar, h: tinggi, ukuranFont: 11, rata: 'kiri' });
        pilih = kotak.length - 1; gambarKotak(); panelUbah();
      });
      $$('[data-p]', panel).forEach(function (el) {
        el.addEventListener('change', function () {
          var p = el.getAttribute('data-p'), v = el.value;
          if (p === 'slot' || p === 'halaman' || p === 'ukuranFont') v = Number(v);
          k[p] = v;
          if (p === 'jenis' && v === 'BIDANG' && !k.kunci) k.kunci = kunciBidang()[0] || '';
          if (p === 'jenis' && v !== 'BIDANG') k.kunci = '';
          gambarKotak(); panelUbah();
        });
      });
      var hp = $('[data-hapus]', panel);
      if (hp) hp.addEventListener('click', function () { kotak.splice(pilih, 1); pilih = -1; gambarKotak(); panelUbah(); });
      $('[data-contoh]', panel).addEventListener('click', function (ev) { pratinjau(ev.currentTarget); });
      var sm = $('[data-simpan]', panel);
      if (sm) sm.addEventListener('click', function (ev) {
        var bad = kotak.filter(function (x) { return x.jenis === 'BIDANG' && !x.kunci; });
        if (bad.length) { SKD.toast('Ada kotak isian yang belum memilih isian.', 'err'); return; }
        var pulih = TPL.sibuk(ev.currentTarget, 'Menyimpan…');
        SKD.api('klonKoordinat', { idTemplate: t.id, kotak: kotak }).then(function (r) { pulih(); SKD.toast(r.jumlah + ' kotak tersimpan. Jalankan Gerbang Fidelitas ulang.', 'ok'); SKD.invalidasi('templatList'); muat(); }, function (e) { pulih(); SKD.galat(e); });
      });
    }

    var bytesAsli = null;
    function pratinjau(tombol) {
      var pulih = TPL.sibuk(tombol, 'Menyusun…');
      Promise.resolve(bytesAsli || ambilBerkas(t.id, 'asli')).then(function (b) { bytesAsli = b; return SKD.engineB.komposisi(dataContoh(t, kotak, b), { pratinjau: true }); }).then(function (out) {
        pulih(); var m = SKD.modal({ judul: 'Pratinjau dengan data contoh', lebar: 'sm:max-w-3xl', isi: '<p class="text-body-sm text-on-surface-variant mb-3">Isian diisi teks contoh. Kotak tanda tangan tanpa gambar spesimen tampil sebagai garis putus-putus.</p><div data-pdf></div>' });
        return SKD.pdf.tampil($('[data-pdf]', m.isi), out, { maks: 720 });
      }).catch(function (e) { pulih(); SKD.galat(e); });
    }

    /* seret dan ubah ukuran dengan pointer events (mouse dan sentuh) */
    var aksi = null;
    hostPdf.addEventListener('pointerdown', function (ev) {
      var el = ev.target.closest('[data-k]'); if (!el) { if (pilih !== -1) { pilih = -1; gambarKotak(); panelUbah(); } return; }
      var i = Number(el.getAttribute('data-k')); pilih = i;
      if (!tulis) { gambarKotak(); panelUbah(); return; }
      var lap = el.parentNode, r = lap.getBoundingClientRect();
      aksi = { i: i, ubah: !!ev.target.closest('[data-rs]'), x0: ev.clientX, y0: ev.clientY, k0: JSON.parse(JSON.stringify(kotak[i])), lw: r.width, lh: r.height };
      try { hostPdf.setPointerCapture(ev.pointerId); } catch (e) {}
      ev.preventDefault(); gambarKotak(); panelUbah();
    });
    hostPdf.addEventListener('pointermove', function (ev) {
      if (!aksi) return;
      var k = kotak[aksi.i], dx = (ev.clientX - aksi.x0) / aksi.lw, dy = (ev.clientY - aksi.y0) / aksi.lh, a = aksi.k0;
      if (aksi.ubah) { k.w = Math.max(0.02, Math.min(1 - a.x, a.w + dx)); k.h = Math.max(0.01, Math.min(1 - a.y, a.h + dy)); }
      else { k.x = Math.max(0, Math.min(1 - a.w, a.x + dx)); k.y = Math.max(0, Math.min(1 - a.h, a.y + dy)); }
      var el = $('[data-k="' + aksi.i + '"]', hostPdf);
      if (el) { el.style.left = (k.x * 100) + '%'; el.style.top = (k.y * 100) + '%'; el.style.width = (k.w * 100) + '%'; el.style.height = (k.h * 100) + '%'; }
    });
    function lepas() { if (aksi) { aksi = null; panelUbah(); } }
    hostPdf.addEventListener('pointerup', lepas); hostPdf.addEventListener('pointercancel', lepas);
    /* geser dengan keyboard: panah = 0,2%; Shift = 1%; Delete menghapus */
    hostPdf.addEventListener('keydown', function (ev) {
      var el = ev.target.closest('[data-k]'); if (!el || !tulis) return;
      var i = Number(el.getAttribute('data-k')), k = kotak[i], s = ev.shiftKey ? 0.01 : 0.002, ok = true;
      if (ev.key === 'ArrowLeft') k.x = Math.max(0, k.x - s); else if (ev.key === 'ArrowRight') k.x = Math.min(1 - k.w, k.x + s);
      else if (ev.key === 'ArrowUp') k.y = Math.max(0, k.y - s); else if (ev.key === 'ArrowDown') k.y = Math.min(1 - k.h, k.y + s);
      else if (ev.key === 'Delete') { kotak.splice(i, 1); pilih = -1; } else ok = false;
      if (ok) { ev.preventDefault(); gambarKotak(); panelUbah(); var n = $('[data-k="' + pilih + '"]', hostPdf); if (n) n.focus(); }
    });

    panelUbah();
    ambilBerkas(t.id, 'asli').then(function (b) { bytesAsli = b; return SKD.pdf.tampil(hostPdf, b, { maks: 640 }); }).then(function (h) {
      if (!ctx.masihAktif()) return;
      halaman = h.kanvas.map(function (c) { return c.no; });
      h.kanvas.forEach(function (c) {
        var lap = document.createElement('div'); lap.setAttribute('data-lap', c.no); lap.style.cssText = 'position:absolute;inset:0';
        c.wrap.appendChild(lap);
        var tag = document.createElement('span'); tag.className = 'absolute top-1 right-1 text-[10px] px-1.5 rounded bg-black/50 text-white pointer-events-none'; tag.textContent = 'Hal. ' + c.no; c.wrap.appendChild(tag);
      });
      if (!halaman.length) halaman = [1];
      kotak.forEach(function (k) { if (halaman.indexOf(k.halaman) < 0) k.halaman = halaman[0]; });
      gambarKotak(); panelUbah();
    }).catch(function (e) { hostPdf.innerHTML = UI.galat(e.message, 'kd'); UI.pasangCoba(hostPdf, function () { TPL.koordinat(host, d, ctx, muat); }); });
  };

  /* ================= GERBANG FIDELITAS ================= */
  var LEBAR = 600, MIKRO = 200, MAKS_HAL = 12;

  /* render PDF ke kanvas putih berukuran tetap */
  function rasterPdf(bytes, acuanUkuran) {
    return SKD.muatPdfJs().then(function () { return w.pdfjsLib.getDocument({ data: bytes.slice ? bytes.slice(0) : bytes, isEvalSupported: false }).promise; }).then(function (pdf) {
      var n = Math.min(pdf.numPages, MAKS_HAL), out = { total: pdf.numPages, kanvas: [] }, p = Promise.resolve();
      for (var i = 1; i <= n; i++) (function (no) {
        p = p.then(function () { return pdf.getPage(no); }).then(function (pg) {
          var v0 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: LEBAR / v0.width });
          var cv = document.createElement('canvas'), ref = acuanUkuran && acuanUkuran[no - 1];
          cv.width = ref ? ref.w : Math.round(v.width); cv.height = ref ? ref.h : Math.round(v.height);
          var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
          /* skala ulang hanya bila ukuran benar-benar beda (>=1 px); selisih pembulatan tidak boleh menggeser render */
          if (ref && (Math.abs(cv.width - v.width) >= 1 || Math.abs(cv.height - v.height) >= 1)) { var sk = Math.min(cv.width / v.width, cv.height / v.height); v = pg.getViewport({ scale: (LEBAR / v0.width) * sk }); }
          return pg.render({ canvasContext: cx, viewport: v }).promise.then(function () { out.kanvas.push(cv); });
        });
      })(i);
      return p.then(function () { return out; });
    });
  }
  function tinta(cv) {
    var h = Math.max(1, Math.round(MIKRO * cv.height / cv.width)), kecil = document.createElement('canvas'); kecil.width = MIKRO; kecil.height = h;
    var cx = kecil.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, MIKRO, h); cx.drawImage(cv, 0, 0, MIKRO, h);
    var px = cx.getImageData(0, 0, MIKRO, h).data, a = new Float32Array(MIKRO * h);
    for (var i = 0; i < a.length; i++) a[i] = 1 - (0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]) / 255;
    return { a: a, w: MIKRO, h: h };
  }
  /* weighted Jaccard kepekatan tinta: 1 - sum|a-b| / sum max(a,b). Halaman kosong di kedua sisi dianggap sama (100). */
  function skorHalaman(ca, cb) {
    var A = tinta(ca), B = tinta(cb), n = Math.min(A.a.length, B.a.length), sel = 0, mx = 0;
    for (var i = 0; i < n; i++) { var x = A.a[i], y = B.a[i]; sel += Math.abs(x - y); mx += Math.max(x, y); }
    return mx < 1e-6 ? 100 : Math.max(0, (1 - sel / mx) * 100);
  }
  function kanvasSelisih(ca, cb) {
    var out = document.createElement('canvas'); out.width = ca.width; out.height = ca.height;
    var cx = out.getContext('2d'), A = ca.getContext('2d').getImageData(0, 0, ca.width, ca.height), B = cb.getContext('2d').getImageData(0, 0, ca.width, ca.height), O = cx.createImageData(ca.width, ca.height);
    for (var i = 0; i < A.data.length; i += 4) {
      var la = 0.299 * A.data[i] + 0.587 * A.data[i + 1] + 0.114 * A.data[i + 2], lb = 0.299 * B.data[i] + 0.587 * B.data[i + 1] + 0.114 * B.data[i + 2], dlt = Math.abs(la - lb);
      if (dlt > 60) { O.data[i] = 220; O.data[i + 1] = 38; O.data[i + 2] = 38; O.data[i + 3] = 255; }
      else { var g = Math.min(255, (la + lb) / 2 + 40); O.data[i] = O.data[i + 1] = O.data[i + 2] = g; O.data[i + 3] = 255; }
    }
    cx.putImageData(O, 0, 0); return out;
  }
  function tampilkanKanvas(cv, cls) { cv.style.width = '100%'; cv.style.height = 'auto'; cv.className = cls || 'rounded border border-outline-variant/50 bg-white'; return cv; }

  TPL.gerbang = function (host, d, ctx, muat) {
    var t = d.templat, tulis = SKD.can('template.write'), B = t.engine === 'B', pustaka = !!(t.catatan && t.catatan.pustaka), amb = ambang();
    var hasil = null; /* {skor, halamanAsli, halamanHasil, ringkas[]} dari perbandingan terakhir di layar ini */
    var sudah = t.fidelity === 'Terverifikasi';

    host.innerHTML = '<div class="grid grid-cols-1 lg:grid-cols-3 gap-4"><section class="card min-w-0 lg:col-span-1"><h2 class="text-headline-sm mb-2">Status</h2><div class="flex flex-wrap gap-2 mb-2">' + TPL.bFid(t.fidelity) + '</div>' +
      '<p class="text-body-sm text-on-surface-variant">Skor terakhir: <b>' + (t.skor !== '' && t.skor !== undefined && t.skor !== null ? esc(String(t.skor)) + '%' : '–') + '</b> · ambang lulus otomatis ' + amb + '%</p>' +
      '<p class="text-body-sm text-on-surface-variant mt-3">' + (sudah ? 'Template ini sudah terverifikasi. Mengubah penanda atau koordinat akan mengulang gerbang.' :
        'Gerbang menilai seberapa mirip hasil template dengan dokumen aslinya. Skor di bawah ambang tidak otomatis gagal, tetapi wajib ditinjau dan disetujui oleh Superadmin dengan alasan tertulis.') + '</p>' +
      (B ? '<p class="text-body-sm text-on-surface-variant mt-3">' + ic('picture_as_pdf', '!text-[18px] align-middle') + ' Untuk template PDF, pembanding adalah PDF asli melawan hasil komposisi dengan data contoh. Tanpa koordinat, gerbang selalu meminta tinjauan.</p>' : '') + '</section>' +
      '<section class="card min-w-0 lg:col-span-2" data-isi></section></div><section class="card mt-4 hidden" data-persetujuan></section>';
    var isi = $('[data-isi]', host), setuju = $('[data-persetujuan]', host);

    function bandingkan(bytesA, bytesB, ket) {
      isi.innerHTML = '<div class="flex items-center gap-2 text-body-md">' + ic('hourglass_top') + ' Membandingkan…</div>' + UI.skel(1, 200);
      return rasterPdf(bytesA).then(function (ra) {
        var ukuran = ra.kanvas.map(function (c) { return { w: c.width, h: c.height }; });
        return rasterPdf(bytesB, ukuran).then(function (rb) {
          var n = Math.max(ra.total, rb.total), jumlah = Math.max(ra.kanvas.length, rb.kanvas.length), tot = 0, baris = [];
          for (var i = 0; i < jumlah; i++) {
            var s = ra.kanvas[i] && rb.kanvas[i] ? skorHalaman(ra.kanvas[i], rb.kanvas[i]) : 0;
            tot += s; baris.push({ no: i + 1, skor: s, a: ra.kanvas[i], b: rb.kanvas[i] });
          }
          var skor = jumlah ? Math.round(tot / jumlah * 10) / 10 : 0;
          hasil = { skor: skor, halamanAsli: ra.total, halamanHasil: rb.total, ringkas: baris.map(function (r) { return { no: r.no, skor: Math.round(r.skor * 10) / 10 }; }) };
          gambarHasil(baris, ket, n);
        });
      });
    }

    function gambarHasil(baris, ket, n) {
      var lulus = hasil.skor >= amb && hasil.halamanAsli === hasil.halamanHasil;
      isi.innerHTML = '<div class="flex flex-wrap items-center gap-3 mb-3"><span class="text-display-lg font-bold ' + (lulus ? 'text-ok' : 'text-warn') + '">' + hasil.skor + '%</span>' +
        '<div><p class="text-label-lg">' + (lulus ? 'Mencapai ambang ' + amb + '%' : 'Di bawah ambang ' + amb + '%') + '</p><p class="text-body-sm text-on-surface-variant">' + esc(ket || '') + ' Halaman: ' + hasil.halamanAsli + ' asli, ' + hasil.halamanHasil + ' hasil' +
        (hasil.halamanAsli !== hasil.halamanHasil ? ' <b class="text-error">(jumlah halaman berbeda)</b>' : '') + (n > MAKS_HAL ? ' · dinilai ' + MAKS_HAL + ' halaman pertama' : '') + '.</p></div></div>' +
        '<div class="grid grid-cols-3 gap-2 text-label-sm text-on-surface-variant mb-1"><span>Asli</span><span>Hasil</span><span>Selisih (merah)</span></div><div data-hal class="grid gap-3"></div>' +
        (tulis ? '<div class="mt-4 flex justify-end"><button class="btn btn-primary" data-catat>' + ic('fact_check', '!text-[18px]') + ' Catat hasil perbandingan</button></div>' : '');
      var wad = $('[data-hal]', isi);
      baris.forEach(function (r) {
        var rw = document.createElement('div'); rw.className = 'grid grid-cols-3 gap-2 items-start';
        [r.a, r.b, r.a && r.b ? kanvasSelisih(r.a, r.b) : null].forEach(function (cv) {
          var c = document.createElement('div');
          if (cv) c.appendChild(tampilkanKanvas(cv)); else c.innerHTML = '<div class="rounded border border-dashed border-error p-3 text-body-sm text-error">Halaman tidak ada</div>';
          rw.appendChild(c);
        });
        var cap = document.createElement('p'); cap.className = 'col-span-3 text-body-sm text-on-surface-variant'; cap.textContent = 'Halaman ' + r.no + ': kemiripan ' + (Math.round(r.skor * 10) / 10) + '%'; rw.appendChild(cap);
        wad.appendChild(rw);
      });
      var cat = $('[data-catat]', isi);
      if (cat) cat.addEventListener('click', function (ev) {
        var pulih = TPL.sibuk(ev.currentTarget, 'Mencatat…');
        SKD.api('gateSimpan', { idTemplate: t.id, skor: hasil.skor, halamanAsli: hasil.halamanAsli, halamanHasil: hasil.halamanHasil, ringkas: hasil.ringkas }).then(function (r) {
          pulih(); SKD.toast(r.status === 'Lulus_Otomatis' ? 'Lulus otomatis. Lanjutkan dengan persetujuan visual.' : 'Perlu tinjauan. Periksa lalu setujui dengan alasan tertulis.', r.status === 'Lulus_Otomatis' ? 'ok' : 'info');
          SKD.invalidasi('templatList'); t.fidelity = r.status; t.skor = hasil.skor; panelSetuju(r.status);
        }, function (e) { pulih(); SKD.galat(e); });
      });
    }

    function panelSetuju(status) {
      if (!tulis) return;
      var perlu = status === 'Perlu_Tinjauan';
      setuju.classList.remove('hidden');
      setuju.innerHTML = '<h2 class="text-headline-sm mb-2">Persetujuan visual</h2><p class="text-body-sm text-on-surface-variant mb-3">Setelah memeriksa kolom Asli, Hasil, dan Selisih di atas, putuskan apakah hasil template layak dipakai. ' +
        (perlu ? 'Karena status <b>Perlu tinjauan</b>, alasan wajib diisi dan tercatat di Audit Log.' : 'Alasan boleh dikosongkan.') + '</p>' +
        '<label class="flex items-start gap-2 text-body-md mb-3"><input type="checkbox" data-cek class="w-5 h-5 mt-0.5 accent-[rgb(var(--primary))]"> <span>Saya sudah memeriksa tata letak, huruf, tabel, dan posisi kotak tanda tangan serta QR, dan hasilnya sesuai dokumen asli.</span></label>' +
        '<label class="lbl" for="gs-a">Alasan' + (perlu ? ' (wajib)' : '') + '</label><textarea class="field mb-3" id="gs-a" rows="3" maxlength="300" placeholder="Contoh: selisih hanya pada jarak antarbaris, isi dan posisi sudah sesuai."></textarea>' +
        '<button class="btn btn-primary" data-setuju disabled>' + ic('verified', '!text-[18px]') + ' Setujui dan tandai terverifikasi</button>';
      var cek = $('[data-cek]', setuju), btn = $('[data-setuju]', setuju);
      cek.addEventListener('change', function () { btn.disabled = !cek.checked; });
      btn.addEventListener('click', function () {
        var alasan = ($('#gs-a', setuju).value || '').trim();
        if (perlu && !alasan) { SKD.toast('Alasan wajib diisi untuk template yang perlu tinjauan.', 'err'); return; }
        var pulih = TPL.sibuk(btn, 'Menyimpan…');
        SKD.api('gateSetujui', { idTemplate: t.id, alasan: alasan }).then(function () { pulih(); SKD.toast('Template terverifikasi. Anda dapat mengaktifkannya di tab Ringkasan.', 'ok'); SKD.invalidasi('templatList'); muat(); }, function (e) { pulih(); SKD.galat(e); });
      });
    }

    function mulai() {
      var h = '<h2 class="text-headline-sm mb-3">Jalankan perbandingan</h2>';
      if (B) {
        var ada = ambilKotak(t).length;
        h += '<p class="text-body-md mb-3">' + (ada ? 'Ada ' + ada + ' kotak koordinat. PDF asli akan dibandingkan dengan hasil komposisi memakai data contoh.' : 'Belum ada kotak koordinat. Tanpa koordinat, hasil pasti sama dengan aslinya dan gerbang meminta tinjauan manual. Anda tetap dapat mencatat dan menyetujuinya setelah memeriksa PDF.') + '</p>' +
          '<button class="btn btn-primary" data-jalan>' + ic('compare', '!text-[18px]') + ' Bandingkan sekarang</button>';
      } else if (pustaka) {
        h += '<p class="text-body-md mb-3">Template Pustaka bawaan tidak memiliki PDF acuan. Anda dapat melihat pratinjau hasilnya dan menyetujuinya secara visual, atau mengunggah PDF acuan sendiri di bawah untuk mendapat skor.</p>' +
          '<div class="flex flex-wrap gap-2 mb-4"><button class="btn btn-soft" data-pra>' + ic('visibility', '!text-[18px]') + ' Lihat pratinjau hasil</button>' + (tulis ? '<button class="btn btn-soft" data-tinjau>' + ic('fact_check', '!text-[18px]') + ' Lanjut ke persetujuan visual</button>' : '') + '</div>' +
          unggahAcuanHtml();
      } else {
        h += '<p class="text-body-md mb-3">Unggah <b>PDF acuan</b> (hasil cetak dokumen asli dari Word atau Excel Anda). Sistem membandingkannya dengan hasil template ini halaman demi halaman.</p>' + unggahAcuanHtml();
      }
      isi.innerHTML = h; pasangMulai();
    }
    function unggahAcuanHtml() {
      return tulis ? '<div class="rounded-xl bg-surface-container-low p-3"><label class="lbl" for="ga-b">PDF acuan</label><input class="field mb-2" id="ga-b" type="file" accept="application/pdf,.pdf">' +
        '<div class="flex flex-wrap gap-2"><button class="btn btn-primary" data-acuan>' + ic('upload_file', '!text-[18px]') + ' Unggah dan bandingkan</button><button class="btn btn-soft" data-ada>' + ic('compare', '!text-[18px]') + ' Pakai acuan yang sudah diunggah</button></div><p class="text-body-sm text-on-surface-variant mt-2" data-ket></p></div>'
        : '<p class="text-body-sm text-on-surface-variant">Hanya Superadmin yang dapat menjalankan perbandingan.</p>';
    }
    function pasangMulai() {
      var j = $('[data-jalan]', isi), pra = $('[data-pra]', isi), tj = $('[data-tinjau]', isi), ac = $('[data-acuan]', isi), ada = $('[data-ada]', isi);
      if (j) j.addEventListener('click', function (ev) {
        var pulih = TPL.sibuk(ev.currentTarget, 'Memproses…'), kotak = ambilKotak(t);
        ambilBerkas(t.id, 'asli').then(function (asli) {
          return SKD.engineB.komposisi(dataContoh(t, kotak, asli), { pratinjau: true }).then(function (out) { return bandingkan(asli, out, 'PDF asli melawan hasil komposisi data contoh.'); });
        }).then(pulih, function (e) { pulih(); mulai(); SKD.galat(e); });
      });
      if (pra) pra.addEventListener('click', function () { TPL.pratinjauUji(t); });
      if (tj) tj.addEventListener('click', function () { panelSetuju('Perlu_Tinjauan'); setuju.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
      if (ada) ada.addEventListener('click', function (ev) { dariAcuan(ev.currentTarget); });
      if (ac) ac.addEventListener('click', function (ev) {
        var f = $('#ga-b', isi).files[0];
        if (!f) { SKD.toast('Pilih PDF acuan dulu.', 'err'); return; }
        if (!/\.pdf$/i.test(f.name)) { SKD.toast('Acuan harus berformat PDF.', 'err'); return; }
        var pulih = TPL.sibuk(ev.currentTarget, 'Mengunggah…');
        TPL.unggah(f, { tujuan: 'ACUAN', idTemplate: t.id }, function (i, n) { $('[data-ket]', isi).textContent = 'Mengirim potongan ' + i + ' dari ' + n + '…'; })
          .then(function () { pulih(); return dariAcuan(ev.currentTarget); }).catch(function (e) { pulih(); SKD.galat(e); });
      });
    }
    function dariAcuan(tombol) {
      var pulih = TPL.sibuk(tombol, 'Membandingkan…');
      return Promise.all([ambilBerkas(t.id, 'acuan'), SKD.api('templatUji', { idTemplate: t.id }, { timeout: 150000 })]).then(function (r) {
        return bandingkan(r[0], U.b64ToBytes(r[1].pdfB64), 'PDF acuan melawan hasil template.');
      }).then(pulih, function (e) { pulih(); SKD.galat(e); });
    }

    mulai();
    if (t.fidelity === 'Perlu_Tinjauan' || t.fidelity === 'Lulus_Otomatis') panelSetuju(t.fidelity);
  };
})(window);
