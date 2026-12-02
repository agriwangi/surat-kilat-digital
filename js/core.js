/* Surat Kilat Digital v2.2 — core: namespace, API klien, cache SWR, sesi, tema, toast, modal, router */
(function (w) {
  'use strict';
  var C = w.SKD_CONFIG, SKD = w.SKD = { cfg: C, state: { user: null, boot: null }, pages: {}, util: {} };

  /* ---------- util ---------- */
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function ic(n, cls) { return '<span class="ms ' + (cls || '') + '" aria-hidden="true">' + esc(n) + '</span>'; }
  var BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  function tgl(v, pendek) {
    if (!v) return '–';
    var d = v instanceof Date ? v : new Date(String(v).length === 10 ? v + 'T00:00:00' : v);
    if (isNaN(d)) return esc(v);
    return d.getDate() + ' ' + (pendek ? BLN[d.getMonth()].slice(0, 3) : BLN[d.getMonth()]) + ' ' + d.getFullYear();
  }
  function tglWaktu(v) {
    if (!v) return '–'; var d = new Date(v); if (isNaN(d)) return esc(v);
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return tgl(d, true) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function angka(n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function debounce(f, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { f.apply(s, a); }, ms); }; }
  function q2o(qs) { var o = {}; String(qs || '').replace(/^\?/, '').split('&').forEach(function (p) { if (!p) return; var k = p.split('='); o[decodeURIComponent(k[0])] = decodeURIComponent((k[1] || '').replace(/\+/g, ' ')); }); return o; }
  function o2q(o) { var a = []; Object.keys(o || {}).forEach(function (k) { if (o[k] !== '' && o[k] !== null && o[k] !== undefined) a.push(encodeURIComponent(k) + '=' + encodeURIComponent(o[k])); }); return a.length ? '?' + a.join('&') : ''; }
  function b64ToBytes(b64) { var s = atob(b64), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  function bytesToB64(u8) { var s = '', ch = 0x8000; for (var i = 0; i < u8.length; i += ch) s += String.fromCharCode.apply(null, u8.subarray(i, i + ch)); return btoa(s); }
  function fileToB64(file) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1] || ''); }; r.onerror = function () { no(new Error('Gagal membaca berkas')); }; r.readAsDataURL(file); }); }
  function sha256Hex(u8) { return crypto.subtle.digest('SHA-256', u8).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }); }
  function unduh(nama, mime, u8OrStr) {
    var b = new Blob([u8OrStr], { type: mime }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = nama; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  SKD.util = { esc: esc, $: $, $$: $$, ic: ic, tgl: tgl, tglWaktu: tglWaktu, angka: angka, debounce: debounce, q2o: q2o, o2q: o2q, b64ToBytes: b64ToBytes, bytesToB64: bytesToB64, fileToB64: fileToB64, sha256Hex: sha256Hex, unduh: unduh, BLN: BLN };
  SKD.esc = esc; SKD.$ = $; SKD.$$ = $$; SKD.ic = ic;

  /* ---------- penyimpanan aman ---------- */
  var LS = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  SKD.LS = LS;

  /* ---------- IndexedDB kecil (cache SWR + draf offline) ---------- */
  var dbP = null;
  function db() {
    if (dbP) return dbP;
    dbP = new Promise(function (ok) {
      try {
        var rq = indexedDB.open('skd_v22', 1);
        rq.onupgradeneeded = function () { var d = rq.result; if (!d.objectStoreNames.contains('cache')) d.createObjectStore('cache'); if (!d.objectStoreNames.contains('draf')) d.createObjectStore('draf'); };
        rq.onsuccess = function () { ok(rq.result); };
        rq.onerror = function () { ok(null); };
      } catch (e) { ok(null); }
    });
    return dbP;
  }
  function idb(store, mode, fn) {
    return db().then(function (d) {
      if (!d) return null;
      return new Promise(function (ok) {
        try { var tx = d.transaction(store, mode), st = tx.objectStore(store), r = fn(st); tx.oncomplete = function () { ok(r && r.result !== undefined ? r.result : null); }; tx.onerror = function () { ok(null); }; } catch (e) { ok(null); }
      });
    });
  }
  SKD.idb = {
    get: function (s, k) { return idb(s, 'readonly', function (st) { return st.get(k); }); },
    put: function (s, k, v) { return idb(s, 'readwrite', function (st) { return st.put(v, k); }); },
    del: function (s, k) { return idb(s, 'readwrite', function (st) { return st.delete(k); }); },
    clear: function (s) { return idb(s, 'readwrite', function (st) { return st.clear(); }); },
    keys: function (s) { return idb(s, 'readonly', function (st) { return st.getAllKeys(); }); }
  };

  /* ---------- sesi ---------- */
  SKD.sesi = {
    baca: function () { return LS.get('skd_sesi'); },
    simpan: function (s) { LS.set('skd_sesi', s); },
    hapus: function () { LS.del('skd_sesi'); SKD.state.user = null; SKD.state.boot = null; SKD.mem = {}; SKD.idb.clear('cache'); },
    token: function () { var s = LS.get('skd_sesi'); return s && s.token ? s.token : null; }
  };
  SKD.mem = {};
  SKD.can = function (izin) { var u = SKD.state.user; return !!u && Array.isArray(u.izin) && (u.izin.indexOf('*') >= 0 || u.izin.indexOf(izin) >= 0); };
  SKD.peran = function () { return SKD.state.user ? SKD.state.user.peran : ''; };

  /* ---------- API klien ---------- */
  var BELUM_TOKEN = { ping: 1, landing: 1, verifikasi: 1, verifikasiHash: 1, loginSandi: 1, loginGoogle: 1 };
  function ApiError(code, message) { var e = new Error(message || 'Terjadi kesalahan'); e.code = code || 'SERVER'; return e; }
  function api(action, data, opt) {
    opt = opt || {};
    var body = { action: action, data: data || {} };
    if (!BELUM_TOKEN[action]) body.token = SKD.sesi.token();
    var ctl = ('AbortController' in w) ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, opt.timeout || 90000);
    return fetch(C.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { clearTimeout(to); if (!r.ok) throw ApiError('SERVER', 'Server menjawab ' + r.status); return r.json(); })
      .then(function (j) {
        if (!j || j.success !== true) {
          var code = j && j.code || 'SERVER';
          if ((code === 'AUTH_REQUIRED' || code === 'TOKEN_EXPIRED') && !BELUM_TOKEN[action] && !opt.tanpaLogout) { SKD.keluarPaksa(code === 'TOKEN_EXPIRED' ? 'Sesi berakhir, silakan masuk lagi.' : 'Silakan masuk.'); }
          throw ApiError(code, j && j.message);
        }
        return j.data;
      })
      .catch(function (e) {
        clearTimeout(to);
        if (e && e.code) throw e;
        var off = typeof navigator !== 'undefined' && navigator.onLine === false;
        throw ApiError(off ? 'OFFLINE' : 'JARINGAN', off ? 'Anda sedang offline.' : (e && e.name === 'AbortError' ? 'Permintaan terlalu lama. Coba lagi.' : 'Tidak dapat terhubung ke server.'));
      });
  }
  SKD.api = api;

  /* ---------- SWR: tampilkan cache langsung, segarkan di belakang ---------- */
  function kunci(action, data) { var u = SKD.state.user; return (u ? u.id : '-') + '|' + action + '|' + JSON.stringify(data || {}); }
  SKD.swr = function (action, data, onData, opt) {
    opt = opt || {}; var k = kunci(action, data), lanjut = true, adaCache = false;
    function kirim(d, dariCache) { if (lanjut) onData(d, dariCache); }
    var m = SKD.mem[k];
    var p0 = m ? Promise.resolve(m) : SKD.idb.get('cache', k);
    p0.then(function (c) {
      if (!c || !lanjut) return;
      SKD.mem[k] = c; adaCache = true; kirim(c.v, true);
    });
    var t0 = Date.now();
    return api(action, data, opt).then(function (v) {
      var rec = { v: v, t: Date.now() }; SKD.mem[k] = rec; SKD.idb.put('cache', k, rec);
      kirim(v, false); return v;
    }).catch(function (e) { if (opt.onError && lanjut) opt.onError(e, adaCache); else if (!adaCache) throw e; });
  };
  SKD.invalidasi = function (awalan) {
    Object.keys(SKD.mem).forEach(function (k) { if (!awalan || k.indexOf('|' + awalan) > 0) delete SKD.mem[k]; });
    SKD.idb.keys('cache').then(function (ks) { (ks || []).forEach(function (k) { if (!awalan || String(k).indexOf('|' + awalan) > 0) SKD.idb.del('cache', k); }); });
  };

  /* ---------- toast & modal ---------- */
  function toast(msg, jenis) {
    var box = $('#toasts'); if (!box) return;
    var el = document.createElement('div');
    el.setAttribute('role', jenis === 'err' ? 'alert' : 'status');
    el.className = 'pointer-events-auto flex items-start gap-2 rounded-xl px-4 py-3 shadow-lg text-body-sm max-w-sm ' + (jenis === 'err' ? 'bg-error text-on-error' : jenis === 'ok' ? 'bg-ok text-surface-container-lowest' : 'bg-inverse-surface text-inverse-on-surface');
    el.innerHTML = ic(jenis === 'err' ? 'error' : jenis === 'ok' ? 'check_circle' : 'info', 'text-[18px] mt-px') + '<span class="wrapit">' + esc(msg) + '</span>';
    box.appendChild(el); setTimeout(function () { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; setTimeout(function () { el.remove(); }, 350); }, jenis === 'err' ? 6000 : 3500);
  }
  SKD.toast = toast;
  SKD.galat = function (e) { toast((e && e.message) || 'Terjadi kesalahan', 'err'); };

  var modalAktif = null;
  SKD.modal = function (opt) {
    SKD.tutupModal();
    var el = document.createElement('div');
    el.className = 'fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4';
    el.innerHTML = '<div class="bg-surface-container-lowest text-on-surface w-full ' + (opt.lebar || 'sm:max-w-lg') + ' max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl shadow-2xl" role="dialog" aria-modal="true" aria-label="' + esc(opt.judul || 'Dialog') + '">' +
      '<div class="flex items-center justify-between gap-3 px-5 pt-5 pb-2 sticky top-0 bg-surface-container-lowest z-10"><h2 class="text-headline-sm">' + esc(opt.judul || '') + '</h2><button type="button" class="btn btn-ghost btn-sm !px-2" data-tutup aria-label="Tutup">' + ic('close') + '</button></div>' +
      '<div class="px-5 pb-5" data-isi></div></div>';
    document.body.appendChild(el); modalAktif = el;
    var isi = $('[data-isi]', el);
    if (typeof opt.isi === 'string') isi.innerHTML = opt.isi; else if (opt.isi) isi.appendChild(opt.isi);
    el.addEventListener('click', function (ev) { if (ev.target === el || ev.target.closest('[data-tutup]')) { if (!opt.kunci) SKD.tutupModal(); } });
    el._esc = function (ev) { if (ev.key === 'Escape' && !opt.kunci) SKD.tutupModal(); }; document.addEventListener('keydown', el._esc);
    var f = $('input,textarea,select,button.btn-primary', isi); if (f && !opt.tanpaFokus) setTimeout(function () { try { f.focus(); } catch (e) {} }, 50);
    if (opt.siap) opt.siap(isi, el);
    return { el: el, isi: isi, tutup: SKD.tutupModal };
  };
  SKD.tutupModal = function () { if (modalAktif) { document.removeEventListener('keydown', modalAktif._esc); modalAktif.remove(); modalAktif = null; } };
  SKD.konfirmasi = function (judul, pesan, labelYa, bahaya) {
    return new Promise(function (ok) {
      var m = SKD.modal({ judul: judul, kunci: false, isi: '<p class="text-body-md text-on-surface-variant mb-5 wrapit">' + esc(pesan) + '</p><div class="flex justify-end gap-2"><button class="btn btn-soft" data-tutup>Batal</button><button class="btn ' + (bahaya ? 'btn-danger' : 'btn-primary') + '" data-ya>' + esc(labelYa || 'Ya, lanjut') + '</button></div>' });
      $('[data-ya]', m.isi).addEventListener('click', function () { SKD.tutupModal(); ok(true); });
      m.el.addEventListener('click', function (ev) { if (ev.target === m.el || ev.target.closest('[data-tutup]')) ok(false); });
    });
  };
  SKD.tanya = function (judul, label, opt) {
    opt = opt || {};
    return new Promise(function (ok) {
      var m = SKD.modal({ judul: judul, isi: '<label class="lbl" for="tanya-in">' + esc(label) + '</label>' + (opt.area ? '<textarea id="tanya-in" class="field" rows="3"></textarea>' : '<input id="tanya-in" class="field" ' + (opt.tipe ? 'type="' + esc(opt.tipe) + '"' : '') + ' inputmode="' + esc(opt.mode || 'text') + '" maxlength="' + (opt.maks || 300) + '" autocomplete="off">') + '<p class="text-body-sm text-error mt-1 hidden" data-err></p><div class="flex justify-end gap-2 mt-4"><button class="btn btn-soft" data-tutup>Batal</button><button class="btn btn-primary" data-ya>' + esc(opt.ya || 'Simpan') + '</button></div>' });
      var inp = $('#tanya-in', m.isi);
      function kirim() { var v = inp.value.trim(); if (opt.min && v.length < opt.min) { var e = $('[data-err]', m.isi); e.textContent = 'Minimal ' + opt.min + ' karakter.'; e.classList.remove('hidden'); return; } SKD.tutupModal(); ok(v); }
      $('[data-ya]', m.isi).addEventListener('click', kirim);
      if (!opt.area) inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') kirim(); });
      m.el.addEventListener('click', function (ev) { if (ev.target === m.el || ev.target.closest('[data-tutup]')) ok(null); });
    });
  };

  /* ---------- tema ---------- */
  SKD.tema = {
    ambil: function () { return LS.get('skd_tema') || 'sistem'; },
    terapkan: function () {
      var t = SKD.tema.ambil(), gelap = t === 'gelap' || (t === 'sistem' && w.matchMedia && w.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.classList.toggle('dark', gelap);
      var m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', gelap ? '#0D1527' : '#1d5bbf');
      return gelap;
    },
    ganti: function () { var gelap = document.documentElement.classList.contains('dark'); LS.set('skd_tema', gelap ? 'terang' : 'gelap'); SKD.tema.terapkan(); document.dispatchEvent(new CustomEvent('skd:tema')); }
  };
  SKD.tema.terapkan();
  if (w.matchMedia) { try { w.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if (SKD.tema.ambil() === 'sistem') SKD.tema.terapkan(); }); } catch (e) {} }

  /* ---------- router (hash) ---------- */
  var rutes = [];
  SKD.rute = function (pola, fn, opt) { rutes.push({ re: new RegExp('^' + pola.replace(/:[a-z]+/gi, '([^/]+)') + '$'), fn: fn, opt: opt || {} }); };
  SKD.pergi = function (path) { if (location.hash === '#' + path) SKD.arahkan(); else location.hash = path; };
  SKD.sekarang = { path: '', q: {} };
  var tokenRute = 0;
  SKD.arahkan = function () {
    var h = location.hash.replace(/^#/, '') || '', qi = h.indexOf('?'), path = qi >= 0 ? h.slice(0, qi) : h, q = q2o(qi >= 0 ? h.slice(qi) : '');
    if (!path && /^\/v\/[^\/]+\/?$/.test(location.pathname)) path = decodeURIComponent(location.pathname).replace(/\/$/, '');
    SKD.sekarang = { path: path, q: q };
    if (!path) { path = SKD.sesi.token() ? '/dashboard' : '/'; if (path === '/dashboard') { location.replace('#/dashboard'); return; } }
    for (var i = 0; i < rutes.length; i++) {
      var m = rutes[i].re.exec(path);
      if (m) {
        var r = rutes[i], my = ++tokenRute;
        if (r.opt.login && !SKD.sesi.token()) { SKD.pergi('/masuk'); return; }
        if (r.opt.izin && !SKD.can(r.opt.izin)) { SKD.render404('Anda tidak berhak membuka halaman ini.'); return; }
        SKD.sekarang.token = my; SKD.sekarang.ctx = { args: m.slice(1), q: q, token: my, masihAktif: function () { return tokenRute === my; } };
        try { r.fn(SKD.sekarang.ctx); } catch (e) { console.error(e); SKD.render404('Terjadi kesalahan saat membuka halaman.'); }
        w.scrollTo(0, 0); return;
      }
    }
    SKD.render404();
  };
  SKD.render404 = function (pesan) {
    var el = $('#halaman') || $('#root'); if (!el) return;
    el.innerHTML = '<div class="card text-center py-12">' + ic('search_off', '!text-[40px] text-outline') + '<h1 class="text-headline-md mt-2">Halaman tidak tersedia</h1><p class="text-body-md text-on-surface-variant mt-1">' + esc(pesan || 'Alamat yang Anda buka tidak ditemukan.') + '</p><a class="btn btn-primary mt-4" href="#/' + (SKD.sesi.token() ? 'dashboard' : '') + '">Kembali</a></div>';
  };
  w.addEventListener('hashchange', function () { SKD.arahkan(); });

  /* ---------- keluar ---------- */
  SKD.keluarPaksa = function (pesan) {
    var ada = SKD.sesi.token(); SKD.sesi.hapus();
    if (ada) { toast(pesan || 'Sesi berakhir.', 'err'); }
    if (location.hash.indexOf('#/masuk') !== 0) location.hash = '/masuk';
  };
  SKD.keluar = function () { api('logout', {}, { tanpaLogout: true }).catch(function () {}).then(function () { SKD.sesi.hapus(); location.hash = '/masuk'; location.reload(); }); };

  /* ---------- kredit pencipta: wajib tampil permanen ---------- */
  SKD.kredit = function (kelas) { return '<span class="skd-kredit ' + (kelas || '') + '">Dibuat oleh <strong>' + esc(C.PENCIPTA) + '</strong> — Tlp. <a href="tel:' + esc(C.TELEPON) + '" class="underline">' + esc(C.TELEPON) + '</a></span>'; };
  SKD.jagaKredit = function () {
    function cek() {
      var ada = document.querySelector('.skd-kredit');
      if (!ada) {
        var f = document.createElement('div'); f.className = 'skd-kredit fixed bottom-0 inset-x-0 z-[60] text-center text-label-sm py-1 bg-inverse-surface text-inverse-on-surface';
        f.innerHTML = 'Dibuat oleh <strong>' + esc(C.PENCIPTA) + '</strong> — Tlp. ' + esc(C.TELEPON); document.body.appendChild(f);
      }
    }
    try { new MutationObserver(function () { cek(); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    cek();
  };
})(window);
