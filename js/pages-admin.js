/* Surat Kilat Digital v2.2 — Pengaturan, Pengguna, Status Sistem, Master Data
   Pencipta: A Mustopa F — Tlp. 085956686001 */
(function (w) {
  'use strict';
  var SKD = w.SKD, esc = SKD.esc, ic = SKD.ic, $ = SKD.$, $$ = SKD.$$, U = SKD.util, UI = SKD.ui;

  function opsi(arr, sel, kosong) {
    return (kosong !== undefined ? '<option value="">' + esc(kosong) + '</option>' : '') + arr.map(function (x) {
      var v = typeof x === 'object' ? x.v : x, l = typeof x === 'object' ? x.l : x;
      return '<option value="' + esc(v) + '"' + (String(v) === String(sel === undefined || sel === null ? '' : sel) ? ' selected' : '') + '>' + esc(l) + '</option>';
    }).join('');
  }
  function tabBar(base, daftar, aktif) {
    return '<div class="flex gap-1 overflow-x-auto border-b border-outline-variant/50 mb-4" role="tablist">' + daftar.map(function (t) {
      var on = t.id === aktif;
      return '<a role="tab" aria-selected="' + on + '" href="#' + base + '?tab=' + t.id + '" class="px-4 py-2.5 text-label-lg whitespace-nowrap border-b-2 ' + (on ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant hover:text-on-surface') + '">' + esc(t.l) + '</a>';
    }).join('') + '</div>';
  }
  function bidang(id, label, html, hint) {
    return '<div><label class="lbl" for="' + id + '">' + esc(label) + '</label>' + html + (hint ? '<p class="text-body-sm text-on-surface-variant mt-1">' + esc(hint) + '</p>' : '') + '</div>';
  }
  function unitOpsi() {
    var M = (SKD.state.boot && SKD.state.boot.master) || {};
    return (M.unit || []).map(function (u) { return { v: u.ID_Unit, l: u.Kode_Unit + ' — ' + u.Nama_Unit }; });
  }
  function bacaForm(root) {
    var o = {};
    $$('[name]', root).forEach(function (i) { o[i.name] = i.type === 'checkbox' ? i.checked : i.value; });
    return o;
  }
  function tombolSibuk(b, teks) { var lama = b.innerHTML; b.disabled = true; b.textContent = teks; return function () { b.disabled = false; b.innerHTML = lama; }; }

  /* ================= PENGATURAN ================= */
  var PENGATURAN = [
    { j: 'Instansi', i: 'apartment', f: [
      { k: 'NAMA_INSTANSI', l: 'Nama instansi', t: 'teks' },
      { k: 'DOMAIN_PAGES', l: 'Domain frontend (Cloudflare Pages)', t: 'teks', h: 'Contoh: https://surat-anda.pages.dev (tanpa garis miring di akhir). Dipakai untuk tautan dan kode QR verifikasi.' },
      { k: 'GOOGLE_CLIENT_ID_PUBLIK', l: 'Google Client ID (opsional)', t: 'teks', h: 'Isi bila memakai Masuk dengan Google. Nilai ini publik, bukan rahasia.' }
    ] },
    { j: 'Masuk dan keamanan', i: 'shield_lock', f: [
      { k: 'AUTH_MODE', l: 'Cara masuk', t: 'pilih', o: [{ v: 'SANDI', l: 'Username dan kata sandi' }, { v: 'GOOGLE', l: 'Akun Google' }, { v: 'KEDUANYA', l: 'Keduanya' }] },
      { k: 'BYPASS_SUPERADMIN', l: 'Persetujuan darurat Superadmin', t: 'pilih', o: [{ v: 'false', l: 'Nonaktif (disarankan)' }, { v: 'true', l: 'Aktif' }], h: 'Bila aktif, Superadmin dapat menyetujui surat tanpa PIN pejabat dengan alasan tertulis. Setiap penggunaan tercatat di Audit Log.' }
    ] },
    { j: 'Dokumen dan penomoran', i: 'description', f: [
      { k: 'PENOMORAN_SAAT', l: 'Nomor surat diberikan', t: 'pilih', o: [{ v: 'DISETUJUI', l: 'Saat disetujui (tanpa nomor hangus)' }, { v: 'DIAJUKAN', l: 'Saat diajukan' }] },
      { k: 'KOMPOSISI_PDF', l: 'Tempat menyusun PDF akhir', t: 'pilih', o: [{ v: 'PERAMBAN', l: 'Peramban (mendukung Engine B dan Hybrid)' }, { v: 'SERVER', l: 'Server Apps Script' }] },
      { k: 'AMBANG_FIDELITY', l: 'Ambang Gerbang Fidelitas (%)', t: 'angka', min: 90, maks: 100, langkah: 0.1, h: 'Template aktif otomatis bila skor kemiripan visual mencapai ambang ini. Rentang 90–100.' },
      { k: 'AMBANG_KEMBAR', l: 'Ambang deteksi template kembar', t: 'angka', min: 0.5, maks: 1, langkah: 0.01, h: 'Rentang 0,5–1. Bawaan 0,85.' }
    ] },
    { j: 'Operasional', i: 'schedule', f: [
      { k: 'BACKUP_HARI', l: 'Cadangan otomatis tiap (hari)', t: 'angka', min: 1, maks: 365, langkah: 1 },
      { k: 'RETENSI_PERINGATAN_HARI', l: 'Peringatan retensi (hari sebelum jatuh tempo)', t: 'angka', min: 1, maks: 365, langkah: 1 },
      { k: 'SLA_PERSETUJUAN_HARI', l: 'Batas waktu persetujuan (hari)', t: 'angka', min: 1, maks: 30, langkah: 1 }
    ] },
    { j: 'Asisten AI (opsional)', i: 'auto_awesome', f: [
      { k: 'AI_AKTIF', l: 'Saran AI untuk penandaan template', t: 'pilih', o: [{ v: 'false', l: 'Nonaktif' }, { v: 'true', l: 'Aktif' }], h: 'Data pribadi disamarkan sebelum dikirim. Kunci GEMINI_API_KEY diisi lewat Script Properties, tidak pernah lewat halaman ini.', ai: true }
    ] },
    { j: 'Landing page', i: 'web', f: [
      { k: 'LANDING_JSON', l: 'Isi landing page (JSON)', t: 'json', h: 'Kunci yang dikenali: judul, subjudul, fitur (daftar berisi judul dan teks). Kosongkan untuk memakai teks bawaan.' }
    ] }
  ];
  var CONTOH_LANDING = '{\n  "judul": "Surat Kilat Digital",\n  "subjudul": "Buat, setujui, terbitkan, dan verifikasi surat dalam satu tempat.",\n  "fitur": [\n    { "judul": "Persetujuan PIN", "teks": "Pejabat menyetujui dengan PIN enam digit." }\n  ]\n}';

  function pengaturanUmum(el, host, ctx) {
    SKD.api('settingsGet', {}).then(function (d) {
      if (!ctx.masihAktif()) return;
      var tulis = SKD.can('settings.write'), rahasia = d._rahasia || {};
      var h = '<form data-set class="space-y-5">';
      PENGATURAN.forEach(function (g) {
        h += '<section class="card"><h2 class="text-headline-sm flex items-center gap-2 mb-4">' + ic(g.i, 'text-primary') + esc(g.j) + '</h2><div class="grid gap-4 md:grid-cols-2">';
        g.f.forEach(function (f) {
          var nilai = d[f.k] ? String(d[f.k].nilai === undefined || d[f.k].nilai === null ? '' : d[f.k].nilai) : '';
          var id = 'set-' + f.k, dis = tulis ? '' : ' disabled', ctl;
          if (f.t === 'pilih') ctl = '<select class="field" id="' + id + '" name="' + f.k + '"' + dis + '>' + opsi(f.o, nilai) + '</select>';
          else if (f.t === 'angka') ctl = '<input class="field" id="' + id + '" name="' + f.k + '" type="number" inputmode="decimal" min="' + f.min + '" max="' + f.maks + '" step="' + f.langkah + '" value="' + esc(nilai) + '"' + dis + '>';
          else if (f.t === 'json') ctl = '<textarea class="field font-mono text-body-sm" rows="9" id="' + id + '" name="' + f.k + '" spellcheck="false" placeholder="' + esc(CONTOH_LANDING) + '"' + dis + '>' + esc(nilai) + '</textarea>';
          else ctl = '<input class="field" id="' + id + '" name="' + f.k + '" type="text" autocomplete="off" value="' + esc(nilai) + '"' + dis + '>';
          var hint = f.h || '';
          if (f.ai) hint += (hint ? ' ' : '') + (rahasia.GEMINI_API_KEY ? 'Kunci API terpasang' + (rahasia.GEMINI_MODEL ? ' (model ' + rahasia.GEMINI_MODEL + ')' : '') + '.' : 'Kunci API belum terpasang.');
          h += '<div class="' + (f.t === 'json' ? 'md:col-span-2' : '') + '">' + bidang(id, f.l, ctl, hint) + '</div>';
        });
        h += '</div></section>';
      });
      h += tulis ? '<div class="flex flex-wrap items-center justify-end gap-3 sticky bottom-[calc(72px+env(safe-area-inset-bottom))] lg:bottom-4 z-10"><p class="text-body-sm text-on-surface-variant" data-ket aria-live="polite"></p><button class="btn btn-primary" type="submit">' + ic('save', '!text-[18px]') + ' Simpan pengaturan</button></div>'
        : '<p class="text-body-sm text-on-surface-variant">Anda dapat melihat pengaturan, tetapi hanya Superadmin yang dapat mengubahnya.</p>';
      h += '</form>';
      host.innerHTML = h;
      var awal = {}; $$('[name]', host).forEach(function (i) { awal[i.name] = i.value; });
      var form = $('[data-set]', host);
      if (!tulis) return;
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var skrg = bacaForm(form), ubah = {}, n = 0;
        Object.keys(skrg).forEach(function (k) { if (String(skrg[k]).trim() !== String(awal[k]).trim()) { ubah[k] = String(skrg[k]).trim(); n++; } });
        if (!n) { SKD.toast('Tidak ada perubahan.', 'info'); return; }
        if (ubah.LANDING_JSON) { try { JSON.parse(ubah.LANDING_JSON); } catch (e) { SKD.toast('Isi landing page bukan JSON yang valid.', 'err'); $('#set-LANDING_JSON', form).focus(); return; } }
        var lanjut = ubah.BYPASS_SUPERADMIN === 'true' ? SKD.konfirmasi('Aktifkan persetujuan darurat?', 'Superadmin akan dapat menyetujui surat tanpa PIN pejabat. Gunakan hanya bila benar-benar diperlukan; setiap penggunaan dicatat di Audit Log.', 'Ya, aktifkan', true) : Promise.resolve(true);
        lanjut.then(function (ya) {
          if (!ya) return;
          var b = $('button[type=submit]', form), pulih = tombolSibuk(b, 'Menyimpan…');
          SKD.api('settingsSimpan', { nilai: ubah }).then(function (r) {
            SKD.toast(r.diubah + ' pengaturan disimpan.', 'ok');
            SKD.invalidasi('settingsGet'); SKD.invalidasi('statusSistem');
            return SKD.refreshBoot();
          }).then(function () { pulih(); if (ctx.masihAktif()) pengaturanUmum(el, host, ctx); }, function (e) { pulih(); SKD.galat(e); });
        });
      });
    }).catch(function (e) { if (!ctx.masihAktif()) return; host.innerHTML = UI.galat(e.message, 'set'); UI.pasangCoba(host, function () { host.innerHTML = UI.skel(5, 90); pengaturanUmum(el, host, ctx); }); });
  }

  /* ---------- Pengguna ---------- */
  var PERAN = [{ v: 'SUPERADMIN', l: 'Superadmin' }, { v: 'APPROVER', l: 'Approver (pejabat penyetuju)' }, { v: 'PEMOHON', l: 'Pemohon' }];
  function formPengguna(p, selesai) {
    var baru = !p, tulis = SKD.can('user.write');
    p = p || { peran: 'PEMOHON', aktif: true };
    var unit = unitOpsi();
    var m = SKD.modal({ judul: baru ? 'Tambah pengguna' : 'Ubah pengguna', lebar: 'sm:max-w-xl', isi:
      '<form data-pf class="grid gap-3" autocomplete="off">' +
        bidang('pf-nama', 'Nama lengkap', '<input class="field" id="pf-nama" name="nama" required maxlength="120" value="' + esc(p.nama || '') + '">') +
        '<div class="grid sm:grid-cols-2 gap-3">' +
          bidang('pf-email', 'Email', '<input class="field" id="pf-email" name="email" type="email" required value="' + esc(p.email || '') + '">') +
          bidang('pf-un', 'Username', '<input class="field" id="pf-un" name="username" required pattern="[a-z0-9._\\-]{3,30}" value="' + esc(p.username || '') + '">', '3–30 karakter: huruf kecil, angka, titik, strip.') +
        '</div>' +
        '<div class="grid sm:grid-cols-2 gap-3">' +
          bidang('pf-peran', 'Peran', '<select class="field" id="pf-peran" name="peran">' + opsi(PERAN, p.peran) + '</select>') +
          bidang('pf-unit', 'Unit kerja', '<select class="field" id="pf-unit" name="idUnit">' + opsi(unit, p.idUnit, '— tanpa unit —') + '</select>') +
        '</div>' +
        bidang('pf-pw', baru ? 'Kata sandi' : 'Kata sandi baru (opsional)', '<input class="field" id="pf-pw" name="password" type="password" autocomplete="new-password" minlength="8"' + (baru ? '' : '') + '>',
          baru ? 'Minimal 8 karakter. Boleh dikosongkan bila pengguna masuk dengan Google.' : (p.punyaSandi ? 'Kosongkan bila tidak ingin mengganti. Mengganti sandi memutus sesi aktif pengguna.' : 'Pengguna ini belum punya kata sandi.')) +
        '<label class="flex items-center gap-2 text-body-md"><input type="checkbox" name="aktif" class="w-5 h-5 accent-[rgb(var(--primary))]"' + (p.aktif !== false ? ' checked' : '') + '> Akun aktif</label>' +
        '<div class="flex justify-end gap-2 pt-2"><button type="button" class="btn btn-ghost" data-tutup>Batal</button>' + (tulis ? '<button class="btn btn-primary" type="submit">Simpan</button>' : '') + '</div>' +
      '</form>' });
    $('[data-pf]', m.isi).addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!tulis) return;
      var f = bacaForm(ev.target), b = $('button[type=submit]', ev.target), pulih = tombolSibuk(b, 'Menyimpan…');
      var data = { id: p.id || undefined, nama: f.nama.trim(), email: f.email.trim(), username: f.username.trim(), peran: f.peran, idUnit: f.idUnit, aktif: !!f.aktif };
      if (f.password) data.password = f.password;
      SKD.api('penggunaSimpan', data).then(function () { SKD.toast('Pengguna disimpan.', 'ok'); SKD.invalidasi('penggunaList'); SKD.tutupModal(); selesai(); }, function (e) { pulih(); SKD.galat(e); });
    });
  }
  function pengaturanPengguna(el, host, ctx) {
    var tulis = SKD.can('user.write'), unit = {};
    unitOpsi().forEach(function (u) { unit[u.v] = u.l; });
    function muat() {
      SKD.api('penggunaList', {}).then(function (list) {
        if (!ctx.masihAktif()) return;
        list = Array.isArray(list) ? list : [];
        var q = ($('[data-cari]', host) || {}).value || '';
        host.innerHTML = '<div class="flex flex-wrap items-center gap-3 mb-3"><input class="field max-w-xs" data-cari type="search" placeholder="Cari nama, email, username…" aria-label="Cari pengguna" value="' + esc(q) + '"><span class="text-body-sm text-on-surface-variant mr-auto">' + list.length + ' pengguna</span>' + (tulis ? '<button class="btn btn-primary" data-tambah>' + ic('person_add', '!text-[18px]') + ' Tambah pengguna</button>' : '') + '</div><div class="card !p-2 lg:!p-3" data-tbl></div>';
        function gambar() {
          var kata = ($('[data-cari]', host).value || '').toLowerCase();
          var rows = list.filter(function (r) { return !kata || [r.nama, r.email, r.username].join(' ').toLowerCase().indexOf(kata) >= 0; });
          var t = $('[data-tbl]', host);
          if (!rows.length) { t.innerHTML = UI.kosong('group', 'Tidak ada pengguna', kata ? 'Coba kata kunci lain.' : 'Tambahkan pengguna pertama.'); return; }
          t.innerHTML = UI.tabel([
            { l: 'Nama', f: function (r) { return '<span class="font-semibold wrapit">' + esc(r.nama) + '</span><div class="text-body-sm text-on-surface-variant wrapit">' + esc(r.email) + '</div>'; } },
            { l: 'Username', f: function (r) { return esc(r.username); }, cls: 'wrapit' },
            { l: 'Peran', f: function (r) { return '<span class="badge b-info">' + esc(r.peran) + '</span>'; } },
            { l: 'Unit', f: function (r) { return esc(unit[r.idUnit] || '–'); }, cls: 'wrapit' },
            { l: 'Sandi', f: function (r) { return r.punyaSandi ? 'Ada' : '–'; } },
            { l: 'Status', f: function (r) { return r.aktif ? '<span class="badge b-ok">Aktif</span>' : '<span class="badge b-err">Nonaktif</span>'; } },
            { l: 'Aksi', f: function (r, i) { return '<button class="btn btn-soft btn-sm" data-ubah="' + i + '">' + (tulis ? 'Ubah' : 'Lihat') + '</button>'; } }
          ], rows);
          $$('[data-ubah]', t).forEach(function (b) { b.addEventListener('click', function () { formPengguna(rows[Number(b.getAttribute('data-ubah'))], muat); }); });
        }
        gambar();
        $('[data-cari]', host).addEventListener('input', U.debounce(gambar, 150));
        var tb = $('[data-tambah]', host); if (tb) tb.addEventListener('click', function () { formPengguna(null, muat); });
      }).catch(function (e) { if (!ctx.masihAktif()) return; host.innerHTML = UI.galat(e.message, 'pg'); UI.pasangCoba(host, function () { host.innerHTML = UI.skel(5, 56); muat(); }); });
    }
    muat();
  }

  /* ---------- Status sistem ---------- */
  var NAMA_PEMICU = { pemicuNotif_: 'Pengirim notifikasi', pemicuAntreanProses_: 'Pemroses antrean dokumen', pemicuBackup_: 'Cadangan terjadwal', pemicuDisposisi_: 'Pengingat disposisi', pemicuRetensi_: 'Pengingat retensi', pemicuSementara_: 'Pembersih berkas sementara' };
  function pengaturanStatus(el, host, ctx) {
    function baris(label, nilai, ok) { return '<li class="flex items-center justify-between gap-3 py-2 border-b border-outline-variant/40 last:border-0"><span class="text-body-md wrapit">' + esc(label) + '</span><span class="shrink-0">' + nilai + '</span></li>'; }
    function lencana(ok, ya, tidak) { return '<span class="badge ' + (ok ? 'b-ok' : 'b-err') + '">' + esc(ok ? ya : tidak) + '</span>'; }
    function muat() {
      SKD.api('statusSistem', {}, { timeout: 45000 }).then(function (d) {
        if (!ctx.masihAktif()) return;
        var sehat = d.skemaLengkap && d.pemicu.every(function (p) { return p.aktif; }) && d.antrean.notifGagal === 0 && d.antrean.prosesGagal === 0;
        host.innerHTML = '<div class="flex flex-wrap items-center gap-3 mb-4"><div class="mr-auto"><p class="text-label-lg">' + (sehat ? lencana(true, 'Semua normal', '') : '<span class="badge b-warn">Perlu perhatian</span>') + '</p><p class="text-body-sm text-on-surface-variant mt-1">Surat Kilat Digital ' + esc(d.versi) + ' · skema ' + esc(d.skemaVersi || '–') + '</p></div><button class="btn btn-soft" data-muat>' + ic('refresh', '!text-[18px]') + ' Muat ulang</button></div>' +
          '<div class="grid gap-4 md:grid-cols-2">' +
          '<section class="card"><h2 class="text-headline-sm mb-2">Pemicu terjadwal</h2><ul>' + d.pemicu.map(function (p) { return baris(NAMA_PEMICU[p.nama] || p.nama, lencana(p.aktif, 'Aktif', 'Belum terpasang')); }).join('') + '</ul>' +
            (d.pemicu.every(function (p) { return p.aktif; }) ? '' : '<p class="text-body-sm text-on-surface-variant mt-3">Jalankan <code>setupSuratKilatDigital</code> sekali lagi di editor Apps Script untuk memasang pemicu yang belum ada. Aman diulang.</p>') + '</section>' +
          '<section class="card"><h2 class="text-headline-sm mb-2">Antrean</h2><ul>' +
            baris('Notifikasi menunggu', esc(String(d.antrean.notifMenunggu))) + baris('Notifikasi gagal', d.antrean.notifGagal ? '<span class="badge b-err">' + d.antrean.notifGagal + '</span>' : '0') +
            baris('Proses dokumen berjalan atau menunggu', esc(String(d.antrean.prosesMenunggu))) + baris('Proses dokumen gagal', d.antrean.prosesGagal ? '<span class="badge b-err">' + d.antrean.prosesGagal + '</span>' : '0') +
            baris('Sisa kuota email hari ini', esc(String(d.kuotaEmailSisa))) + '</ul></section>' +
          '<section class="card"><h2 class="text-headline-sm mb-2">Rahasia dan domain</h2><ul>' +
            baris('TOKEN_SECRET', lencana(d.rahasiaTerpasang.TOKEN_SECRET, 'Terpasang', 'Belum')) + baris('PIN_PEPPER', lencana(d.rahasiaTerpasang.PIN_PEPPER, 'Terpasang', 'Belum')) +
            baris('GEMINI_API_KEY (opsional)', d.rahasiaTerpasang.GEMINI_API_KEY ? lencana(true, 'Terpasang', '') : '<span class="badge b-mute">Tidak dipakai</span>') +
            baris('Domain frontend', d.domainPages ? esc(d.domainPages) : '<span class="badge b-warn">Belum diisi</span>') + '</ul>' +
            '<p class="text-body-sm text-on-surface-variant mt-3">Hanya status ada atau tidak yang ditampilkan. Nilai rahasia tidak pernah dikirim ke peramban.</p></section>' +
          '<section class="card"><h2 class="text-headline-sm mb-2">Data dan galat</h2><ul>' +
            baris('Struktur sheet', lencana(d.skemaLengkap, 'Lengkap', 'Ada yang kurang')) +
            (d.skemaLengkap ? '' : baris('Sheet bermasalah', '<span class="text-body-sm wrapit">' + esc(d.sheetBermasalah.join(', ')) + '</span>')) +
            baris('Total catatan galat', esc(String(d.errorTotal))) + baris('Galat terakhir', d.errorTerakhir ? esc(U.tglWaktu(d.errorTerakhir)) : '–') + '</ul></section>' +
          '</div><p class="text-body-sm text-on-surface-variant mt-4">Pencipta aplikasi: ' + esc(d.pencipta || 'A Mustopa F — Tlp. 085956686001') + '</p>';
        $('[data-muat]', host).addEventListener('click', function () { host.innerHTML = UI.skel(4, 120); SKD.invalidasi('statusSistem'); muat(); });
      }).catch(function (e) { if (!ctx.masihAktif()) return; host.innerHTML = UI.galat(e.message, 'st'); UI.pasangCoba(host, function () { host.innerHTML = UI.skel(4, 120); muat(); }); });
    }
    muat();
  }

  SKD.rute('/pengaturan', function (ctx) {
    SKD.app(ctx, 'Pengaturan', function (el) {
      var tabs = [{ id: 'umum', l: 'Umum' }];
      if (SKD.can('user.read')) tabs.push({ id: 'pengguna', l: 'Pengguna' });
      tabs.push({ id: 'sistem', l: 'Status sistem' });
      var aktif = tabs.some(function (t) { return t.id === ctx.q.tab; }) ? ctx.q.tab : 'umum';
      el.innerHTML = '<div class="mb-2"><h1 class="text-headline-lg">Pengaturan</h1><p class="text-body-sm text-on-surface-variant">Konfigurasi aplikasi, pengguna, dan kesehatan sistem.</p></div>' + tabBar('/pengaturan', tabs, aktif) + '<div data-tab>' + UI.skel(5, 90) + '</div>';
      var host = $('[data-tab]', el);
      if (aktif === 'pengguna') pengaturanPengguna(el, host, ctx);
      else if (aktif === 'sistem') pengaturanStatus(el, host, ctx);
      else pengaturanUmum(el, host, ctx);
    });
  }, { login: true, izin: 'settings.read' });

  /* ================= MASTER DATA ================= */
  var NASIB = [{ v: 'MUSNAH', l: 'Musnah' }, { v: 'PERMANEN', l: 'Permanen' }];
  var MASTER = {
    Unit_Kerja: { l: 'Unit Kerja', pk: 'ID_Unit', status: true, ikon: 'apartment',
      kolom: [{ l: 'Kode', k: 'Kode_Unit' }, { l: 'Nama unit', k: 'Nama_Unit', cls: 'wrapit' }, { l: 'Kop surat', f: function (r, ref) { return esc(ref.kop[r.ID_Kop_Surat] || '–'); } }],
      isian: [{ k: 'Kode_Unit', l: 'Kode unit', req: true, maks: 20, h: 'Dipakai pada nomor surat, mis. UM atau SDM.' }, { k: 'Nama_Unit', l: 'Nama unit', req: true }, { k: 'ID_Kop_Surat', l: 'Kop surat', t: 'pilih', ref: 'kop' }] },
    Kop_Surat: { l: 'Kop Surat', pk: 'ID_Kop', status: true, ikon: 'badge', gambar: 'kop',
      kolom: [{ l: 'Nama kop', k: 'Nama_Cabang', cls: 'wrapit' }, { l: 'Kota terbit', k: 'Kota_Terbit' }, { l: 'Tinggi (mm)', k: 'Tinggi_Kop_MM' }, { l: 'Gambar', f: function (r) { return r.ID_File_Kop_Header ? '<span class="badge b-ok">Ada</span>' : '<span class="badge b-warn">Belum</span>'; } }],
      isian: [{ k: 'Nama_Cabang', l: 'Nama kop atau cabang', req: true }, { k: 'ID_Unit_Cabang', l: 'Unit terkait', t: 'pilih', ref: 'unit' }, { k: 'Alamat_Cabang', l: 'Alamat', t: 'area' }, { k: 'Kontak_Cabang', l: 'Kontak (telepon, email)' }, { k: 'Kota_Terbit', l: 'Kota terbit surat' }, { k: 'Tinggi_Kop_MM', l: 'Tinggi kop (mm)', t: 'angka', h: 'Tinggi area kop pada halaman agar isi surat tidak menimpa kop.' }] },
    Pejabat: { l: 'Pejabat', pk: 'ID_Pejabat', status: true, ikon: 'draw', gambar: 'spesimen',
      kolom: [{ l: 'Nama', f: function (r) { return '<span class="font-semibold wrapit">' + esc(r.Nama) + '</span><div class="text-body-sm text-on-surface-variant wrapit">' + esc(r.Jabatan) + '</div>'; } }, { l: 'Unit', f: function (r, ref) { return esc(ref.unit[r.ID_Unit] || '–'); }, cls: 'wrapit' }, { l: 'Spesimen', f: function (r) { return r.ID_Spesimen_TTD ? '<span class="badge b-ok">Ada</span>' : '<span class="badge b-warn">Belum</span>'; } }, { l: 'PIN', f: function (r) { return r.PIN_Status === 'Belum diatur' ? '<span class="badge b-warn">Belum diatur</span>' : UI.badge(r.PIN_Status || '–'); } }],
      isian: [{ k: 'Nama', l: 'Nama lengkap dan gelar', req: true }, { k: 'Jabatan', l: 'Jabatan', req: true }, { k: 'NIP', l: 'NIP atau nomor induk' }, { k: 'Email', l: 'Email (akun masuk pejabat)', t: 'email', req: true, h: 'Harus sama dengan email akun pengguna agar antrean persetujuan muncul.' }, { k: 'ID_Unit', l: 'Unit kerja', t: 'pilih', ref: 'unit' }, { k: 'Tanggal_Mulai', l: 'Mulai menjabat', t: 'tanggal' }, { k: 'Tanggal_Selesai', l: 'Selesai menjabat', t: 'tanggal' }] },
    Klasifikasi_Arsip: { l: 'Klasifikasi Arsip', pk: 'Kode_Klasifikasi', status: false, ikon: 'folder_special',
      kolom: [{ l: 'Kode', k: 'Kode_Klasifikasi' }, { l: 'Uraian', k: 'Uraian', cls: 'wrapit' }, { l: 'Retensi aktif (tahun)', k: 'Masa_Retensi_Aktif_Tahun' }, { l: 'Nasib akhir', f: function (r) { return UI.badge(r.Nasib_Akhir); } }],
      isian: [{ k: 'Kode_Klasifikasi', l: 'Kode klasifikasi', req: true, kunci: true, h: 'Kode tidak dapat diubah setelah dibuat.' }, { k: 'Uraian', l: 'Uraian', req: true }, { k: 'Masa_Retensi_Aktif_Tahun', l: 'Masa retensi aktif (tahun)', t: 'angka' }, { k: 'Nasib_Akhir', l: 'Nasib akhir', t: 'pilih', o: NASIB }] },
    Jenis_Surat: { l: 'Jenis Surat', pk: 'ID_Jenis', status: true, ikon: 'category',
      kolom: [{ l: 'Nama jenis', k: 'Nama_Jenis', cls: 'wrapit' }, { l: 'Kode', k: 'Kode_Jenis' }, { l: 'Kode arsip bawaan', k: 'Kode_Klasifikasi_Default' }, { l: 'TTE tersertifikasi', f: function (r) { return String(r.Perlu_TTE_Tersertifikasi) === 'true' ? '<span class="badge b-warn">Wajib</span>' : 'Persetujuan internal'; } }],
      isian: [{ k: 'Nama_Jenis', l: 'Nama jenis surat', req: true }, { k: 'Kode_Jenis', l: 'Kode jenis', req: true, maks: 20, h: 'Dipakai pada nomor surat.' }, { k: 'Kode_Klasifikasi_Default', l: 'Kode klasifikasi arsip bawaan', t: 'pilih', ref: 'klas' }, { k: 'Perlu_TTE_Tersertifikasi', l: 'Perlu TTE tersertifikasi (di luar sistem)', t: 'pilih', o: [{ v: 'false', l: 'Tidak — persetujuan internal dengan PIN' }, { v: 'true', l: 'Ya — surat harus ditandatangani dengan sertifikat resmi' }] }] }
  };
  var URUT = ['Unit_Kerja', 'Kop_Surat', 'Pejabat', 'Klasifikasi_Arsip', 'Jenis_Surat'];

  function refMaster() {
    var M = (SKD.state.boot && SKD.state.boot.master) || {}, r = { unit: {}, kop: {}, klas: {} };
    (M.unit || []).forEach(function (x) { r.unit[x.ID_Unit] = x.Kode_Unit + ' — ' + x.Nama_Unit; });
    (M.kop || []).forEach(function (x) { r.kop[x.ID_Kop] = x.Nama_Cabang; });
    (M.klasifikasi || []).forEach(function (x) { r.klas[x.Kode_Klasifikasi] = x.Kode_Klasifikasi + ' — ' + x.Uraian; });
    return r;
  }
  function refOpsi(ref) { return Object.keys(ref).map(function (k) { return { v: k, l: ref[k] }; }); }
  function tglIso(v) { return v ? String(v).slice(0, 10) : ''; }

  function formMaster(tabel, r, selesai) {
    var def = MASTER[tabel], baru = !r, ref = refMaster();
    r = r || {};
    var h = '<form data-mf class="grid gap-3">';
    def.isian.forEach(function (f) {
      var id = 'mf-' + f.k, nilai = r[f.k] === undefined || r[f.k] === null ? '' : String(r[f.k]), ctl;
      if (f.t === 'tanggal') nilai = tglIso(nilai);
      var kunci = f.kunci && !baru ? ' readonly' : '';
      if (f.t === 'pilih') {
        var o = f.o || refOpsi(ref[f.ref]);
        if (tabel === 'Jenis_Surat' && f.k === 'Perlu_TTE_Tersertifikasi' && !nilai) nilai = 'false';
        ctl = '<select class="field" id="' + id + '" name="' + f.k + '">' + opsi(o, nilai, f.o ? undefined : '— tidak dipilih —') + '</select>';
      } else if (f.t === 'area') ctl = '<textarea class="field" rows="3" id="' + id + '" name="' + f.k + '" maxlength="500">' + esc(nilai) + '</textarea>';
      else ctl = '<input class="field" id="' + id + '" name="' + f.k + '" type="' + (f.t === 'email' ? 'email' : f.t === 'tanggal' ? 'date' : f.t === 'angka' ? 'number' : 'text') + '"' + (f.t === 'angka' ? ' min="0" step="1" inputmode="numeric"' : '') + (f.maks ? ' maxlength="' + f.maks + '"' : '') + (f.req ? ' required' : '') + kunci + ' value="' + esc(nilai) + '">';
      h += bidang(id, f.l + (f.req ? ' *' : ''), ctl, f.h);
    });
    h += '<div class="flex justify-end gap-2 pt-2"><button type="button" class="btn btn-ghost" data-tutup>Batal</button><button class="btn btn-primary" type="submit">Simpan</button></div></form>';
    var m = SKD.modal({ judul: (baru ? 'Tambah ' : 'Ubah ') + def.l.toLowerCase(), lebar: 'sm:max-w-xl', isi: h });
    $('[data-mf]', m.isi).addEventListener('submit', function (ev) {
      ev.preventDefault();
      var f = bacaForm(ev.target), data = {}, b = $('button[type=submit]', ev.target), pulih;
      def.isian.forEach(function (x) { var v = f[x.k]; data[x.k] = typeof v === 'string' ? v.trim() : v; });
      if (def.pk && !baru) data[def.pk] = r[def.pk];
      if (tabel === 'Klasifikasi_Arsip' && baru && data.Kode_Klasifikasi) {
        var ada = (SKD.state.boot.master.klasifikasi || []).some(function (k) { return String(k.Kode_Klasifikasi) === data.Kode_Klasifikasi; });
        if (ada) { SKD.toast('Kode klasifikasi sudah ada. Buka dan ubah data yang ada.', 'err'); return; }
      }
      if (data.Tinggi_Kop_MM === '') delete data.Tinggi_Kop_MM;
      pulih = tombolSibuk(b, 'Menyimpan…');
      SKD.api('masterSimpan', { tabel: tabel, data: data }).then(function (res) {
        SKD.toast(res.baru ? 'Data ditambahkan.' : 'Data disimpan.', 'ok');
        SKD.invalidasi('masterList'); return SKD.refreshBoot();
      }).then(function () { SKD.tutupModal(); selesai(); }, function (e) { pulih(); SKD.galat(e); });
    });
  }

  function formGambar(tabel, r, selesai) {
    var kop = tabel === 'Kop_Surat', judul = kop ? 'Gambar kop surat' : 'Spesimen tanda tangan';
    var m = SKD.modal({ judul: judul, isi:
      '<form data-gf class="grid gap-3"><p class="text-body-sm text-on-surface-variant">' + (kop ? 'Unggah gambar header kop (PNG atau JPG, maksimal 2 MB). Lebar disarankan 2000 piksel agar tajam saat dicetak.' : 'Unggah gambar tanda tangan pada latar putih atau transparan (PNG atau JPG, maksimal 2 MB). Dipakai sebagai spesimen pada surat yang disetujui.') + '</p>' +
      bidang('gf-berkas', 'Pilih gambar', '<input class="field" id="gf-berkas" name="berkas" type="file" accept="image/png,image/jpeg" required>') +
      '<div data-pra class="hidden border border-outline-variant rounded-xl p-2 bg-white"><img alt="Pratinjau gambar" class="max-h-40 mx-auto"></div>' +
      '<div class="flex justify-end gap-2 pt-2"><button type="button" class="btn btn-ghost" data-tutup>Batal</button><button class="btn btn-primary" type="submit">Unggah</button></div></form>' });
    var inp = $('#gf-berkas', m.isi);
    inp.addEventListener('change', function () {
      var f = inp.files[0], pra = $('[data-pra]', m.isi);
      if (!f) { pra.classList.add('hidden'); return; }
      if (f.size > 2 * 1024 * 1024) { SKD.toast('Ukuran gambar maksimal 2 MB.', 'err'); inp.value = ''; pra.classList.add('hidden'); return; }
      var url = URL.createObjectURL(f); $('img', pra).src = url; pra.classList.remove('hidden');
    });
    $('[data-gf]', m.isi).addEventListener('submit', function (ev) {
      ev.preventDefault();
      var f = inp.files[0]; if (!f) return;
      if (['image/png', 'image/jpeg'].indexOf(f.type) < 0) { SKD.toast('Gambar harus PNG atau JPG.', 'err'); return; }
      var b = $('button[type=submit]', ev.target), pulih = tombolSibuk(b, 'Mengunggah…');
      U.fileToB64(f).then(function (b64) {
        return kop ? SKD.api('kopUnggah', { idKop: r.ID_Kop, mime: f.type, base64: b64 }, { timeout: 60000 }) : SKD.api('spesimenUnggah', { idPejabat: r.ID_Pejabat, mime: f.type, base64: b64 }, { timeout: 60000 });
      }).then(function () { SKD.toast('Gambar tersimpan.', 'ok'); SKD.invalidasi('masterList'); return SKD.refreshBoot(); })
        .then(function () { SKD.tutupModal(); selesai(); }, function (e) { pulih(); SKD.galat(e); });
    });
  }

  function panelMaster(host, tabel, ctx) {
    var def = MASTER[tabel], tulis = SKD.can('master.write'), ref = refMaster();
    function muat() {
      SKD.api('masterList', { tabel: tabel }).then(function (d) {
        if (!ctx.masihAktif()) return;
        var items = d.items || [], q = ($('[data-cari]', host) || {}).value || '';
        host.innerHTML = '<div class="flex flex-wrap items-center gap-3 mb-3"><input class="field max-w-xs" data-cari type="search" placeholder="Cari…" aria-label="Cari ' + esc(def.l) + '" value="' + esc(q) + '"><span class="text-body-sm text-on-surface-variant mr-auto">' + items.length + ' data</span>' + (tulis ? '<button class="btn btn-primary" data-tambah>' + ic('add', '!text-[18px]') + ' Tambah</button>' : '') + '</div><div class="card !p-2 lg:!p-3" data-tbl></div>';
        function gambar() {
          var kata = ($('[data-cari]', host).value || '').toLowerCase();
          var rows = items.filter(function (r) { return !kata || Object.keys(r).some(function (k) { return String(r[k]).toLowerCase().indexOf(kata) >= 0; }); });
          var t = $('[data-tbl]', host);
          if (!rows.length) { t.innerHTML = UI.kosong(def.ikon, 'Belum ada data', kata ? 'Coba kata kunci lain.' : 'Tambahkan data pertama dengan tombol Tambah.'); return; }
          var kolom = def.kolom.map(function (c) { return { l: c.l, cls: c.cls, f: c.f ? function (r) { return c.f(r, ref); } : function (r) { return esc(r[c.k] === undefined || r[c.k] === null || r[c.k] === '' ? '–' : r[c.k]); } }; });
          if (def.status) kolom.push({ l: 'Status', f: function (r) { return r.Status === 'Nonaktif' ? '<span class="badge b-err">Nonaktif</span>' : '<span class="badge b-ok">Aktif</span>'; } });
          kolom.push({ l: 'Aksi', f: function (r, i) {
            var a = '<div class="flex flex-wrap gap-1.5">';
            if (tulis) {
              a += '<button class="btn btn-soft btn-sm" data-a="ubah" data-i="' + i + '">Ubah</button>';
              if (def.gambar) a += '<button class="btn btn-soft btn-sm" data-a="gambar" data-i="' + i + '">' + (def.gambar === 'kop' ? 'Gambar kop' : 'Spesimen') + '</button>';
              if (tabel === 'Pejabat') a += '<button class="btn btn-soft btn-sm" data-a="pin" data-i="' + i + '">Reset PIN</button>';
              if (def.status) a += '<button class="btn btn-ghost btn-sm" data-a="status" data-i="' + i + '">' + (r.Status === 'Nonaktif' ? 'Aktifkan' : 'Nonaktifkan') + '</button>';
            }
            return a + '</div>';
          } });
          t.innerHTML = UI.tabel(kolom, rows);
          $$('[data-a]', t).forEach(function (b) {
            b.addEventListener('click', function () {
              var r = rows[Number(b.getAttribute('data-i'))], a = b.getAttribute('data-a');
              if (a === 'ubah') formMaster(tabel, r, muat);
              else if (a === 'gambar') formGambar(tabel, r, muat);
              else if (a === 'pin') {
                SKD.konfirmasi('Reset PIN pejabat?', 'PIN lama ' + r.Nama + ' dihapus. Pejabat harus membuat PIN baru saat menyetujui berikutnya.', 'Ya, reset', true).then(function (ya) {
                  if (!ya) return;
                  SKD.api('pejabatResetPin', { idPejabat: r.ID_Pejabat }).then(function () { SKD.toast('PIN direset.', 'ok'); SKD.invalidasi('masterList'); muat(); }, SKD.galat);
                });
              } else if (a === 'status') {
                var tujuan = r.Status === 'Nonaktif' ? 'Aktif' : 'Nonaktif';
                SKD.konfirmasi(tujuan + 'kan data ini?', tujuan === 'Nonaktif' ? 'Data nonaktif tidak muncul sebagai pilihan baru, tetapi surat lama tetap utuh.' : 'Data akan muncul kembali sebagai pilihan.', 'Ya, ' + tujuan.toLowerCase() + 'kan', tujuan === 'Nonaktif').then(function (ya) {
                  if (!ya) return;
                  SKD.api('masterStatus', { tabel: tabel, id: r[def.pk], status: tujuan }).then(function () { SKD.toast('Status diperbarui.', 'ok'); SKD.invalidasi('masterList'); return SKD.refreshBoot(); }).then(muat, SKD.galat);
                });
              }
            });
          });
        }
        gambar();
        $('[data-cari]', host).addEventListener('input', U.debounce(gambar, 150));
        var tb = $('[data-tambah]', host); if (tb) tb.addEventListener('click', function () { formMaster(tabel, null, muat); });
      }).catch(function (e) { if (!ctx.masihAktif()) return; host.innerHTML = UI.galat(e.message, 'ms'); UI.pasangCoba(host, function () { host.innerHTML = UI.skel(5, 56); muat(); }); });
    }
    muat();
  }

  function panelPenomoran(host, ctx) {
    var M = (SKD.state.boot && SKD.state.boot.master) || {}, jenis = (M.jenis || []).filter(function (j) { return j.Status !== 'Nonaktif'; });
    var tahun = new Date().getFullYear(), tulis = SKD.can('master.write');
    host.innerHTML = '<div class="card max-w-2xl"><h2 class="text-headline-sm mb-1">Format dan nomor terakhir</h2><p class="text-body-sm text-on-surface-variant mb-4">Atur pola nomor surat per jenis, unit, dan tahun. Nomor terakhir hanya boleh dinaikkan agar tidak terjadi nomor ganda.</p>' +
      '<form data-nf class="grid gap-3">' +
        bidang('nf-j', 'Jenis surat', '<select class="field" id="nf-j" name="idJenis" required>' + opsi(jenis.map(function (j) { return { v: j.ID_Jenis, l: j.Nama_Jenis + ' (' + j.Kode_Jenis + ')' }; }), '', 'Pilih jenis surat') + '</select>') +
        '<div class="grid sm:grid-cols-2 gap-3">' + bidang('nf-u', 'Kode unit', '<input class="field" id="nf-u" name="kodeUnit" value="UM" maxlength="20" required>', 'Sama dengan kode unit pada nomor surat.') + bidang('nf-t', 'Tahun', '<input class="field" id="nf-t" name="tahun" type="number" min="2000" max="2100" value="' + tahun + '" required>') + '</div>' +
        bidang('nf-f', 'Format nomor', '<input class="field font-mono" id="nf-f" name="format" value="{NO}/{JENIS}/{UNIT}/{BULAN_ROMAWI}/{TAHUN}" maxlength="120" required>', 'Wajib memuat {NO}. Penanda lain: {JENIS}, {UNIT}, {BULAN_ROMAWI}, {TAHUN}.') +
        bidang('nf-n', 'Nomor terakhir yang sudah dipakai (opsional)', '<input class="field" id="nf-n" name="nomorTerakhir" type="number" min="0" step="1" inputmode="numeric" placeholder="Kosongkan agar tidak diubah">', 'Isi bila ada surat lama di luar sistem. Nomor berikutnya = angka ini + 1.') +
        '<p class="text-body-sm text-on-surface-variant" data-cth aria-live="polite"></p>' +
        (tulis ? '<div class="flex justify-end"><button class="btn btn-primary" type="submit">Simpan penomoran</button></div>' : '<p class="text-body-sm text-on-surface-variant">Hanya Superadmin yang dapat mengubah penomoran.</p>') +
      '</form></div>';
    var form = $('[data-nf]', host), ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
    function contoh() {
      var f = bacaForm(form), j = jenis.filter(function (x) { return x.ID_Jenis === f.idJenis; })[0], n = (Number(f.nomorTerakhir) || 0) + 1;
      $('[data-cth]', host).textContent = j ? 'Contoh nomor berikutnya: ' + String(f.format).replace('{NO}', ('000' + n).slice(-3)).replace('{JENIS}', j.Kode_Jenis).replace('{UNIT}', f.kodeUnit).replace('{BULAN_ROMAWI}', ROM[new Date().getMonth()]).replace('{TAHUN}', f.tahun) : '';
    }
    form.addEventListener('input', contoh); contoh();
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!tulis) return;
      var f = bacaForm(form);
      if (String(f.format).indexOf('{NO}') < 0) { SKD.toast('Format wajib memuat {NO}.', 'err'); return; }
      var data = { idJenis: f.idJenis, kodeUnit: f.kodeUnit.trim(), tahun: Number(f.tahun), format: f.format.trim() };
      if (String(f.nomorTerakhir).trim() !== '') data.nomorTerakhir = Number(f.nomorTerakhir);
      var b = $('button[type=submit]', form), pulih = tombolSibuk(b, 'Menyimpan…');
      SKD.api('nomorKonfig', data).then(function () { pulih(); SKD.toast('Penomoran disimpan.', 'ok'); }, function (e) { pulih(); SKD.galat(e); });
    });
  }

  SKD.rute('/master', function (ctx) {
    SKD.app(ctx, 'Master Data', function (el) {
      var tabs = URUT.map(function (t) { return { id: t, l: MASTER[t].l }; }); tabs.push({ id: 'Penomoran', l: 'Penomoran' });
      var aktif = tabs.some(function (t) { return t.id === ctx.q.tab; }) ? ctx.q.tab : 'Unit_Kerja';
      el.innerHTML = '<div class="mb-2"><h1 class="text-headline-lg">Master Data</h1><p class="text-body-sm text-on-surface-variant">Unit kerja, kop surat, pejabat, klasifikasi arsip, jenis surat, dan penomoran.</p></div>' + tabBar('/master', tabs, aktif) + '<div data-tab>' + UI.skel(5, 56) + '</div>';
      var host = $('[data-tab]', el);
      if (aktif === 'Penomoran') panelPenomoran(host, ctx); else panelMaster(host, aktif, ctx);
    });
  }, { login: true, izin: 'master.write' });
})(window);
