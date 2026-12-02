/* Surat Kilat Digital v2.2 — ekspor Excel (.xlsx murni JS) dan PDF (pdf-lib) di peramban */
(function (w) {
  'use strict';
  var SKD = w.SKD, U = SKD.util;
  var X = SKD.ekspor = {};

  /* ---- CRC32 + ZIP tanpa kompresi ---- */
  var T = null;
  function crc(u8) { if (!T) { T = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; } } var r = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) r = T[(r ^ u8[i]) & 255] ^ (r >>> 8); return (r ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var enc = new TextEncoder(), parts = [], cen = [], off = 0;
    function u16(v) { return [v & 255, (v >> 8) & 255]; } function u32(v) { return [v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255]; }
    files.forEach(function (f) {
      var nm = enc.encode(f.n), d = enc.encode(f.d), cr = crc(d);
      var lh = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(cr), u32(d.length), u32(d.length), u16(nm.length), u16(0));
      parts.push(new Uint8Array(lh), nm, d);
      cen.push({ nm: nm, cr: cr, len: d.length, off: off }); off += lh.length + nm.length + d.length;
    });
    var cs = off;
    cen.forEach(function (c) {
      var h = [].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(c.cr), u32(c.len), u32(c.len), u16(c.nm.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(c.off));
      parts.push(new Uint8Array(h), c.nm); off += h.length + c.nm.length;
    });
    var end = [].concat(u32(0x06054b50), u16(0), u16(0), u16(cen.length), u16(cen.length), u32(off - cs), u32(cs), u16(0));
    parts.push(new Uint8Array(end));
    var tot = parts.reduce(function (a, p) { return a + p.length; }, 0), out = new Uint8Array(tot), p0 = 0;
    parts.forEach(function (p) { out.set(p, p0); p0 += p.length; });
    return out;
  }
  function xe(s) { return String(s === null || s === undefined ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function kol(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }

  /* header: ['A','B']; rows: [[...]] ; opsi {sheet, judul, lebar:[..]} */
  X.xlsxBytes = function (header, rows, opsi) {
    opsi = opsi || {}; var nama = String(opsi.sheet || 'Data').replace(/[\\\/\?\*\[\]:]/g, ' ').slice(0, 31), r = 1, sd = '';
    function sel(c, v, st) { if (typeof v === 'number' && isFinite(v)) return '<c r="' + c + '" s="' + st + '"><v>' + v + '</v></c>'; return '<c r="' + c + '" t="inlineStr" s="' + st + '"><is><t xml:space="preserve">' + xe(v) + '</t></is></c>'; }
    if (opsi.judul) { sd += '<row r="1"><c r="A1" t="inlineStr" s="3"><is><t>' + xe(opsi.judul) + '</t></is></c></row>'; r = 3; }
    sd += '<row r="' + r + '">' + header.map(function (h, i) { return sel(kol(i) + r, h, 1); }).join('') + '</row>';
    rows.forEach(function (row, ri) { var rr = r + 1 + ri; sd += '<row r="' + rr + '">' + header.map(function (h, i) { return sel(kol(i) + rr, row[i], 2); }).join('') + '</row>'; });
    var cols = '<cols>' + header.map(function (h, i) { var wd = (opsi.lebar && opsi.lebar[i]) || Math.min(60, Math.max(10, String(h).length + 4, rows.slice(0, 50).reduce(function (a, rw) { return Math.max(a, String(rw[i] === undefined ? '' : rw[i]).length + 2); }, 0))); return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + wd + '" customWidth="1"/>'; }).join('') + '</cols>';
    var sheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="' + r + '" topLeftCell="A' + (r + 1) + '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' + cols + '<sheetData>' + sd + '</sheetData></worksheet>';
    var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF004BA8"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf fontId="2" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
    return zip([
      { n: '[Content_Types].xml', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
      { n: '_rels/.rels', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { n: 'xl/workbook.xml', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="' + xe(nama) + '" sheetId="1" r:id="rId1"/></sheets></workbook>' },
      { n: 'xl/_rels/workbook.xml.rels', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { n: 'xl/styles.xml', d: styles }, { n: 'xl/worksheets/sheet1.xml', d: sheet }
    ]);
  };
  X.xlsx = function (berkas, header, rows, opsi) { U.unduh(berkas, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', X.xlsxBytes(header, rows, opsi)); };

  /* ---- PDF tabel (pdf-lib, A4 lanskap) ---- */
  function aman(s) { return String(s === null || s === undefined ? '' : s).replace(/[^\x20-\x7E -ÿ]/g, '?').replace(/\s+/g, ' '); }
  X.pdfBytes = function (judul, sub, header, rows, opsi) {
    opsi = opsi || {};
    return (SKD.muatPdfLib ? SKD.muatPdfLib() : Promise.resolve()).then(function () { var P = w.PDFLib; if (!P) throw new Error('Pustaka PDF belum termuat.'); return pdfIsi(P, judul, sub, header, rows, opsi); });
  };
  function pdfIsi(P, judul, sub, header, rows, opsi) {
    return P.PDFDocument.create().then(function (doc) {
      return Promise.all([doc.embedFont(P.StandardFonts.Helvetica), doc.embedFont(P.StandardFonts.HelveticaBold)]).then(function (f) {
        var reg = f[0], bold = f[1], PW = 841.89, PH = 595.28, M = 36, lebarTot = PW - 2 * M, n = header.length;
        var rel = opsi.lebar || header.map(function () { return 1; }), sum = rel.reduce(function (a, b) { return a + b; }, 0), cw = rel.map(function (r) { return lebarTot * r / sum; });
        var halaman = [], pg, y;
        function baru() { pg = doc.addPage([PW, PH]); halaman.push(pg); y = PH - M; pg.drawText(aman(judul), { x: M, y: y - 14, size: 14, font: bold, color: P.rgb(0, 0.29, 0.66) }); y -= 20; if (sub) { pg.drawText(aman(sub), { x: M, y: y - 8, size: 8.5, font: reg, color: P.rgb(0.3, 0.3, 0.3) }); y -= 16; } y -= 4; kepala(); }
        function kepala() { pg.drawRectangle({ x: M, y: y - 16, width: lebarTot, height: 18, color: P.rgb(0, 0.29, 0.66) }); var x = M; header.forEach(function (h, i) { pg.drawText(aman(h), { x: x + 4, y: y - 11, size: 8.5, font: bold, color: P.rgb(1, 1, 1) }); x += cw[i]; }); y -= 18; }
        function pecah(teks, lebar, ukuran) { var kata = aman(teks).split(' '), baris = [], cur = ''; kata.forEach(function (k) { var t = cur ? cur + ' ' + k : k; if (reg.widthOfTextAtSize(t, ukuran) <= lebar) cur = t; else { if (cur) baris.push(cur); while (reg.widthOfTextAtSize(k, ukuran) > lebar && k.length > 1) { var j = k.length; while (j > 1 && reg.widthOfTextAtSize(k.slice(0, j), ukuran) > lebar) j--; baris.push(k.slice(0, j)); k = k.slice(j); } cur = k; } }); if (cur) baris.push(cur); return baris.slice(0, 4); }
        baru();
        rows.forEach(function (r, ri) {
          var sel = r.map(function (v, i) { return pecah(v, cw[i] - 8, 8); }), tinggi = Math.max.apply(null, sel.map(function (b) { return b.length; })) * 10 + 6;
          if (y - tinggi < M + 18) baru();
          if (ri % 2 === 1) pg.drawRectangle({ x: M, y: y - tinggi, width: lebarTot, height: tinggi, color: P.rgb(0.94, 0.96, 1) });
          var x = M; sel.forEach(function (b, i) { b.forEach(function (l, li) { pg.drawText(l, { x: x + 4, y: y - 10 - li * 10, size: 8, font: reg, color: P.rgb(0.07, 0.11, 0.16) }); }); x += cw[i]; });
          y -= tinggi;
        });
        halaman.forEach(function (p, i) { p.drawText(aman(SKD.cfg.NAMA_APP + ' ' + SKD.cfg.VERSI + ' - Dibuat oleh ' + SKD.cfg.PENCIPTA + ' - Tlp. ' + SKD.cfg.TELEPON), { x: M, y: 18, size: 7.5, font: reg, color: P.rgb(0.4, 0.4, 0.4) }); p.drawText('Hal. ' + (i + 1) + '/' + halaman.length, { x: PW - M - 44, y: 18, size: 7.5, font: reg, color: P.rgb(0.4, 0.4, 0.4) }); });
        return doc.save();
      });
    });
  };
  X.pdf = function (berkas, judul, sub, header, rows, opsi) { return X.pdfBytes(judul, sub, header, rows, opsi).then(function (b) { U.unduh(berkas, 'application/pdf', b); }); };
})(window);
