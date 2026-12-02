/* Surat Kilat Digital v2.2 — Persetujuan Internal (PIN), revisi, persetujuan darurat */
(function (w) {
  'use strict';
  var SKD = w.SKD, esc = SKD.esc, ic = SKD.ic, $ = SKD.$, $$ = SKD.$$, U = SKD.util, UI = SKD.ui;

  /* Layar PIN: papan angka 6 digit. Resolve dengan PIN atau null bila dibatalkan. */
  SKD.mintaPin = function (judul, sub) {
    return new Promise(function (selesai) {
      var pin = '', m = SKD.modal({ judul: judul || 'Masukkan PIN', lebar: 'sm:max-w-sm', kunci: false, isi:
        '<p class="text-body-sm text-on-surface-variant text-center mb-4 wrapit">' + esc(sub || 'PIN 6 digit milik Anda sebagai pejabat.') + '</p>' +
        '<div class="flex justify-center gap-3 mb-2" data-dots aria-hidden="true">' + [0, 1, 2, 3, 4, 5].map(function () { return '<span class="w-4 h-4 rounded-full border-2 border-outline"></span>'; }).join('') + '</div>' +
        '<p class="text-body-sm text-error text-center min-h-[20px] mb-2" role="alert" data-err></p>' +
        '<div class="grid grid-cols-3 gap-2 max-w-[260px] mx-auto">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button type="button" class="btn btn-soft !h-14 text-headline-sm" data-n="' + n + '">' + n + '</button>'; }).join('') +
        '<button type="button" class="btn btn-ghost !h-14" data-hapus aria-label="Hapus satu digit">' + ic('backspace') + '</button><button type="button" class="btn btn-soft !h-14 text-headline-sm" data-n="0">0</button><button type="button" class="btn btn-primary !h-14" data-ok aria-label="Konfirmasi PIN">' + ic('check') + '</button></div>' +
        '<p class="text-label-sm text-on-surface-variant text-center mt-3">Salah 5 kali, PIN terkunci sementara.</p>' });
      var dots = $$('[data-dots] span', m.isi), err = $('[data-err]', m.isi), selesaiFlag = false;
      function gambar() { dots.forEach(function (d, i) { d.className = 'w-4 h-4 rounded-full border-2 ' + (i < pin.length ? 'bg-primary border-primary' : 'border-outline'); }); }
      function tutup(v) { if (selesaiFlag) return; selesaiFlag = true; document.removeEventListener('keydown', tombol, true); SKD.tutupModal(); selesai(v); }
      function tombol(ev) {
        if (/^\d$/.test(ev.key)) { ev.preventDefault(); tambah(ev.key); }
        else if (ev.key === 'Backspace') { ev.preventDefault(); pin = pin.slice(0, -1); gambar(); }
        else if (ev.key === 'Enter') { ev.preventDefault(); ok(); }
      }
      function tambah(n) { if (pin.length < 6) { pin += n; gambar(); err.textContent = ''; if (pin.length === 6) setTimeout(ok, 120); } }
      function ok() { if (pin.length !== 6) { err.textContent = 'PIN harus 6 digit.'; return; } tutup(pin); }
      $$('[data-n]', m.isi).forEach(function (b) { b.addEventListener('click', function () { tambah(b.getAttribute('data-n')); }); });
      $('[data-hapus]', m.isi).addEventListener('click', function () { pin = pin.slice(0, -1); gambar(); });
      $('[data-ok]', m.isi).addEventListener('click', ok);
      document.addEventListener('keydown', tombol, true);
      m.el.addEventListener('click', function (ev) { if (ev.target === m.el || ev.target.closest('[data-tutup]')) tutup(null); });
    });
  };

  function bacaPdfLampiran(files) {
    return Promise.all(Array.prototype.map.call(files, function (f) {
      if (f.type !== 'application/pdf' && !/\.pdf$/i.test(f.name)) return Promise.reject(new Error('Lampiran harus berkas PDF: ' + f.name));
      if (f.size > 3 * 1024 * 1024) return Promise.reject(new Error('Lampiran "' + f.name + '" melebihi 3 MB.'));
      return f.arrayBuffer().then(function (b) { return new Uint8Array(b); });
    }));
  }

  /* hasil persetujuan -> bila Engine B/hybrid, komposisi PDF di peramban lalu simpan */
  function lanjutHasil(r, idSurat, lampiranBytes) {
    if (!r.selesai) { SKD.toast('Persetujuan Anda tercatat. Menunggu penanda tangan berikutnya.', 'ok'); return Promise.resolve(); }
    if (r.perluKomposisi) {
      SKD.toast('Menyusun PDF di peramban…', 'info');
      return SKD.selesaikanKomposisi(idSurat, lampiranBytes).then(function () { SKD.toast('Surat disetujui dan PDF diterbitkan. Nomor: ' + r.nomor, 'ok'); });
    }
    if (lampiranBytes && lampiranBytes.length) SKD.toast('Lampiran tidak digabung: komposisi PDF di peramban tidak aktif untuk templat ini.', 'info');
    SKD.toast(r.menunggu ? (r.pesan || 'Persetujuan tercatat. PDF diproses ulang otomatis.') : 'Surat disetujui. Nomor: ' + r.nomor, r.menunggu ? 'info' : 'ok');
    if (r.peringatanTTE) setTimeout(function () { SKD.toast(r.peringatanTTE, 'info'); }, 600);
    return Promise.resolve();
  }

  SKD.rute('/persetujuan', function (ctx) {
    SKD.app(ctx, 'Persetujuan', function (el) {
      el.innerHTML = '<div class="mb-4"><h1 class="text-headline-lg">Persetujuan</h1><p class="text-body-sm text-on-surface-variant">Surat yang menunggu persetujuan Anda. Persetujuan ini berlabel <b>Persetujuan Internal</b> (bukan TTE Tersertifikasi).</p></div><div data-isi>' + UI.skel(3, 96) + '</div>';
      var bypassOn = false;
      function muat() {
        SKD.api('antrianSetuju', {}).then(function (d) {
          if (!ctx.masihAktif()) return;
          SKD.refreshBoot && SKD.refreshBoot();
          var h = $('[data-isi]', el), peringatan = '';
          if (!d.punyaPejabat && SKD.peran() !== 'SUPERADMIN') peringatan = '<div class="rounded-xl bg-warn-container text-warn px-4 py-3 mb-4 text-body-md" role="status">Akun Anda belum terhubung ke data Pejabat (e-mail harus sama). Hubungi Superadmin.</div>';
          else if (d.punyaPejabat && !d.pinAktif) peringatan = '<div class="rounded-xl bg-warn-container text-warn px-4 py-3 mb-4 text-body-md" role="status">PIN Anda belum aktif. Buat PIN lewat menu pengguna (pojok kanan atas) → <b>Buat PIN</b>, atau minta Superadmin mengatur ulang.</div>';
          var ada = d.items.length;
          h.innerHTML = peringatan + (ada ? '<div class="grid gap-3">' + d.items.map(function (s, i) {
            var lewat = s.diajukan ? Math.floor((Date.now() - new Date(s.diajukan).getTime()) / 864e5) : 0, telat = s.batasHari && lewat > s.batasHari;
            return '<article class="card !p-4" data-i="' + i + '"><div class="flex flex-wrap items-start gap-3"><div class="min-w-0 mr-auto"><a class="text-label-lg text-primary wrapit clamp2" href="#/surat/' + esc(s.idSurat) + '">' + esc(s.perihal) + '</a><div class="text-body-sm text-on-surface-variant wrapit">Kepada: ' + esc(s.tujuan || '–') + ' · Pemohon: ' + esc(s.pemohon) + '</div><div class="mt-2 flex flex-wrap gap-1.5">' + UI.badge(s.klasifikasi) + '<span class="badge b-info">Slot ' + esc(s.slot) + '</span>' + (telat ? '<span class="badge b-warn">Lewat ' + lewat + ' hari</span>' : '') + (s.giliran ? '' : '<span class="badge b-warn">Menunggu slot sebelumnya</span>') + '</div></div>' +
              '<div class="flex flex-wrap gap-2 noprint"><button class="btn btn-soft btn-sm" data-a="lihat">' + ic('visibility', '!text-[18px]') + ' Pratinjau</button><button class="btn btn-soft btn-sm" data-a="revisi">' + ic('edit_note', '!text-[18px]') + ' Minta Revisi</button><button class="btn btn-primary btn-sm" data-a="setuju"' + (s.giliran && d.pinAktif ? '' : ' disabled title="' + (s.giliran ? 'PIN belum aktif' : 'Belum giliran Anda') + '"') + '>' + ic('verified', '!text-[18px]') + ' Setujui</button></div></div></article>';
          }).join('') + '</div>' : UI.kosong('task_alt', 'Tidak ada surat yang menunggu', 'Surat baru yang memerlukan persetujuan Anda akan muncul di sini.'));
          $$('[data-i]', h).forEach(function (card) {
            var s = d.items[Number(card.getAttribute('data-i'))];
            $$('[data-a]', card).forEach(function (b) { b.addEventListener('click', function () { aksi(b.getAttribute('data-a'), s, b); }); });
          });
        }).catch(function (e) { $('[data-isi]', el).innerHTML = UI.galat(e.message, 'ps'); UI.pasangCoba(el, muat); });
      }
      function aksi(a, s, b) {
        if (a === 'lihat') return SKD.pratinjauSurat(s.idSurat);
        if (a === 'revisi') return SKD.tanya('Minta revisi', 'Catatan untuk pemohon (wajib)', { area: true, min: 5, maks: 500, ya: 'Kirim permintaan revisi' }).then(function (c) {
          if (!c) return; b.disabled = true;
          return SKD.api('mintaRevisi', { idSurat: s.idSurat, catatan: c }).then(function () { SKD.invalidasi(); SKD.toast('Permintaan revisi dikirim ke pemohon.', 'ok'); muat(); }).catch(function (e) { b.disabled = false; SKD.galat(e); });
        });
        if (a === 'setuju') {
          // opsi lampiran (Hybrid Bundle) dan catatan, lalu PIN
          var m = SKD.modal({ judul: 'Setujui surat', isi: '<p class="text-body-md wrapit mb-3"><b>' + esc(s.perihal) + '</b></p><div class="space-y-3"><div><label class="lbl" for="st-c">Catatan (opsional)</label><input id="st-c" class="field" maxlength="300"></div><div><label class="lbl" for="st-l">Gabungkan lampiran PDF (opsional, Hybrid Bundle)</label><input id="st-l" type="file" accept="application/pdf" multiple class="field !h-auto py-2"><p class="text-label-sm text-on-surface-variant mt-1">Maks. 3 MB per berkas. Digabung setelah halaman surat saat PDF disusun di peramban.</p></div></div><div class="flex justify-end gap-2 mt-5"><button class="btn btn-soft" data-tutup>Batal</button><button class="btn btn-primary" data-lanjut>Lanjut ke PIN</button></div>' });
          $('[data-lanjut]', m.isi).addEventListener('click', function () {
            var cat = $('#st-c', m.isi).value.trim(), files = $('#st-l', m.isi).files;
            var pLamp = files && files.length ? bacaPdfLampiran(files) : Promise.resolve([]);
            pLamp.then(function (lamp) {
              SKD.tutupModal();
              return SKD.mintaPin('Persetujuan Internal', 'Masukkan PIN untuk menyetujui. Tindakan ini tercatat di log audit.').then(function (pin) {
                if (!pin) return;
                b.disabled = true;
                return SKD.api('setujui', { idSurat: s.idSurat, pin: pin, catatan: cat, hybrid: lamp.length > 0 }, { timeout: 120000 }).then(function (r) { return lanjutHasil(r, s.idSurat, lamp); }).then(function () { SKD.invalidasi(); muat(); }).catch(function (e) { b.disabled = false; SKD.galat(e); muat(); });
              });
            }).catch(function (e) { SKD.galat(e); });
          });
        }
      }
      muat();

      // Persetujuan darurat Superadmin (hanya bila diaktifkan di Pengaturan)
      if (SKD.can('surat.bypass')) {
        SKD.api('settingsGet', {}).then(function (st) {
          bypassOn = !!(st && st.BYPASS_SUPERADMIN && String(st.BYPASS_SUPERADMIN.nilai) === 'true');
          if (!bypassOn || !ctx.masihAktif()) return;
          var box = document.createElement('section'); box.className = 'card mt-6 border border-warn/40';
          box.innerHTML = '<h2 class="text-headline-sm mb-1">Persetujuan darurat Superadmin</h2><p class="text-body-sm text-on-surface-variant mb-3">Hanya untuk keadaan mendesak. Alasan wajib dan tercatat jelas di log audit; seluruh penanda tangan diberi tahu.</p><div class="flex flex-wrap gap-2"><input class="field max-w-xs" placeholder="ID surat" aria-label="ID surat" data-id maxlength="60"><button class="btn btn-soft" data-by>' + ic('emergency', '!text-[18px]') + ' Setujui darurat</button></div>';
          el.appendChild(box);
          $('[data-by]', box).addEventListener('click', function () {
            var id = $('[data-id]', box).value.trim(); if (!id) { SKD.toast('Isi ID surat (lihat di halaman detail surat).', 'err'); return; }
            SKD.tanya('Persetujuan darurat', 'Alasan (min. 10 karakter)', { area: true, min: 10, maks: 300, ya: 'Setujui darurat' }).then(function (al) {
              if (!al) return;
              return SKD.api('bypassSetuju', { idSurat: id, alasan: al }, { timeout: 120000 }).then(function (r) { return lanjutHasil({ selesai: true, perluKomposisi: r.perluKomposisi, nomor: r.nomor, menunggu: r.menunggu }, id, []); }).then(function () { SKD.invalidasi(); muat(); }).catch(SKD.galat);
            });
          });
        }).catch(function () { /* pengaturan tak terbaca: bagian darurat disembunyikan */ });
      }
    });
  }, { login: true, izin: 'surat.setujui' });
})(window);
