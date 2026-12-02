/* Surat Kilat Digital v2.2 — halaman publik: landing, masuk, verifikasi dokumen */
(function (w) {
  'use strict';
  var SKD = w.SKD, esc = SKD.esc, ic = SKD.ic, $ = SKD.$, U = SKD.util, C = SKD.cfg;

  function kerangkaPublik(isi, opt) {
    opt = opt || {};
    var masuk = !!SKD.sesi.token();
    $('#root').innerHTML =
      '<div class="min-h-screen flex flex-col bg-surface text-on-surface">' +
      '<header class="sticky top-0 z-30 bg-surface/95 backdrop-blur border-b border-outline-variant/40"><div class="max-w-6xl mx-auto h-14 px-4 flex items-center gap-3">' +
        '<a href="/#/" class="flex items-center gap-2 text-primary">' + ic('bolt', '!text-[26px]') + '<span class="text-headline-sm">' + esc(C.NAMA_APP) + '</span></a>' +
        '<nav class="ml-auto flex items-center gap-1" aria-label="Navigasi utama">' +
          '<a class="btn btn-ghost btn-sm hidden sm:inline-flex" href="/#/verifikasi">Verifikasi Dokumen</a>' +
          '<button class="btn btn-ghost btn-sm !px-2" data-tema aria-label="Ganti tema">' + ic('contrast') + '</button>' +
          '<a class="btn btn-primary btn-sm" href="/#/' + (masuk ? 'dashboard' : 'masuk') + '">' + (masuk ? 'Buka Aplikasi' : 'Masuk') + '</a>' +
        '</nav></div></header>' +
      '<main class="flex-1" id="halaman-publik">' + isi + '</main>' +
      '<footer class="border-t border-outline-variant/40 py-5 px-4 text-center text-label-md text-on-surface-variant pb-8">' + SKD.kredit() + '<div class="mt-1">' + esc(C.NAMA_APP) + ' ' + esc(C.VERSI) + '</div></footer></div>';
    $('[data-tema]').addEventListener('click', function () { SKD.tema.ganti(); });
  }
  SKD.kerangkaPublik = kerangkaPublik;

  /* ---------- LANDING ---------- */
  var FITUR = [
    ['edit_document', 'Surat dari template Anda', 'Unggah template Word, Excel, atau PDF. Sistem membaca isiannya dan membuat formulir otomatis tanpa mengubah tampilan surat.'],
    ['verified', 'Persetujuan berjenjang', 'Pejabat menyetujui dengan PIN. Setiap persetujuan tercatat lengkap dengan waktu dan metodenya.'],
    ['qr_code_2', 'QR verifikasi publik', 'Setiap surat terbit memiliki kode dan QR. Siapa pun dapat memeriksa keasliannya tanpa masuk.'],
    ['lock', 'Klasifikasi dan keamanan', 'Surat Biasa, Terbatas, Rahasia, dan Sangat Rahasia. Isi surat rahasia hanya terlihat oleh yang berhak.'],
    ['move_to_inbox', 'Surat masuk dan disposisi', 'Catat surat masuk, pindai lampiran, beri disposisi, dan pantau tindak lanjut sampai selesai.'],
    ['inventory_2', 'Arsip dan retensi', 'Buku agenda, pencarian cepat, jadwal retensi, dan berita acara pemusnahan yang tercatat rapi.']
  ];
  SKD.rute('/', function () {
    document.title = C.NAMA_APP + ' — Persuratan digital yang cepat dan terverifikasi';
    var f = FITUR.map(function (x) { return '<div class="card"><span class="w-11 h-11 rounded-xl bg-primary-fixed text-primary grid place-items-center mb-3">' + ic(x[0]) + '</span><h3 class="text-label-lg mb-1">' + esc(x[1]) + '</h3><p class="text-body-sm text-on-surface-variant">' + esc(x[2]) + '</p></div>'; }).join('');
    kerangkaPublik(
      '<section class="px-4 pt-12 pb-10 text-center" style="background:linear-gradient(180deg,rgb(var(--primary-fixed)/.55),transparent)"><div class="max-w-3xl mx-auto">' +
        '<p class="badge b-info mb-4">' + ic('verified_user', '!text-[16px]') + ' Persetujuan Internal dan TTE Tersertifikasi</p>' +
        '<h1 class="text-[30px] leading-[38px] sm:text-display-lg font-bold" data-judul>Surat resmi selesai dalam hitungan menit</h1>' +
        '<p class="text-body-lg text-on-surface-variant mt-3" data-sub>Buat, setujui, terbitkan, dan arsipkan surat dengan template yang sudah Anda pakai. Setiap surat dapat diperiksa keasliannya lewat QR.</p>' +
        '<div class="flex flex-wrap justify-center gap-3 mt-6"><a class="btn btn-primary !h-12 !px-7" href="/#/masuk">' + ic('login') + ' Masuk ke Aplikasi</a><a class="btn btn-soft !h-12 !px-7" href="/#/verifikasi">' + ic('qr_code_scanner') + ' Verifikasi Dokumen</a></div>' +
        '<p class="text-body-sm text-on-surface-variant mt-4" data-inst></p></div></section>' +
      '<section class="px-4 py-8"><div class="max-w-6xl mx-auto"><h2 class="text-headline-md text-center mb-6">Semua kebutuhan persuratan dalam satu tempat</h2><div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4" data-fitur>' + f + '</div></div></section>' +
      '<section class="px-4 py-8"><div class="max-w-4xl mx-auto"><h2 class="text-headline-md text-center mb-6">Cara kerjanya</h2><ol class="grid sm:grid-cols-3 gap-4">' +
        [['1', 'Isi formulir', 'Pilih jenis surat, isi kolom yang diminta, lihat pratinjau langsung.'], ['2', 'Setujui dengan PIN', 'Pejabat penanda tangan menerima antrean dan menyetujui dengan PIN.'], ['3', 'Terbit dan terverifikasi', 'Surat bernomor, ber-QR, dan dapat diperiksa siapa saja.']].map(function (s) { return '<li class="card text-center"><span class="w-10 h-10 mx-auto rounded-full bg-primary text-on-primary grid place-items-center text-label-lg mb-2" style="background:rgb(var(--btn-bg));color:#fff">' + s[0] + '</span><h3 class="text-label-lg">' + s[1] + '</h3><p class="text-body-sm text-on-surface-variant mt-1">' + s[2] + '</p></li>'; }).join('') + '</ol></div></section>' +
      '<section class="px-4 py-8"><div class="max-w-xl mx-auto card text-center"><h2 class="text-headline-sm mb-1">Periksa keaslian surat</h2><p class="text-body-sm text-on-surface-variant mb-3">Masukkan kode verifikasi yang tercetak di surat atau pindai QR-nya.</p><form class="flex gap-2" data-vf><input class="field uppercase tracking-widest" placeholder="Kode verifikasi" maxlength="24" aria-label="Kode verifikasi" autocomplete="off"><button class="btn btn-primary">Periksa</button></form></div></section>');
    $('[data-vf]').addEventListener('submit', function (ev) { ev.preventDefault(); var k = $('input', ev.target).value.trim(); if (k) location.href = '/v/' + encodeURIComponent(k.replace(/[^0-9A-Za-z]/g, '')); });
    SKD.swr('landing', {}, function (d) {
      var k = d.konten || {};
      if (k.judul) $('[data-judul]').textContent = String(k.judul).slice(0, 120);
      if (k.subjudul) $('[data-sub]').textContent = String(k.subjudul).slice(0, 300);
      if (d.instansi) $('[data-inst]').textContent = d.instansi;
      if (Array.isArray(k.fitur) && k.fitur.length) $('[data-fitur]').innerHTML = k.fitur.slice(0, 9).map(function (x) { return '<div class="card"><span class="w-11 h-11 rounded-xl bg-primary-fixed text-primary grid place-items-center mb-3">' + ic('star') + '</span><h3 class="text-label-lg mb-1">' + esc(x.judul) + '</h3><p class="text-body-sm text-on-surface-variant">' + esc(x.teks) + '</p></div>'; }).join('');
    }, { onError: function () {} });
  });

  /* ---------- MASUK ---------- */
  var gisMuat = false;
  function muatGis(cid, host) {
    function init() {
      try {
        w.google.accounts.id.initialize({ client_id: cid, callback: function (r) { selesaiLogin(SKD.api('loginGoogle', { idToken: r.credential })); }, ux_mode: 'popup' });
        w.google.accounts.id.renderButton(host, { theme: 'outline', size: 'large', text: 'signin_with', locale: 'id', width: Math.min(320, host.clientWidth || 300) });
      } catch (e) { host.innerHTML = '<p class="text-body-sm text-error">Masuk dengan Google tidak tersedia.</p>'; }
    }
    if (w.google && w.google.accounts) return init();
    if (gisMuat) return; gisMuat = true;
    var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = init; s.onerror = function () { host.innerHTML = '<p class="text-body-sm text-on-surface-variant">Google tidak dapat dimuat. Gunakan nama pengguna dan kata sandi.</p>'; };
    document.head.appendChild(s);
  }
  function selesaiLogin(p) {
    return p.then(function (d) {
      SKD.sesi.simpan({ token: d.token, user: d.user, exp: Date.now() + (d.kedaluwarsa || 21600) * 1000 });
      SKD.state.user = d.user; SKD.state.boot = null; SKD.mem = {};
      SKD.toast('Selamat datang, ' + d.user.nama + '.', 'ok'); SKD.pergi('/dashboard');
    }).catch(function (e) { var b = $('#btn-masuk'); if (b) { b.disabled = false; b.innerHTML = 'Masuk'; } var er = $('#err-masuk'); if (er) { er.textContent = e.message || 'Gagal masuk.'; er.classList.remove('hidden'); } });
  }
  SKD.rute('/masuk', function () {
    if (SKD.sesi.token()) { SKD.pergi('/dashboard'); return; }
    document.title = 'Masuk — ' + C.NAMA_APP;
    kerangkaPublik('<div class="px-4 py-10"><div class="max-w-md mx-auto card !p-6">' +
      '<div class="text-center mb-5"><span class="w-14 h-14 mx-auto rounded-2xl grid place-items-center mb-2" style="background:rgb(var(--btn-bg));color:#fff">' + ic('bolt', '!text-[30px]') + '</span><h1 class="text-headline-md">Masuk</h1><p class="text-body-sm text-on-surface-variant" data-inst>Gunakan akun yang didaftarkan Superadmin.</p></div>' +
      '<form id="f-masuk" class="space-y-3" data-sandi><div><label class="lbl" for="un">Nama pengguna atau email</label><input id="un" class="field" autocomplete="username" required maxlength="120" autocapitalize="none"></div>' +
      '<div><label class="lbl" for="pw">Kata sandi</label><div class="relative"><input id="pw" type="password" class="field !pr-11" autocomplete="current-password" required maxlength="200"><button type="button" class="absolute right-1 top-1/2 -translate-y-1/2 btn btn-ghost btn-sm !px-2" data-lihat-pw aria-label="Tampilkan kata sandi">' + ic('visibility', '!text-[20px]') + '</button></div></div>' +
      '<p id="err-masuk" class="text-body-sm text-error hidden" role="alert"></p><button id="btn-masuk" class="btn btn-primary w-full !h-11">Masuk</button></form>' +
      '<div class="hidden my-4 text-center text-label-sm text-on-surface-variant" data-atau>atau</div><div class="flex justify-center" data-google></div></div></div>');
    $('[data-lihat-pw]').addEventListener('click', function () { var i = $('#pw'); i.type = i.type === 'password' ? 'text' : 'password'; });
    $('#f-masuk').addEventListener('submit', function (ev) {
      ev.preventDefault(); var b = $('#btn-masuk'); b.disabled = true; b.textContent = 'Memeriksa…'; $('#err-masuk').classList.add('hidden');
      selesaiLogin(SKD.api('loginSandi', { username: $('#un').value.trim(), password: $('#pw').value }));
    });
    SKD.swr('landing', {}, function (d) {
      if (d.instansi) $('[data-inst]').textContent = d.instansi;
      var m = d.authMode || 'KEDUANYA', g = (m === 'GOOGLE' || m === 'KEDUANYA') && d.googleClientId, s = m === 'SANDI' || m === 'KEDUANYA';
      $('[data-sandi]').classList.toggle('hidden', !s);
      if (g) { $('[data-atau]').classList.toggle('hidden', !s); muatGis(d.googleClientId, $('[data-google]')); }
      else if (!s) $('[data-google]').innerHTML = '<p class="text-body-sm text-on-surface-variant text-center">Masuk Google belum disiapkan oleh Superadmin.</p>';
    }, { onError: function () {} });
  });

  /* ---------- VERIFIKASI ---------- */
  function tampilVerifikasi(host, kode) {
    host.innerHTML = '<div class="card">' + SKD.ui.skel(2, 56) + '</div>';
    SKD.api('verifikasi', { kode: kode }).then(function (d) {
      var tone = d.status === 'SAH' ? ['b-ok', 'verified', 'DOKUMEN SAH', 'text-ok'] : d.status === 'DIBATALKAN' ? ['b-err', 'cancel', 'DOKUMEN DIBATALKAN', 'text-error'] : ['b-mute', 'help', 'TIDAK DITEMUKAN', 'text-on-surface-variant'];
      var h = '<div class="card text-center"><span class="' + tone[3] + '">' + ic(tone[1], '!text-[56px]') + '</span><h2 class="text-headline-md mt-1 ' + tone[3] + '">' + tone[2] + '</h2>';
      if (d.status === 'TIDAK_DITEMUKAN') h += '<p class="text-body-md text-on-surface-variant mt-2">Kode <b class="tracking-widest wrapit">' + esc(kode) + '</b> tidak cocok dengan surat mana pun. Periksa kembali penulisannya.</p></div>';
      else {
        h += '<dl class="text-left mt-4 grid grid-cols-[110px_1fr] gap-x-3 gap-y-2 text-body-md"><dt class="text-on-surface-variant">Nomor</dt><dd class="font-semibold wrapit">' + esc(d.nomor) + '</dd><dt class="text-on-surface-variant">Tanggal</dt><dd>' + U.tgl(d.tanggal) + '</dd><dt class="text-on-surface-variant">Instansi</dt><dd class="wrapit">' + esc(d.instansi) + '</dd><dt class="text-on-surface-variant">Jenis</dt><dd><span class="badge ' + (d.jenisTTE === 'TTE Tersertifikasi' ? 'b-ok' : 'b-info') + '">' + esc(d.jenisTTE) + '</span></dd><dt class="text-on-surface-variant">Penandatangan</dt><dd>' + (d.penandatangan || []).map(function (p) { return '<div class="wrapit"><b>' + esc(p.nama) + '</b><br><span class="text-on-surface-variant text-body-sm">' + esc(p.jabatan) + '</span></div>'; }).join('') + '</dd></dl></div>';
        if (d.hashAda && d.status === 'SAH') h += '<div class="card mt-4"><h3 class="text-label-lg mb-1">' + ic('fingerprint', 'align-middle') + ' Cocokkan berkas PDF Anda</h3><p class="text-body-sm text-on-surface-variant mb-3">Pilih berkas PDF yang Anda terima. Sidik jari (SHA-256) dihitung di perangkat Anda; berkas tidak diunggah.</p><input type="file" accept="application/pdf" class="field !h-auto py-2" data-pdf><div class="mt-3" data-hasil></div></div>';
      }
      host.innerHTML = h;
      var inp = $('[data-pdf]', host);
      if (inp) inp.addEventListener('change', function () {
        var f = inp.files[0], out = $('[data-hasil]', host); if (!f) return;
        if (f.size > 25 * 1024 * 1024) { out.innerHTML = '<p class="text-error text-body-sm">Berkas terlalu besar (maks. 25 MB).</p>'; return; }
        out.innerHTML = '<p class="text-body-sm text-on-surface-variant">Menghitung…</p>';
        f.arrayBuffer().then(function (ab) { return U.sha256Hex(new Uint8Array(ab)); }).then(function (hx) { return SKD.api('verifikasiHash', { kode: kode, hash: hx }); }).then(function (r) {
          out.innerHTML = r.cocok ? '<div class="rounded-xl bg-ok-container text-ok p-3 text-body-md flex gap-2">' + ic('check_circle') + '<span><b>Cocok.</b> Berkas ini identik dengan dokumen yang diterbitkan.</span></div>' : '<div class="rounded-xl bg-error-container text-on-error-container p-3 text-body-md flex gap-2">' + ic('warning') + '<span><b>Tidak cocok.</b> Berkas ini berbeda dari dokumen yang diterbitkan. Jangan dipercaya.</span></div>';
        }).catch(function (e) { out.innerHTML = '<p class="text-error text-body-sm">' + esc(e.message) + '</p>'; });
      });
    }).catch(function (e) { host.innerHTML = '<div class="card">' + SKD.ui.galat(e.message, 'v') + '</div>'; SKD.ui.pasangCoba(host, function () { tampilVerifikasi(host, kode); }); });
  }
  function halamanVerifikasi(kode) {
    document.title = 'Verifikasi Dokumen — ' + C.NAMA_APP;
    var meta = document.querySelector('meta[name=robots]'); if (meta) meta.setAttribute('content', 'noindex,nofollow');
    kerangkaPublik('<div class="px-4 py-8"><div class="max-w-xl mx-auto"><h1 class="text-headline-md text-center mb-1">Verifikasi Dokumen</h1><p class="text-body-sm text-on-surface-variant text-center mb-4">Periksa keaslian surat yang diterbitkan lewat ' + esc(C.NAMA_APP) + '.</p>' +
      '<form class="card flex gap-2 mb-4" data-vf><input class="field uppercase tracking-widest" placeholder="Masukkan kode verifikasi" maxlength="24" aria-label="Kode verifikasi" value="' + esc(kode || '') + '" autocomplete="off"><button class="btn btn-primary">Periksa</button></form><div data-hasil-v></div></div></div>');
    $('[data-vf]').addEventListener('submit', function (ev) { ev.preventDefault(); var k = $('input', ev.target).value.toUpperCase().replace(/[^0-9A-Z]/g, ''); if (k) { history.replaceState(null, '', '/v/' + k); tampilVerifikasi($('[data-hasil-v]'), k); } });
    if (kode) tampilVerifikasi($('[data-hasil-v]'), kode.toUpperCase().replace(/[^0-9A-Z]/g, ''));
  }
  SKD.rute('/verifikasi', function () { halamanVerifikasi(''); });
  SKD.rute('/v/:kode', function (ctx) { halamanVerifikasi(decodeURIComponent(ctx.args[0])); });
  SKD.halamanVerifikasi = halamanVerifikasi;
})(window);
