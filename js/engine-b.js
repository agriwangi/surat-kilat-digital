/* Surat Kilat Digital v2.2 — Engine B di peramban: komposisi PDF (pdf-lib + QR murni JS) & penampil PDF (pdf.js). */
(function (w) {
  'use strict';
  var SKD = w.SKD, U = SKD.util, esc = SKD.esc;

  var dimuat = {};
  SKD.muat = function (src) {
    if (dimuat[src]) return dimuat[src];
    dimuat[src] = new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { delete dimuat[src]; no(new Error('Gagal memuat ' + src)); }; document.head.appendChild(s); });
    return dimuat[src];
  };
  SKD.muatPdfLib = function () { return w.PDFLib ? Promise.resolve() : SKD.muat('/js/vendor/pdf-lib.min.js'); };
  SKD.muatQr = function () { return w.qrcode ? Promise.resolve() : SKD.muat('/js/vendor/qrcode.js'); };
  SKD.muatPdfJs = function () {
    return (w.pdfjsLib ? Promise.resolve() : SKD.muat('/js/vendor/pdf.min.js')).then(function () { w.pdfjsLib.GlobalWorkerOptions.workerSrc = '/js/vendor/pdf.worker.min.js'; });
  };

  function aman(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/\t/g, '    ')
      .replace(/[^\n\x20-\x7E -ÿ]/g, '?');
  }
  function nilaiBidang(k, data) {
    var sk = (data.skema && data.skema.bidang) || [], b = sk.filter(function (x) { return x.kunci === k.kunci; })[0] || {}, v = (data.isian || {})[k.kunci];
    if (Array.isArray(v)) return v.map(function (r) { return Object.keys(r).map(function (c) { return r[c]; }).join(' | '); }).join('\n');
    v = v === undefined || v === null ? '' : String(v);
    if (b.tipe === 'tanggal' && /^\d{4}-\d{2}-\d{2}$/.test(v)) return U.tgl(v);
    if (b.tipe === 'angka' && v !== '' && isFinite(Number(v.replace(/\./g, '').replace(',', '.')))) return U.angka(Number(v.replace(/\./g, '').replace(',', '.')));
    return v;
  }
  function slotDari(data, no) { return (data.slot || []).filter(function (z) { return Number(z.slot) === Number(no || 1); })[0] || {}; }
  function teksKotak(k, data) {
    switch (k.jenis) {
      case 'BIDANG': return nilaiBidang(k, data);
      case 'NOMOR': return data.nomor || '';
      case 'TANGGAL': return data.tanggal ? U.tgl(data.tanggal) : '';
      case 'KODE': return data.kode || '';
      case 'NAMA': return slotDari(data, k.slot).nama || '';
      case 'JABATAN': return slotDari(data, k.slot).jabatan || '';
      case 'NIP': return slotDari(data, k.slot).nip || '';
      default: return '';
    }
  }
  SKD.engineB = {
    teksKotak: teksKotak,
    /* data: {pdfB64|pdfBytes, koordinat:{kotak[]}, isian, skema, slot, nomor, tanggal, kode, url, spesimen:{slot:{mime,b64}}}; opsi {pratinjau:true} */
    komposisi: function (data, opsi) {
      opsi = opsi || {};
      return Promise.all([SKD.muatPdfLib(), SKD.muatQr()]).then(function () {
        var P = w.PDFLib, bytes = data.pdfBytes || U.b64ToBytes(data.pdfB64);
        return P.PDFDocument.load(bytes, { ignoreEncryption: false }).then(function (doc) {
          return doc.embedFont(P.StandardFonts.Helvetica).then(function (font) {
            var pages = doc.getPages(), kotak = (data.koordinat && data.koordinat.kotak) || [], tugas = [];
            kotak.forEach(function (k) {
              var pg = pages[(Number(k.halaman) || 1) - 1]; if (!pg) return;
              var sz = pg.getSize(), W = sz.width, H = sz.height, bx = k.x * W, bw = k.w * W, bh = k.h * H, by = H - (k.y + k.h) * H;
              if (k.jenis === 'QR') {
                if (!data.url && !opsi.pratinjau) throw new Error('Alamat verifikasi kosong. Isi DOMAIN_PAGES di Pengaturan.');
                var q = w.qrcode(0, 'M'); q.addData(data.url || 'https://contoh.invalid/v/PRATINJAU'); q.make();
                var n = q.getModuleCount(), sisi = Math.min(bw, bh), cell = sisi / (n + 4), ox = bx + (bw - sisi) / 2, oy = by + (bh - sisi) / 2;
                pg.drawRectangle({ x: ox, y: oy, width: sisi, height: sisi, color: P.rgb(1, 1, 1) });
                for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) pg.drawRectangle({ x: ox + (c + 2) * cell, y: oy + sisi - (r + 3) * cell, width: cell + 0.15, height: cell + 0.15, color: P.rgb(0, 0, 0) });
                return;
              }
              if (k.jenis === 'TTD') {
                var sp = data.spesimen && data.spesimen[k.slot || 1];
                if (!sp) { if (opsi.pratinjau) { pg.drawRectangle({ x: bx, y: by, width: bw, height: bh, borderColor: P.rgb(0.2, 0.4, 0.8), borderWidth: 0.8, borderDashArray: [3, 3] }); pg.drawText('TTD', { x: bx + 3, y: by + bh / 2 - 4, size: 8, font: font, color: P.rgb(0.2, 0.4, 0.8) }); } return; }
                var by8 = U.b64ToBytes(sp.b64), emb = /png/i.test(sp.mime) ? doc.embedPng(by8) : doc.embedJpg(by8);
                tugas.push(emb.then(function (im) { var s = Math.min(bw / im.width, bh / im.height), dw = im.width * s, dh = im.height * s; pg.drawImage(im, { x: bx + (bw - dw) / 2, y: by + (bh - dh) / 2, width: dw, height: dh }); }));
                return;
              }
              var teks = aman(teksKotak(k, data)); if (!teks) return;
              var fs = Number(k.ukuranFont) || 11, lh = fs * 1.2, baris = [];
              teks.split('\n').forEach(function (para) {
                var kata = para.split(' '), cur = '';
                kata.forEach(function (kt) { var t = cur ? cur + ' ' + kt : kt; if (font.widthOfTextAtSize(t, fs) <= bw || !cur) cur = t; else { baris.push(cur); cur = kt; } });
                baris.push(cur);
              });
              var maksBaris = Math.max(1, Math.floor(bh / lh)); if (baris.length > maksBaris) { while (baris.length > 1 && (baris.length > maksBaris)) baris.pop(); }
              baris.forEach(function (l, i) {
                var lw = font.widthOfTextAtSize(l, fs), x = k.rata === 'tengah' ? bx + (bw - lw) / 2 : k.rata === 'kanan' ? bx + bw - lw : bx;
                pg.drawText(l, { x: x, y: by + bh - fs - i * lh, size: fs, font: font, color: P.rgb(0, 0, 0) });
              });
            });
            return Promise.all(tugas).then(function () { return doc.save(); });
          });
        });
      });
    },
    /* Gabungkan lampiran PDF (Hybrid Bundle) ke belakang dokumen utama */
    gabung: function (utamaBytes, lampiranBytesList) {
      return SKD.muatPdfLib().then(function () {
        var P = w.PDFLib;
        return P.PDFDocument.load(utamaBytes).then(function (doc) {
          var p = Promise.resolve();
          lampiranBytesList.forEach(function (lb) { p = p.then(function () { return P.PDFDocument.load(lb).then(function (l) { return doc.copyPages(l, l.getPageIndices()); }).then(function (hs) { hs.forEach(function (h) { doc.addPage(h); }); }); }); });
          return p.then(function () { return doc.save(); });
        });
      });
    }
  };

  /* ---- penampil PDF (pdf.js): render semua halaman sebagai kanvas ---- */
  SKD.pdf = {
    tampil: function (host, bytes, opsi) {
      opsi = opsi || {};
      host.innerHTML = '<div class="skel" style="height:320px"></div>';
      return SKD.muatPdfJs().then(function () {
        return w.pdfjsLib.getDocument({ data: bytes.slice ? bytes.slice(0) : bytes, isEvalSupported: false, disableFontFace: false }).promise;
      }).then(function (pdf) {
        host.innerHTML = ''; var lebar = Math.min(host.clientWidth || 600, opsi.maks || 900), ratio = Math.min(w.devicePixelRatio || 1, 2), hasil = { pdf: pdf, kanvas: [] }, p = Promise.resolve();
        for (var i = 1; i <= pdf.numPages; i++) (function (no) {
          p = p.then(function () { return pdf.getPage(no); }).then(function (pg) {
            var v0 = pg.getViewport({ scale: 1 }), sk = lebar / v0.width, v = pg.getViewport({ scale: sk * ratio });
            var wrap = document.createElement('div'); wrap.className = 'relative mx-auto mb-3 shadow-md bg-white'; wrap.style.width = (v.width / ratio) + 'px'; wrap.setAttribute('data-hal', no);
            var cv = document.createElement('canvas'); cv.width = v.width; cv.height = v.height; cv.style.width = '100%'; cv.style.display = 'block'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Halaman ' + no);
            wrap.appendChild(cv); host.appendChild(wrap); hasil.kanvas.push({ wrap: wrap, canvas: cv, no: no });
            return pg.render({ canvasContext: cv.getContext('2d'), viewport: v }).promise;
          });
        })(i);
        return p.then(function () { return hasil; });
      });
    }
  };
})(window);
