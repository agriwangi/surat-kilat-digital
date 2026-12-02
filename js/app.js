/* Surat Kilat Digital v2.2 — app.js: bootstrap aplikasi (dimuat paling akhir)
   Pencipta: A Mustopa F — Tlp. 085956686001 */
(function (w) {
  'use strict';
  var SKD = w.SKD, UI = SKD.ui;

  /* 1. Pulihkan pengguna dari sesi lokal SEBELUM router berjalan, supaya pemeriksaan izin rute
        (mis. /template, /pengaturan) tidak salah menolak saat halaman dimuat ulang. */
  try { var s = SKD.sesi.baca(); if (s && s.token && s.user) SKD.state.user = s.user; } catch (e) {}

  /* 2. Kredit pencipta permanen. */
  SKD.jagaKredit();

  /* 3. Router: alamat /v/KODE (tanpa tanda #) dikenali langsung oleh SKD.arahkan. */
  SKD.arahkan();

  /* 4. Banner pasang aplikasi dan deteksi in-app browser. */
  try { UI.banner(); } catch (e) {}

  /* 5. Service worker: hanya aset statis. Data surat tidak pernah disimpan di cache peramban. */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    w.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).then(function (reg) {
        reg.addEventListener('updatefound', function () {
          var n = reg.installing; if (!n) return;
          n.addEventListener('statechange', function () {
            if (n.state === 'installed' && navigator.serviceWorker.controller) SKD.toast('Versi baru aplikasi tersedia. Muat ulang halaman untuk memakainya.', 'info');
          });
        });
      }).catch(function () { /* pendaftaran gagal tidak mengganggu aplikasi */ });
    });
  }
})(window);
