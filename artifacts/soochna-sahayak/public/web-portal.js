/* ============================================================
   SOOCHNA SAHAYAK — web-portal.js
   All business logic for PLP, Staff Attendance, Yoga modules
   Creator: Peeyush Singh Rao, AAO Grade II
   ============================================================ */

/* ============================================================
   SECTION 1: GLOBAL UTILITIES
   ============================================================ */
(function () {
  'use strict';

  /* debounce */
  window._debounce = function (fn, delay) {
    var t;
    return function () {
      var args = arguments, ctx = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(ctx, args); }, delay);
    };
  };

  window._withFocusRestore = function (fn) {
    var el = document.activeElement;
    var sel = null, selStart = null, selEnd = null;
    if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT')) {
      selStart = el.selectionStart;
      selEnd   = el.selectionEnd;
      if (el.id) {
        sel = '#' + el.id;
      } else {
        var ds = el.dataset, parts = [];
        if (ds.row   !== undefined) parts.push('[data-row="'   + ds.row   + '"]');
        if (ds.field !== undefined) parts.push('[data-field="' + ds.field + '"]');
        if (ds.k     !== undefined) parts.push('[data-k="'     + ds.k     + '"]');
        if (ds.kf    !== undefined) parts.push('[data-kf="'    + ds.kf    + '"]');
        if (ds.yi    !== undefined) parts.push('[data-yi="'    + ds.yi    + '"]');
        if (ds.yf    !== undefined) parts.push('[data-yf="'    + ds.yf    + '"]');
        if (ds.si    !== undefined) parts.push('[data-si="'    + ds.si    + '"]');
        if (ds.sf    !== undefined) parts.push('[data-sf="'    + ds.sf    + '"]');
        if (parts.length) sel = parts.join('');
      }
    }
    fn();
    if (sel) {
      var target = document.querySelector(sel);
      if (target) {
        target.focus();
        try { if (selStart !== null) target.setSelectionRange(selStart, selEnd); } catch (e) {}
      }
    }
  };

  /* -------- SOUND SYSTEM -------- */
  var _soundEnabled = localStorage.getItem('soundEnabled') !== 'false';
  var _audioCtx = null;

  function getCtx() {
    if (!_audioCtx) _audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    return _audioCtx;
  }
  function playTone(freq, gain, dur, type) {
    if (!_soundEnabled) return;
    try {
      var ctx = getCtx();
      var osc = ctx.createOscillator();
      var gn = ctx.createGain();
      osc.connect(gn); gn.connect(ctx.destination);
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gn.gain.setValueAtTime(gain, ctx.currentTime);
      gn.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.start(); osc.stop(ctx.currentTime + dur);
    } catch (e) {}
  }

  window.soundFX = {
    click:   function () { playTone(800, 0.06, 0.10, 'sine'); },
    success: function () {
      playTone(523, 0.12, 0.15, 'sine');
      setTimeout(function () { playTone(659, 0.15, 0.15, 'sine'); }, 80);
      setTimeout(function () { playTone(784, 0.18, 0.12, 'sine'); }, 170);
    },
    error:   function () {
      playTone(300, 0.15, 0.12, 'triangle');
      setTimeout(function () { playTone(260, 0.20, 0.10, 'triangle'); }, 120);
    },
    toggle:  function () { playTone(600, 0.05, 0.08, 'sine'); }
  };

  window.toggleSound = function () {
    _soundEnabled = !_soundEnabled;
    localStorage.setItem('soundEnabled', _soundEnabled ? 'true' : 'false');
    var btn = document.getElementById('sound-toggle');
    if (btn) { btn.innerHTML = _soundEnabled ? '🔊' : '🔇'; btn.title = _soundEnabled ? 'ध्वनि बंद करें' : 'ध्वनि चालू करें'; }
    window.soundFX.toggle();
  };
  setTimeout(function () {
    var btn = document.getElementById('sound-toggle');
    if (btn) { btn.innerHTML = _soundEnabled ? '🔊' : '🔇'; btn.title = _soundEnabled ? 'ध्वनि बंद करें' : 'ध्वनि चालू करें'; btn.onclick = window.toggleSound; }
  }, 200);

  /* -------- TOAST -------- */
  window.showToast = function (msg, dur) {
    dur = dur || 2200;
    var t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('show'); });
    setTimeout(function () {
      t.classList.remove('show');
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 250);
    }, dur);
  };

  /* -------- NAVIGATION -------- */
  var PANELS = ['home-screen', 'plp-panel', 'staff-att-panel', 'yog-panel'];

  window.showPanel = function (panelId) {
    PANELS.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });
    var target = document.getElementById(panelId);
    if (target) {
      target.style.display = 'flex';
      void target.offsetWidth;
      target.classList.add('page-transition');
      setTimeout(function () { target.classList.remove('page-transition'); }, 400);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  window._pdfDownloaded = { plp: false, att: false, yog: false };

  window.showHomeScreen = function () {
    if (window._pdfDownloaded.plp) {
      localStorage.removeItem('plp_draft');
      window._pdfDownloaded.plp = false;
    }
    if (window._pdfDownloaded.att) {
      localStorage.removeItem('att_draft');
      window._pdfDownloaded.att = false;
    }
    if (window._pdfDownloaded.yog) {
      localStorage.removeItem('yog_draft');
      window._pdfDownloaded.yog = false;
    }
    PANELS.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.style.display = (id === 'home-screen') ? 'flex' : 'none';
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /* -------- HISTORY -------- */
  var HK = 'ss_report_history', MAX_H = 20;

  function getHistory() {
    try { return JSON.parse(localStorage.getItem(HK) || '[]'); } catch (e) { return []; }
  }

  window._saveReportToHistory = function (entry) {
    var hist = getHistory();
    hist.unshift(entry);
    if (hist.length > MAX_H) hist = hist.slice(0, MAX_H);
    localStorage.setItem(HK, JSON.stringify(hist));
    renderHistorySection();
  };

  window._restoreHistory = function (id) {
    var entry = getHistory().filter(function (e) { return e.id === id; })[0];
    if (!entry) return;
    if (entry.type === 'plp') {
      localStorage.setItem('plp_draft', entry.snapshot);
      window.showPanel('plp-panel');
      setTimeout(function () { if (window._initPLP) window._initPLP(true); }, 200);
    } else if (entry.type === 'yog') {
      localStorage.setItem('yog_draft', entry.snapshot);
      window.showPanel('yog-panel');
      setTimeout(function () { if (window._initYog) window._initYog(true); }, 200);
    } else if (entry.type === 'att') {
      localStorage.setItem('att_draft', entry.snapshot);
      window.showPanel('staff-att-panel');
      setTimeout(function () { if (window._initAtt) window._initAtt(true); }, 200);
    }
  };

  window._deleteHistory = function (id) {
    var hist = getHistory().filter(function (e) { return e.id !== id; });
    localStorage.setItem(HK, JSON.stringify(hist));
    renderHistorySection();
  };

  var TYPE_ICONS = { plp: '📊', yog: '🧘', att: '📋' };

  function renderHistorySection() {
    var sec = document.getElementById('history-section');
    if (!sec) return;
    var hist = getHistory();
    if (!hist.length) { sec.style.display = 'none'; return; }
    sec.style.display = 'block';
    var list = sec.querySelector('.history-list');
    if (!list) return;
    list.innerHTML = hist.map(function (e) {
      var d = new Date(e.generatedAt).toLocaleDateString('hi-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      return '<div class="history-item">' +
        '<div class="history-icon">' + (TYPE_ICONS[e.type] || '📄') + '</div>' +
        '<div class="history-info">' +
          '<div class="history-title">' + (e.title || '') + '</div>' +
          '<div class="history-sub">' + (e.subtitle || '') + (e.period ? ' · ' + e.period : '') + '</div>' +
          '<div class="history-date">' + d + '</div>' +
        '</div>' +
        '<div class="history-actions">' +
          '<button class="btn btn-ghost btn-sm" onclick="window._restoreHistory(\'' + e.id + '\')">पुनः खोलें</button>' +
          '<button class="btn btn-danger btn-sm" onclick="window._deleteHistory(\'' + e.id + '\')">✕</button>' +
        '</div>' +
        '</div>';
    }).join('');
  }

  /* -------- CLICK RIPPLE + SOUND -------- */
  document.addEventListener('click', function (e) {
    var tgt = e.target.closest('.card,.btn,.add-row-btn,.back-btn,.rm-btn');
    if (!tgt) return;
    if (window.soundFX) window.soundFX.click();
    var rect = tgt.getBoundingClientRect();
    var size = Math.max(rect.width, rect.height) * 2.5;
    var rip = document.createElement('span');
    rip.className = 'ripple-wave';
    rip.style.cssText = 'width:' + size + 'px;height:' + size + 'px;left:' + (e.clientX - rect.left - size / 2) + 'px;top:' + (e.clientY - rect.top - size / 2) + 'px';
    tgt.style.position = 'relative'; tgt.style.overflow = 'hidden';
    tgt.appendChild(rip);
    setTimeout(function () { if (rip.parentNode) rip.parentNode.removeChild(rip); }, 600);
  });

  /* -------- SCROLL REVEAL -------- */
  var revObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('panel-visible'); revObs.unobserve(en.target); }
    });
  }, { threshold: 0.08 });
  setTimeout(function () {
    document.querySelectorAll('.scroll-reveal').forEach(function (el) { revObs.observe(el); });
  }, 300);

  /* -------- SCROLL GLOW -------- */
  window.addEventListener('scroll', function () {
    document.body.classList.toggle('scrolled', window.scrollY > 20);
  }, { passive: true });

  /* -------- INIT HISTORY -------- */
  setTimeout(renderHistorySection, 400);

  /* -------- THEME FORCE -------- */
  document.documentElement.setAttribute('data-theme', 'light');

})();

/* ============================================================
   SECTION 2: PLP REPORT MODULE
   ============================================================ */
(function () {
  'use strict';

  var KARYA_NAMES = [
    'ओपीडी',
    'प्रकृति परीक्षण',
    'आयुष सुविधा में पेनलबद्ध व्यक्तियों की संख्या',
    'उच्च रक्तचाप हेतु परीक्षित 30 वर्ष से अधिक आयु के व्यक्तियों का अनुपात',
    'मधुमेह हेतु परीक्षित 30 वर्ष से अधिक आयु के व्यक्तियों का अनुपात',
    'आयुष उपचार पा रहे मधुमेह रोगियों का अनुपात',
    'आयुष उपचार पा रहे उच्च रक्तचाप रोगियों का अनुपात',
    'जीवनशैली में परिवर्तन हेतु वर्ष में 06, सात दिवसीय अभियान',
    'परिवारों को वितरित ब्रोशर',
    'जनता की भागीदारी वाली अंतक्षेत्रीय बैठकों का आयोजन / भागीदारी'
  ];

  var PAD_BASE = { 'AMO': 5000, 'ANM': 2000, 'ASHA': 1000, 'नर्स/कम्पा': 2000 };
  var MONTHS = ['जनवरी','फरवरी','मार्च','अप्रैल','मई','जून','जुलाई','अगस्त','सितंबर','अक्टूबर','नवंबर','दिसंबर'];

  var state = {
    ahwcName: '',
    jila: '',
    maah: MONTHS[new Date().getMonth()],
    varsh: String(new Date().getFullYear()),
    rows: KARYA_NAMES.map(function () { return { lakshya: '', prapti: '' }; }),
    karmachari: [{ naam: '', pad: '', bank_khataa: '', bank_naam: '', ifsc: '', mobile: '' }]
  };

  /* ---- Calculations ---- */
  function calcPercent(l, p) {
    var lv = parseFloat(l), pv = parseFloat(p);
    if (!lv || !pv || lv <= 0) return 0;
    return Math.round((pv / lv) * 10000) / 100;
  }
  function calcRashi(pct) {
    if (pct < 31) return 0;
    if (pct <= 50) return Math.round((pct / 100) * 500);
    if (pct <= 70) return 375;
    return 500;
  }
  function getRashiArr() { return state.rows.map(function (r) { return calcRashi(calcPercent(r.lakshya, r.prapti)); }); }
  function getTotalRashi() { return getRashiArr().reduce(function (s, v) { return s + v; }, 0); }
  function getPerfPct() { return Math.round((getTotalRashi() / 5000) * 10000) / 100; }
  function getPayment(pad) { return Math.min(Math.round((getPerfPct() / 100) * (PAD_BASE[pad] || 0)), PAD_BASE[pad] || 0); }

  /* ---- Validators ---- */
  function validIfsc(v) { return /^[A-Z]{4}0[A-Z0-9]{6}$/.test((v || '').toUpperCase()); }
  function validMob(v)  { return /^\d{10}$/.test(v || ''); }
  function validAcc(v)  { return /^\d{9,}$/.test(v || ''); }

  /* ---- Render Table 1 (form) ---- */
  function renderT1() {
    var tbody = document.getElementById('plp-t1-body');
    if (!tbody) return;
    tbody.innerHTML = state.rows.map(function (r, i) {
      var pct = calcPercent(r.lakshya, r.prapti);
      var rashi = calcRashi(pct);
      var pc = 'pct-cell' + (pct > 100 ? ' pct-over' : '');
      return '<tr>' +
        '<td class="sno">' + (i+1) + '</td>' +
        '<td class="karya-name">' + KARYA_NAMES[i] + '</td>' +
        '<td><input class="field-input text-center" type="text" inputmode="numeric" value="' + (r.lakshya || '') + '" data-row="' + i + '" data-field="lakshya" placeholder="0"></td>' +
        '<td><input class="field-input text-center" type="text" inputmode="numeric" value="' + (r.prapti || '') + '" data-row="' + i + '" data-field="prapti" placeholder="0"></td>' +
        '<td class="' + pc + '">' + (pct || 0) + '%</td>' +
        '<td class="rashi-cell">₹' + rashi + '</td>' +
        '</tr>';
    }).join('');
    var tfoot = document.getElementById('plp-t1-foot');
    if (tfoot) {
      var total = getTotalRashi(), perf = getPerfPct();
      tfoot.innerHTML = '<tr style="background:var(--bg-elevated)"><td colspan="4" style="text-align:right;font-weight:700;padding:8px 12px;font-size:12px;">कुल योग:</td><td class="pct-cell" style="text-align:center">' + perf + '%</td><td class="rashi-cell">₹' + total + ' / ₹5000</td></tr>';
    }
  }

  /* ---- Render Table 2 (form) ---- */
  function renderT2() {
    var tbody = document.getElementById('plp-t2-body');
    if (!tbody) return;
    var PADS = ['AMO','ANM','ASHA','नर्स/कम्पा'];
    tbody.innerHTML = state.karmachari.map(function (k, i) {
      var pay = getPayment(k.pad);
      var iOk = k.ifsc ? (validIfsc(k.ifsc) ? 'td-valid' : 'td-invalid') : '';
      var mOk = k.mobile ? (validMob(k.mobile) ? 'td-valid' : 'td-invalid') : '';
      var aOk = k.bank_khataa ? (validAcc(k.bank_khataa) ? 'td-valid' : 'td-invalid') : '';
      return '<tr>' +
        '<td class="sno">' + (i+1) + '</td>' +
        '<td><input class="field-input" type="text" value="' + esc(k.naam) + '" data-k="' + i + '" data-kf="naam" placeholder="नाम"></td>' +
        '<td><select class="field-input" data-k="' + i + '" data-kf="pad"><option value="">-- चुनें --</option>' +
          PADS.map(function (p) { return '<option value="' + p + '"' + (k.pad === p ? ' selected' : '') + '>' + p + '</option>'; }).join('') +
        '</select></td>' +
        '<td class="' + aOk + '"><input class="field-input" type="text" inputmode="numeric" value="' + esc(k.bank_khataa) + '" data-k="' + i + '" data-kf="bank_khataa" placeholder="खाता नं."></td>' +
        '<td><input class="field-input" type="text" value="' + esc(k.bank_naam) + '" data-k="' + i + '" data-kf="bank_naam" placeholder="बैंक"></td>' +
        '<td class="' + iOk + '"><input class="field-input" type="text" value="' + esc(k.ifsc) + '" data-k="' + i + '" data-kf="ifsc" placeholder="IFSC" style="text-transform:uppercase"></td>' +
        '<td class="' + mOk + '"><input class="field-input" type="text" inputmode="numeric" value="' + esc(k.mobile) + '" data-k="' + i + '" data-kf="mobile" placeholder="मोबाइल" maxlength="10"></td>' +
        '<td class="rashi-cell">₹' + pay + '</td>' +
        '<td><button class="rm-btn" data-rm="' + i + '"' + (state.karmachari.length <= 1 ? ' disabled' : '') + '>✕</button></td>' +
        '</tr>';
    }).join('');
    var tfoot = document.getElementById('plp-t2-foot');
    if (tfoot) {
      var tot = state.karmachari.reduce(function (s, k) { return s + getPayment(k.pad); }, 0);
      tfoot.innerHTML = '<tr style="background:var(--bg-elevated)"><td colspan="7" style="text-align:right;font-weight:700;padding:8px 12px;font-size:12px;">कुल भुगतान:</td><td class="rashi-cell">₹' + tot + '</td><td></td></tr>';
    }
  }

  /* ---- Render Document preview ---- */
  function renderDoc() {
    setText('doc-ahwc', state.ahwcName || '—');
    setText('doc-jila', state.jila || '—');
    setText('doc-maah', state.maah + ' ' + state.varsh);
    setText('doc-sig-ahwc', state.ahwcName || '—');

    var dt1 = document.getElementById('doc-t1-body');
    if (dt1) {
      dt1.innerHTML = state.rows.map(function (r, i) {
        var pct = calcPercent(r.lakshya, r.prapti);
        var rashi = calcRashi(pct);
        return '<tr>' +
          '<td style="text-align:center;font-weight:700;color:#0a6e6e">' + (i+1) + '</td>' +
          '<td class="karya-name">' + KARYA_NAMES[i] + '</td>' +
          '<td style="text-align:center">' + (r.lakshya || '—') + '</td>' +
          '<td style="text-align:center">' + (r.prapti || '—') + '</td>' +
          '<td style="text-align:center;background:#fef5e7;font-weight:700;color:#d97706">' + pct + '%</td>' +
          '<td style="text-align:center;font-weight:700;color:#0a6e6e">₹' + rashi + '</td>' +
          '</tr>';
      }).join('');
    }
    var dt1f = document.getElementById('doc-t1-foot');
    if (dt1f) {
      dt1f.innerHTML = '<tr style="background:#f0fafa"><td colspan="4" style="text-align:right;font-weight:700;padding:5px 8px">कुल:</td>' +
        '<td style="text-align:center;font-weight:700;background:#fef5e7;color:#d97706">' + getPerfPct() + '%</td>' +
        '<td style="text-align:center;font-weight:700;color:#0a6e6e">₹' + getTotalRashi() + '</td></tr>';
    }
    var dt2 = document.getElementById('doc-t2-body');
    if (dt2) {
      dt2.innerHTML = state.karmachari.map(function (k, i) {
        return '<tr>' +
          '<td style="text-align:center;font-weight:700;color:#0a6e6e">' + (i+1) + '</td>' +
          '<td>' + (k.naam || '—') + '</td>' +
          '<td style="text-align:center">' + (k.pad || '—') + '</td>' +
          '<td style="text-align:center">' + (k.bank_khataa || '—') + '</td>' +
          '<td>' + (k.bank_naam || '—') + '</td>' +
          '<td style="text-align:center">' + (k.ifsc || '—') + '</td>' +
          '<td style="text-align:center">' + (k.mobile || '—') + '</td>' +
          '<td style="text-align:center;font-weight:700;color:#0a6e6e">₹' + getPayment(k.pad) + '</td>' +
          '</tr>';
      }).join('');
    }
    var dt2f = document.getElementById('doc-t2-foot');
    if (dt2f) {
      var tot = state.karmachari.reduce(function (s, k) { return s + getPayment(k.pad); }, 0);
      dt2f.innerHTML = '<tr style="background:#f0fafa"><td colspan="7" style="text-align:right;font-weight:700;padding:5px 8px">कुल भुगतान:</td><td style="text-align:center;font-weight:700;color:#0a6e6e">₹' + tot + '</td></tr>';
    }
    var certEl = document.getElementById('doc-certify-text');
    if (certEl) certEl.textContent = 'प्रमाणित किया जाता है कि उपर्युक्त सूची में अंकित AMO, नर्स-कंपाउंडर, ए.एन.एम. व आशा कार्मिकों द्वारा माह ' + state.maah + ' ' + state.varsh + ' में मूल्यांकन सूचकों के अनुसार कार्य संपादित किया गया है एवं इससे संबंधित रिकॉर्ड सुरक्षित रख लिया गया है। अतः संबंधित को निर्धारित मासिक दर से PLP का भुगतान किए जाने की अनुशंसा की जाती है।';
  }

  function renderAll() { renderT1(); renderT2(); renderDoc(); }

  /* ---- Draft ---- */
  var saveDraft = window._debounce(function () {
    localStorage.setItem('plp_draft', JSON.stringify(state));
  }, 1500);

  function loadDraft() {
    try {
      var d = JSON.parse(localStorage.getItem('plp_draft') || 'null');
      if (!d) return false;
      if (d.ahwcName !== undefined) state.ahwcName = d.ahwcName;
      if (d.jila !== undefined) state.jila = d.jila;
      if (d.maah) state.maah = d.maah;
      if (d.varsh) state.varsh = d.varsh;
      if (Array.isArray(d.rows) && d.rows.length === 10) state.rows = d.rows;
      if (Array.isArray(d.karmachari)) state.karmachari = d.karmachari;
      window.showToast('📂 PLP ड्राफ्ट पुनः लोड किया गया');
      return true;
    } catch (e) { return false; }
  }

  function syncForm() {
    setVal('ahwc-name', state.ahwcName);
    setVal('jila', state.jila);
    setVal('maah', state.maah);
    setVal('varsh', state.varsh);
  }

  /* ---- Event handlers ---- */
  function updateT1RowCells(rowIdx) {
    var tbody = document.getElementById('plp-t1-body');
    var tfoot = document.getElementById('plp-t1-foot');
    if (!tbody) return;
    var tr = tbody.rows[rowIdx];
    if (!tr) return;
    var r = state.rows[rowIdx];
    var pct = calcPercent(r.lakshya, r.prapti);
    var rashi = calcRashi(pct);
    tr.cells[4].textContent = (pct || 0) + '%';
    tr.cells[4].className = 'pct-cell' + (pct > 100 ? ' pct-over' : '');
    tr.cells[5].textContent = '₹' + rashi;
    if (tfoot && tfoot.rows[0]) {
      tfoot.rows[0].cells[4].textContent = getPerfPct() + '%';
      tfoot.rows[0].cells[5].textContent = '₹' + getTotalRashi() + ' / ₹5000';
    }
  }

  function onInput(e) {
    var tgt = e.target;
    if (tgt.id === 'ahwc-name') { state.ahwcName = tgt.value; setText('doc-ahwc', tgt.value || '—'); setText('doc-sig-ahwc', tgt.value || '—'); saveDraft(); return; }
    if (tgt.id === 'jila')      { state.jila = tgt.value; setText('doc-jila', tgt.value || '—'); saveDraft(); return; }
    if (tgt.id === 'maah')      { state.maah = tgt.value; renderAll(); saveDraft(); return; }
    if (tgt.id === 'varsh')     { state.varsh = tgt.value; renderAll(); saveDraft(); return; }
    var row = tgt.dataset.row, field = tgt.dataset.field;
    if (row !== undefined && (field === 'lakshya' || field === 'prapti')) {
      state.rows[parseInt(row)][field] = tgt.value;
      updateT1RowCells(parseInt(row));
      saveDraft(); return;
    }
    var k = tgt.dataset.k, kf = tgt.dataset.kf;
    if (k !== undefined && kf) {
      var val = tgt.value;
      if (kf === 'ifsc') val = val.toUpperCase();
      state.karmachari[parseInt(k)][kf] = val;
      if (kf === 'pad' || e.type === 'change') { renderT2(); }
      renderDoc(); saveDraft();
    }
  }

  function onClick(e) {
    var rmBtn = e.target.closest('[data-rm]');
    if (rmBtn) {
      var idx = parseInt(rmBtn.dataset.rm);
      if (state.karmachari.length > 1) { state.karmachari.splice(idx, 1); renderAll(); saveDraft(); }
      return;
    }
    if (e.target.closest('#add-karma-btn')) {
      state.karmachari.push({ naam: '', pad: '', bank_khataa: '', bank_naam: '', ifsc: '', mobile: '' });
      renderAll(); saveDraft(); return;
    }
    if (e.target.closest('#btn-plp-preview')) {
      var pw = document.getElementById('plp-preview-wrap');
      if (pw) { var v = pw.style.display === 'block'; pw.style.display = v ? 'none' : 'block'; if (!v) pw.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      return;
    }
    if (e.target.closest('#btn-plp-print')) { window.print(); return; }
  }

  /* ---- PDF Export ---- */
  function exportPDF() {
    var errors = [];
    if (!state.ahwcName.trim()) errors.push('AHWC का नाम आवश्यक है');
    if (!state.jila.trim()) errors.push('जिला आवश्यक है');
    state.karmachari.forEach(function (k, i) {
      if (!k.pad || !k.pad.trim()) errors.push('कर्मचारी ' + (i+1) + ': पद आवश्यक है');
      if (k.ifsc && !validIfsc(k.ifsc)) errors.push('कर्मचारी ' + (i+1) + ': IFSC अमान्य (जैसे: SBIN0001234)');
      if (k.mobile && !validMob(k.mobile)) errors.push('कर्मचारी ' + (i+1) + ': मोबाइल 10 अंक होना चाहिए');
      if (k.bank_khataa && !validAcc(k.bank_khataa)) errors.push('कर्मचारी ' + (i+1) + ': बैंक खाता कम से कम 9 अंक होना चाहिए');
    });
    var eb = document.getElementById('err-box');
    if (eb) {
      if (errors.length) { eb.style.display = 'block'; eb.innerHTML = errors.map(function (e) { return '<div>⚠️ ' + e + '</div>'; }).join(''); window.soundFX.error(); return; }
      eb.style.display = 'none'; eb.innerHTML = '';
    }
    if (!window.html2canvas || !window.jspdf) { window.showToast('⏳ PDF लाइब्रेरी लोड हो रही है...'); return; }
    var ov = document.getElementById('overlay'); if (ov) ov.classList.add('active');
    var pw = document.getElementById('plp-preview-wrap');
    var wasHidden = pw && pw.style.display !== 'block';
    renderDoc();
    if (pw) pw.style.display = 'block';
    var el = document.getElementById('doc-page');
    document.fonts.ready.then(function () {
      setTimeout(function () {
        var allEls = el ? el.querySelectorAll('*') : [];
        allEls.forEach(function (e) { e.style.fontFamily = "'Noto Serif Devanagari', 'Noto Sans Devanagari', serif"; });
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            var jsPDF = window.jspdf.jsPDF;
            window.html2canvas(el, {
              scale: 2, useCORS: true, letterRendering: true, scrollY: 0,
              windowWidth: 794, logging: false, backgroundColor: '#ffffff'
            }).then(function (canvas) {
              allEls.forEach(function (e) { e.style.fontFamily = ''; });
              if (wasHidden && pw) pw.style.display = 'none';
              var imgData = canvas.toDataURL('image/jpeg', 0.97);
              var pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
              var pdfW = pdf.internal.pageSize.getWidth();
              var pdfH = pdf.internal.pageSize.getHeight();
              var aspect = canvas.width / canvas.height;
              var imgW = pdfW - 10, imgH = (pdfW - 10) / aspect;
              if (imgH > pdfH - 10) { imgH = pdfH - 10; imgW = imgH * aspect; }
              pdf.addImage(imgData, 'JPEG', (pdfW - imgW) / 2, 5, imgW, imgH);
              pdf.save('PLP_' + state.ahwcName.replace(/\s/g,'_') + '_' + state.maah + '_' + state.varsh + '.pdf');
              if (ov) ov.classList.remove('active');
              window.soundFX.success();
              var btn = document.getElementById('btn-pdf');
              if (btn) { btn.classList.add('success-pulse'); setTimeout(function () { btn.classList.remove('success-pulse'); }, 600); }
              window._saveReportToHistory({ id: Date.now().toString(), type: 'plp', title: 'PLP रिपोर्ट', subtitle: state.ahwcName, period: state.maah + ' ' + state.varsh, generatedAt: new Date().toISOString(), snapshot: JSON.stringify(state) });
              window._pdfDownloaded.plp = true;
              window.showToast('✅ PDF सफलतापूर्वक सहेजी गई');
            }).catch(function () {
              allEls.forEach(function (e) { e.style.fontFamily = ''; });
              if (wasHidden && pw) pw.style.display = 'none';
              if (ov) ov.classList.remove('active');
              window.soundFX.error(); window.showToast('❌ PDF निर्यात विफल। पुनः प्रयास करें।');
            });
          });
        });
      }, 500);
    });
  }

  /* ---- Excel Export ---- */
  function exportExcel() {
    if (!window.XLSX) { window.showToast('⏳ कृपया प्रतीक्षा करें...'); return; }
    var wb = window.XLSX.utils.book_new();
    var data = [
      ['PLP Report — ' + state.ahwcName, '', '', '', '', ''],
      ['AHWC:', state.ahwcName, 'जिला:', state.jila, 'माह:', state.maah + ' ' + state.varsh],
      [],
      ['तालिका 1 — प्रदर्शन'],
      ['क्र.', 'कार्य का नाम', 'लक्ष्य', 'प्राप्ति', 'प्रतिशत', 'राशि (₹)']
    ];
    state.rows.forEach(function (r, i) {
      var pct = calcPercent(r.lakshya, r.prapti);
      data.push([i+1, KARYA_NAMES[i], r.lakshya, r.prapti, pct + '%', calcRashi(pct)]);
    });
    data.push(['', '', '', 'कुल:', getPerfPct() + '%', getTotalRashi()]);
    data.push([]);
    data.push(['तालिका 2 — कर्मचारी भुगतान']);
    data.push(['क्र.', 'नाम', 'पद', 'खाता', 'बैंक', 'IFSC', 'मोबाइल', 'भुगतान (₹)']);
    state.karmachari.forEach(function (k, i) {
      data.push([i+1, k.naam, k.pad, k.bank_khataa, k.bank_naam, k.ifsc, k.mobile, getPayment(k.pad)]);
    });
    var ws = window.XLSX.utils.aoa_to_sheet(data);
    ws['!cols'] = [{wch:5},{wch:45},{wch:10},{wch:10},{wch:10},{wch:14},{wch:14},{wch:14}];
    window.XLSX.utils.book_append_sheet(wb, ws, 'PLP');
    window.XLSX.writeFile(wb, 'PLP_' + state.ahwcName.replace(/\s/g,'_') + '_' + state.maah + '.xlsx');
    window.showToast('✅ Excel डाउनलोड हो रहा है...');
  }

  /* ---- Init ---- */
  function initPLP(fromRestore) {
    if (!document.getElementById('plp-t1-body')) return;
    if (!fromRestore) loadDraft();
    // Month select
    var maahEl = document.getElementById('maah');
    if (maahEl) maahEl.innerHTML = MONTHS.map(function (m) { return '<option value="' + m + '"' + (m === state.maah ? ' selected' : '') + '>' + m + '</option>'; }).join('');
    // Year select
    var varshEl = document.getElementById('varsh');
    if (varshEl) {
      var cy = new Date().getFullYear();
      varshEl.innerHTML = [-2,-1,0,1,2,3].map(function (d) { var y = cy + d; return '<option value="' + y + '"' + (String(y) === state.varsh ? ' selected' : '') + '>' + y + '</option>'; }).join('');
    }
    syncForm(); renderAll();
    var panel = document.getElementById('plp-panel');
    if (!panel) return;
    panel.removeEventListener('input', onInput);
    panel.removeEventListener('change', onInput);
    panel.removeEventListener('click', onClick);
    panel.addEventListener('input', onInput);
    panel.addEventListener('change', onInput);
    panel.addEventListener('click', onClick);
    var pdfBtn = document.getElementById('btn-pdf'); if (pdfBtn) pdfBtn.onclick = exportPDF;
    var xlBtn = document.getElementById('btn-excel'); if (xlBtn) xlBtn.onclick = exportExcel;
  }

  window._initPLP = initPLP;

  /* Card click → init */
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-target="plp-panel"]')) {
      window.showPanel('plp-panel'); setTimeout(function () { initPLP(); }, 200);
    }
  });

  /* Watch panel visibility */
  var plpObs = null;
  setTimeout(function () {
    var p = document.getElementById('plp-panel');
    if (p && !plpObs) {
      plpObs = new MutationObserver(function () { if (p.style.display !== 'none') { initPLP(); } });
      plpObs.observe(p, { attributes: true, attributeFilter: ['style'] });
    }
  }, 500);

})();

/* ============================================================
   SECTION 3: STAFF ATTENDANCE MODULE
   ============================================================ */
(function () {
  'use strict';

  var ATT_OPTIONS = ['उपस्थित','Day Off','CL','Child Care Leave','PL','परिवर्तित अवकाश','असाधारण अवकाश','प्रसूति अवकाश','पितृत्व अवकाश','स्वेच्छा से अनुपस्थिति','On Duty','अवकाश पर','कार्यमुक्त'];

  var attState = {
    office: '', kramank: '', codeno: '', date: '', fromDate: '', toDate: '', note: '',
    staff: [{ naam: '', pad: '', prevCL: 0 }],
    attendance: {}
  };

  var previewMode = false;

  /* ---- Date helpers ---- */
  function parseDate(s) { return s ? new Date(s + 'T00:00:00') : null; }
  function fmtDate(d) {
    if (!d) return '';
    var dd = ('0' + d.getDate()).slice(-2);
    var mm = ('0' + (d.getMonth()+1)).slice(-2);
    var yyyy = d.getFullYear();
    return dd + '/' + mm + '/' + yyyy;
  }
  function fmtMonthYear(d) {
    var MNAMES = ['जनवरी','फरवरी','मार्च','अप्रैल','मई','जून','जुलाई','अगस्त','सितंबर','अक्टूबर','नवंबर','दिसंबर'];
    return MNAMES[d.getMonth()] + ' ' + d.getFullYear();
  }
  function dayDiff(d1, d2) { return Math.round((d2 - d1) / 86400000); }

  function getDateRange() {
    var from = parseDate(attState.fromDate), to = parseDate(attState.toDate);
    if (!from || !to || to < from) return [];
    var diff = dayDiff(from, to);
    if (diff > 30) { window.showToast('⚠️ अवधि अधिकतम 31 दिन होनी चाहिए'); return []; }
    var dates = [];
    for (var d = new Date(from.getTime()); d <= to; d.setDate(d.getDate()+1)) {
      dates.push(new Date(d.getTime()));
    }
    return dates;
  }

  /* ---- Build month groups for header ---- */
  function buildMonthGroups(dates) {
    var groups = [];
    dates.forEach(function (d) {
      var key = d.getMonth() + '_' + d.getFullYear();
      if (!groups.length || groups[groups.length-1].key !== key) {
        groups.push({ key: key, label: fmtMonthYear(d), days: [d] });
      } else {
        groups[groups.length-1].days.push(d);
      }
    });
    return groups;
  }

  /* ---- Render attendance table ---- */
  function renderAttTable() {
    var dates = getDateRange();
    var thead = document.getElementById('att-thead');
    var tbody = document.getElementById('att-tbody');
    if (!thead || !tbody) return;

    if (!dates.length) {
      thead.innerHTML = ''; tbody.innerHTML = ''; return;
    }

    var groups = buildMonthGroups(dates);

    // Build thead (2 rows: month groups + day numbers)
    // Row 1: fixed cols + month groups
    var hr1 = '<tr>';
    hr1 += '<th class="att4-th-no" rowspan="2">क्र.सं.</th>';
    hr1 += '<th class="att4-th-name" rowspan="2">कार्मिक का नाम मय पद</th>';
    groups.forEach(function (g) {
      hr1 += '<th class="month-group-head" colspan="' + g.days.length + '">' + g.label + '</th>';
    });
    hr1 += '<th class="att4-th-sum" rowspan="2"><div class="att4-cl-wrap"><div class="att4-day-head">CL (वर्तमान)</div></div></th>';
    hr1 += '<th class="att4-th-sum" rowspan="2"><div class="att4-cl-wrap"><div class="att4-day-head">CL (पूर्व अवधि)</div></div></th>';
    hr1 += '<th class="att4-th-sum" rowspan="2"><div class="att4-cl-wrap"><div class="att4-day-head">कुल CL</div></div></th>';
    hr1 += '<th class="att4-td-del no-print" rowspan="2"></th>';
    hr1 += '</tr>';

    // Row 2: day numbers
    var hr2 = '<tr>';
    dates.forEach(function (d) {
      hr2 += '<th class="att4-th-day"><div class="att4-day-head">' + d.getDate() + '</div></th>';
    });
    hr2 += '</tr>';

    thead.innerHTML = hr1 + hr2;

    // Build tbody
    tbody.innerHTML = attState.staff.map(function (s, si) {
      var clCount = 0;
      var cells = dates.map(function (d) {
        var key = si + '_' + d.toISOString().split('T')[0];
        var val = attState.attendance[key] || 'उपस्थित';
        if (val === 'CL') clCount++;
        var opts = ATT_OPTIONS.map(function (o) { return '<option value="' + o + '"' + (val === o ? ' selected' : '') + '>' + o + '</option>'; }).join('');
        var abbr = getAbbr(val);
        var cc = getAttColorClass(val);
        return '<td class="att4-day-cell">' +
          '<div class="att4-cell-wrap">' +
            '<span class="att4-vspan ' + cc + '"><span class="att4-vtext">' + abbr + '</span></span>' +
            '<select class="att4-sel" data-key="' + key + '">' + opts + '</select>' +
          '</div>' +
          '</td>';
      }).join('');
      var prevCL = parseInt(s.prevCL) || 0;
      return '<tr data-si="' + si + '">' +
        '<td style="text-align:center">' + (si+1) + '</td>' +
        '<td>' +
          '<input class="att4-ninp" type="text" value="' + esc(s.naam) + '" data-si="' + si + '" data-sf="naam" placeholder="नाम / पद">' +
          '<span class="att4-name-print">' + (s.naam || '—') + '</span>' +
        '</td>' +
        cells +
        '<td style="text-align:center;font-weight:700;color:#0a6e6e">' + clCount + '</td>' +
        '<td style="text-align:center">' +
          '<input class="att4-dinp" type="number" min="0" max="365" value="' + prevCL + '" data-si="' + si + '" data-sf="prevCL">' +
          '<span class="att4-prevCL-pdf">' + prevCL + '</span>' +
        '</td>' +
        '<td style="text-align:center;font-weight:700">' + (clCount + prevCL) + '</td>' +
        '<td class="att4-td-del no-print"><button class="rm-btn" data-att-rm="' + si + '"' + (attState.staff.length <= 1 ? ' disabled' : '') + '>✕</button></td>' +
        '</tr>';
    }).join('');

    updateDocMeta();
  }

  function getAbbr(val) {
    return val || 'उपस्थित';
  }

  function getAttColorClass(val) {
    if (val === 'उपस्थित') return 'att-c-u';
    if (val === 'Day Off') return 'att-c-off';
    if (val === 'CL' || val === 'Child Care Leave') return 'att-c-cl';
    if (val === 'On Duty') return 'att-c-od';
    if (val === 'स्वेच्छा से अनुपस्थिति' || val === 'असाधारण अवकाश') return 'att-c-ab';
    return 'att-c-lv';
  }

  function updateDocMeta() {
    setText('att-doc-office', attState.office || '—');
    setText('att-doc-kramank', attState.kramank || '—');
    setText('att-doc-code', attState.codeno || '—');
    setText('att-doc-date', attState.date ? fmtDate(new Date(attState.date + 'T00:00:00')) : '—');
    setText('att-doc-sig-office', attState.office ? attState.office : '');
    var from = parseDate(attState.fromDate), to = parseDate(attState.toDate);
    setText('att-doc-period', from && to ? 'उपस्थिति अवधि: ' + fmtDate(from) + ' से ' + fmtDate(to) + ' तक' : 'उपस्थिति अवधि: — से — तक');
    var noteEl = document.getElementById('att-doc-note-wrap');
    var noteTextEl = document.getElementById('att-doc-note');
    if (noteEl && noteTextEl) {
      if (attState.note) { noteEl.style.display = 'block'; noteTextEl.textContent = attState.note; }
      else { noteEl.style.display = 'none'; }
    }
  }

  /* ---- Draft ---- */
  var saveAttDraft = window._debounce(function () {
    localStorage.setItem('att_draft', JSON.stringify(attState));
  }, 1500);

  function loadAttDraft() {
    try {
      var d = JSON.parse(localStorage.getItem('att_draft') || 'null');
      if (!d) return false;
      Object.assign(attState, d);
      syncAttForm();
      window.showToast('📂 उपस्थिति ड्राफ्ट पुनः लोड किया गया');
      return true;
    } catch (e) { return false; }
  }

  function syncAttForm() {
    setVal('att-office', attState.office);
    setVal('att-kramank', attState.kramank);
    setVal('att-codeno', attState.codeno);
    setVal('att-date', attState.date);
    setVal('att-from', attState.fromDate);
    setVal('att-to', attState.toDate);
    setVal('att-note', attState.note);
  }

  /* ---- Preview mode ---- */
  function togglePreview() {
    previewMode = !previewMode;
    var docEl = document.getElementById('att-doc');
    var banner = document.getElementById('att-preview-banner');
    if (previewMode) {
      if (docEl) docEl.classList.add('att4-pdf-mode');
      if (banner) banner.classList.add('visible');
    } else {
      if (docEl) docEl.classList.remove('att4-pdf-mode');
      if (banner) banner.classList.remove('visible');
    }
  }

  /* ---- PDF Export (html2canvas + jspdf) ---- */
  function exportAttPDF() {
    if (!window.html2canvas || !window.jspdf) { window.showToast('⏳ PDF लाइब्रेरी लोड हो रही है...'); return; }
    var office = attState.office || 'Staff';
    var ov = document.getElementById('overlay'); if (ov) ov.classList.add('active');
    var docEl = document.getElementById('att-doc');
    if (!docEl) { if (ov) ov.classList.remove('active'); return; }

    // Enable pdf mode
    docEl.classList.add('att4-pdf-mode');
    var docPage = document.getElementById('att-doc-page');
    var origTransform = docPage ? docPage.style.transform : '';
    if (docPage) { docPage.style.transform = 'none'; docPage.style.marginBottom = '0'; }

    // Remove overflow clip so the full table width is captured without clipping
    var tableWrap = docPage ? docPage.querySelector('.att4-table-wrap') : null;
    var origOverflow = tableWrap ? tableWrap.style.overflowX : '';
    if (tableWrap) tableWrap.style.overflowX = 'visible';

    function restoreState(allEls) {
      docEl.classList.remove('att4-pdf-mode');
      if (docPage) { docPage.style.transform = origTransform; docPage.style.marginBottom = ''; }
      if (tableWrap) tableWrap.style.overflowX = origOverflow;
      if (allEls) allEls.forEach(function (el) { el.style.fontFamily = ''; });
    }

    document.fonts.ready.then(function () {
      setTimeout(function () {
        // Force Noto fonts FIRST, then wait for reflow before measuring height
        var allEls = docPage ? docPage.querySelectorAll('*') : [];
        allEls.forEach(function (el) {
          el.style.fontFamily = "'Noto Sans Devanagari', 'Noto Serif Devanagari', sans-serif";
        });

        // Two rAF frames ensure browser has reflowed with Noto fonts before measuring
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            var jsPDF = window.jspdf.jsPDF;
            // Read scrollHeight AFTER font reflow — captures any expansion from Devanagari
            var contentH = docPage ? Math.max(docPage.scrollHeight, 1) : 794;
            window.html2canvas(docPage || docEl, {
              scale: 2.5,
              useCORS: true,
              letterRendering: true,
              scrollY: 0,
              windowWidth: 1122,
              windowHeight: contentH,
              logging: false,
              backgroundColor: '#ffffff'
            }).then(function (canvas) {
              restoreState(allEls);

              var imgData = canvas.toDataURL('image/jpeg', 0.97);
              var pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
              var pdfW = pdf.internal.pageSize.getWidth();   // 297mm
              var pdfH = pdf.internal.pageSize.getHeight();  // 210mm
              // Maintain aspect ratio — fit within A4, centred, no distortion
              var aspect = canvas.width / canvas.height;
              var imgW = pdfW, imgH = pdfW / aspect;
              if (imgH > pdfH) { imgH = pdfH; imgW = pdfH * aspect; }
              var x = (pdfW - imgW) / 2, y = (pdfH - imgH) / 2;
              pdf.addImage(imgData, 'JPEG', x, y, imgW, imgH);
              var fname = 'Attendance_' + office.replace(/\s/g,'_') + '.pdf';
              pdf.save(fname);

              if (ov) ov.classList.remove('active');
              window.soundFX.success();
              window._saveReportToHistory({ id: Date.now().toString(), type: 'att', title: 'उपस्थिति पत्रक', subtitle: attState.office, period: (attState.fromDate || '') + (attState.toDate ? ' → ' + attState.toDate : ''), generatedAt: new Date().toISOString(), snapshot: JSON.stringify(attState) });
              window._pdfDownloaded.att = true;
              window.showToast('✅ उपस्थिति PDF सफलतापूर्वक सहेजी गई');
            }).catch(function () {
              restoreState(allEls);
              if (ov) ov.classList.remove('active');
              window.soundFX.error();
              window.showToast('❌ PDF निर्यात विफल');
            });
          });
        });
      }, 1500);
    });
  }

  /* ---- Excel Export ---- */
  function exportAttExcel() {
    if (!window.XLSX) { window.showToast('⏳ कृपया प्रतीक्षा करें...'); return; }
    var dates = getDateRange();
    if (!dates.length) { window.showToast('⚠️ पहले अवधि चुनें'); return; }
    var wb = window.XLSX.utils.book_new();
    var header = ['क्र.', 'कार्मिक का नाम'];
    dates.forEach(function (d) { header.push(d.getDate() + '/' + (d.getMonth()+1)); });
    header.push('CL वर्तमान', 'CL पूर्व', 'CL कुल');
    var data = [header];
    attState.staff.forEach(function (s, si) {
      var row = [si+1, s.naam];
      var clCount = 0;
      dates.forEach(function (d) {
        var key = si + '_' + d.toISOString().split('T')[0];
        var val = attState.attendance[key] || 'उपस्थित';
        if (val === 'CL') clCount++;
        row.push(val);
      });
      var prevCL = parseInt(s.prevCL) || 0;
      row.push(clCount, prevCL, clCount + prevCL);
      data.push(row);
    });
    var ws = window.XLSX.utils.aoa_to_sheet(data);
    window.XLSX.utils.book_append_sheet(wb, ws, 'Attendance');
    window.XLSX.writeFile(wb, 'Attendance_' + (attState.office || 'sheet').replace(/\s/g,'_') + '.xlsx');
    window.showToast('✅ Excel डाउनलोड हो रहा है...');
  }

  /* ---- Init ---- */
  function initAtt(fromRestore) {
    if (!document.getElementById('att-tbody')) return;
    if (!fromRestore) loadAttDraft();
    syncAttForm();
    renderAttTable();

    var panel = document.getElementById('staff-att-panel');
    if (!panel) return;
    panel.addEventListener('input', onAttInput);
    panel.addEventListener('change', onAttChange);
    panel.addEventListener('click', onAttClick);
  }

  function onAttInput(e) {
    var tgt = e.target;
    if (tgt.id === 'att-office')   { attState.office = tgt.value; updateDocMeta(); }
    else if (tgt.id === 'att-kramank') { attState.kramank = tgt.value; updateDocMeta(); }
    else if (tgt.id === 'att-codeno')  { attState.codeno = tgt.value; updateDocMeta(); }
    else if (tgt.id === 'att-date')    { attState.date = tgt.value; updateDocMeta(); }
    else if (tgt.id === 'att-note')    { attState.note = tgt.value; updateDocMeta(); }
    else if (tgt.dataset.sf === 'naam') {
      var si = parseInt(tgt.dataset.si);
      attState.staff[si].naam = tgt.value;
      var ntr = document.querySelector('[data-si="' + si + '"]');
      if (ntr) { var sp = ntr.querySelector('.att4-name-print'); if (sp) sp.textContent = tgt.value || '—'; }
    }
    else if (tgt.dataset.sf === 'prevCL') {
      var si = parseInt(tgt.dataset.si);
      attState.staff[si].prevCL = parseInt(tgt.value) || 0;
      var ptr = document.querySelector('[data-si="' + si + '"]');
      if (ptr) {
        var n = ptr.cells.length;
        var psp = ptr.cells[n-3].querySelector('.att4-prevCL-pdf');
        if (psp) psp.textContent = parseInt(tgt.value) || 0;
        var dates = getDateRange();
        var clCount = dates.filter(function (d) {
          return attState.attendance[si + '_' + d.toISOString().split('T')[0]] === 'CL';
        }).length;
        ptr.cells[n-2].textContent = clCount + (parseInt(tgt.value) || 0);
      }
    }
    saveAttDraft();
  }

  function onAttChange(e) {
    var tgt = e.target;
    if (tgt.id === 'att-from') {
      attState.fromDate = tgt.value;
      // Max 31 days guard
      if (attState.toDate) {
        var from = parseDate(attState.fromDate), to = parseDate(attState.toDate);
        if (from && to && dayDiff(from, to) > 30) {
          var maxTo = new Date(from.getTime() + 30 * 86400000);
          attState.toDate = maxTo.toISOString().split('T')[0];
          setVal('att-to', attState.toDate);
        }
      }
      renderAttTable(); saveAttDraft(); return;
    }
    if (tgt.id === 'att-to') {
      attState.toDate = tgt.value;
      if (attState.fromDate) {
        var from = parseDate(attState.fromDate), to = parseDate(attState.toDate);
        if (from && to && dayDiff(from, to) > 30) {
          var maxTo = new Date(from.getTime() + 30 * 86400000);
          attState.toDate = maxTo.toISOString().split('T')[0];
          setVal('att-to', attState.toDate);
          window.showToast('⚠️ अधिकतम 31 दिन — To date सीमित की गई');
        }
      }
      renderAttTable(); saveAttDraft(); return;
    }
    if (tgt.dataset.key) {
      attState.attendance[tgt.dataset.key] = tgt.value;
      // Refresh CL counts in current row
      renderAttTable(); saveAttDraft(); return;
    }
  }

  function onAttClick(e) {
    if (e.target.closest('#att-add-row')) {
      attState.staff.push({ naam: '', pad: '', prevCL: 0 });
      renderAttTable(); saveAttDraft(); return;
    }
    var rmBtn = e.target.closest('[data-att-rm]');
    if (rmBtn) {
      var idx = parseInt(rmBtn.dataset.attRm);
      if (attState.staff.length > 1) {
        attState.staff.splice(idx, 1);
        // Re-index attendance: decrement keys above deleted index (don't delete them!)
        var newAtt = {};
        Object.keys(attState.attendance).forEach(function (key) {
          var parts = key.split('_');
          var ki = parseInt(parts[0]);
          var dateStr = parts.slice(1).join('_');
          if (ki === idx) return; // skip deleted staff
          if (ki > idx) {
            newAtt[(ki - 1) + '_' + dateStr] = attState.attendance[key]; // shift down
          } else {
            newAtt[key] = attState.attendance[key]; // keep unchanged
          }
        });
        attState.attendance = newAtt;
        renderAttTable(); saveAttDraft();
      }
      return;
    }
    if (e.target.closest('#att-btn-preview')) { togglePreview(); return; }
    if (e.target.closest('#att-btn-print'))   { window.print(); return; }
    if (e.target.closest('#att-btn-pdf'))     { exportAttPDF(); return; }
    if (e.target.closest('#att-btn-excel'))   { exportAttExcel(); return; }
  }

  window._initAtt = initAtt;

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-target="staff-att-panel"]')) {
      window.showPanel('staff-att-panel'); setTimeout(function () { initAtt(); }, 200);
    }
  });

  var attObs = null;
  setTimeout(function () {
    var p = document.getElementById('staff-att-panel');
    if (p && !attObs) {
      attObs = new MutationObserver(function () { if (p.style.display !== 'none') { initAtt(); } });
      attObs.observe(p, { attributes: true, attributeFilter: ['style'] });
    }
  }, 600);

})();

/* ============================================================
   SECTION 4: YOGA INSTRUCTOR MODULE
   ============================================================ */
(function () {
  'use strict';

  var MALE_CAP = 8000, FEMALE_CAP = 5000, RATE = 250, MAX_IEC_MALE = 2;
  var MONTHS = ['जनवरी','फरवरी','मार्च','अप्रैल','मई','जून','जुलाई','अगस्त','सितंबर','अक्टूबर','नवंबर','दिसंबर'];
  var MONTH_DAYS = [31,28,31,30,31,30,31,31,30,31,30,31];

  function isLeap(y) { return (y%4===0&&y%100!==0)||(y%400===0); }
  function daysInMonth(mi, y) { return (mi===1 && isLeap(y)) ? 29 : MONTH_DAYS[mi]; }
  function encodeMonth(mi, y) { return mi * 10000 + y; }
  function decodeMonth(v) { var vi = parseInt(v)||0; return { monthIdx: Math.floor(vi/10000), year: vi%10000 }; }

  var yogState = {
    centerName: '', kramank: '', date: '', monthEnc: encodeMonth(new Date().getMonth(), new Date().getFullYear()),
    rows: [{ naam: '', gender: 'पुरुष', janHours: 0, iecHours: 0 }]
  };

  /* ---- Calculations ---- */
  function calcYogRow(r, monthIdx, year) {
    var days = daysInMonth(monthIdx, year);
    var jan = Math.min(Math.max(parseFloat(r.janHours)||0, 0), days);
    var iec = (r.gender === 'महिला') ? 0 : Math.min(Math.max(parseFloat(r.iecHours)||0, 0), MAX_IEC_MALE);
    var total = jan + iec;
    var raw = total * RATE;
    var cap = (r.gender === 'महिला') ? FEMALE_CAP : MALE_CAP;
    var payment = Math.min(raw, cap);
    return { days: days, jan: jan, iec: iec, total: total, rate: RATE, payment: payment };
  }

  /* ---- Render form table ---- */
  function renderYogTable() {
    var tbody = document.getElementById('yog-table-body');
    if (!tbody) return;
    var dec = decodeMonth(yogState.monthEnc);
    tbody.innerHTML = yogState.rows.map(function (r, i) {
      var calc = calcYogRow(r, dec.monthIdx, dec.year);
      var isFemale = r.gender === 'महिला';
      return '<tr>' +
        '<td class="sno">' + (i+1) + '</td>' +
        '<td><input class="field-input" type="text" value="' + esc(r.naam) + '" data-yi="' + i + '" data-yf="naam" placeholder="नाम"></td>' +
        '<td><select class="field-input" data-yi="' + i + '" data-yf="gender">' +
          ['पुरुष','महिला'].map(function (g) { return '<option value="' + g + '"' + (r.gender===g?' selected':'') + '>' + g + '</option>'; }).join('') +
        '</select></td>' +
        '<td style="text-align:center;font-weight:600">' + calc.days + '</td>' +
        '<td><input class="field-input text-center" type="number" min="0" max="' + calc.days + '" value="' + (r.janHours||0) + '" data-yi="' + i + '" data-yf="janHours"></td>' +
        '<td>' + (isFemale
          ? '<input class="field-input text-center" type="text" value="N/A" disabled style="background:#f5f5f5;color:#999;cursor:not-allowed">'
          : '<input class="field-input text-center" type="number" min="0" max="' + MAX_IEC_MALE + '" value="' + (r.iecHours||0) + '" data-yi="' + i + '" data-yf="iecHours">') +
        '</td>' +
        '<td style="text-align:center;font-weight:700;color:var(--accent-primary)">' + calc.total + '</td>' +
        '<td style="text-align:center">₹' + calc.rate + '</td>' +
        '<td style="text-align:center;font-weight:700;color:var(--accent-primary)">₹' + calc.payment + '</td>' +
        '<td class="no-print"><button class="rm-btn" data-yrm="' + i + '"' + (yogState.rows.length<=1?' disabled':'') + '>✕</button></td>' +
        '</tr>';
    }).join('');
    renderYogDoc();
  }
  window._renderYogTable = renderYogTable;

  /* ---- Render document preview ---- */
  function renderYogDoc() {
    setText('yog-doc-center', yogState.centerName || '—');
    setText('yog-doc-kramank', yogState.kramank || '—');
    var dec = decodeMonth(yogState.monthEnc);
    setText('yog-doc-month', MONTHS[dec.monthIdx] + ' ' + dec.year);
    if (yogState.date) {
      var d = new Date(yogState.date + 'T00:00:00');
      setText('yog-doc-date', ('0'+d.getDate()).slice(-2) + '/' + ('0'+(d.getMonth()+1)).slice(-2) + '/' + d.getFullYear());
    } else { setText('yog-doc-date', '—'); }
    setText('yog-doc-seal', yogState.centerName ? yogState.centerName : '—');

    var tbody = document.getElementById('yog-doc-table-body');
    if (!tbody) return;
    var totalPay = 0;
    tbody.innerHTML = yogState.rows.map(function (r, i) {
      var calc = calcYogRow(r, dec.monthIdx, dec.year);
      totalPay += calc.payment;
      return '<tr>' +
        '<td>' + (i+1) + '</td>' +
        '<td style="text-align:left">' + (r.naam || '—') + '</td>' +
        '<td>' + (r.gender || '—') + '</td>' +
        '<td>' + calc.days + '</td>' +
        '<td>' + calc.jan + '</td>' +
        '<td>' + (r.gender==='महिला' ? 'N/A' : calc.iec) + '</td>' +
        '<td>' + calc.total + '</td>' +
        '<td>₹' + calc.rate + '</td>' +
        '<td style="font-weight:700">₹' + calc.payment + '</td>' +
        '</tr>';
    }).join('');
    tbody.innerHTML += '<tr style="background:#f0fafa"><td colspan="8" style="text-align:right;font-weight:700;font-size:8.5pt">कुल भुगतान:</td><td style="font-weight:700;color:#0a6e6e">₹' + totalPay + '</td></tr>';
  }
  window._renderYogDoc = renderYogDoc;

  /* ---- Draft ---- */
  var saveYogDraft = window._debounce(function () {
    localStorage.setItem('yog_draft', JSON.stringify(yogState));
  }, 1500);

  function loadYogDraft() {
    try {
      var d = JSON.parse(localStorage.getItem('yog_draft') || 'null');
      if (!d) return false;
      if (d.centerName !== undefined) yogState.centerName = d.centerName;
      if (d.kramank !== undefined) yogState.kramank = d.kramank;
      if (d.date !== undefined) yogState.date = d.date;
      if (d.monthEnc !== undefined) yogState.monthEnc = d.monthEnc;
      if (Array.isArray(d.rows)) yogState.rows = d.rows;
      window.showToast('📂 योग ड्राफ्ट पुनः लोड किया गया');
      return true;
    } catch (e) { return false; }
  }

  function syncYogForm() {
    setVal('yog-center-name', yogState.centerName);
    setVal('yog-kramank', yogState.kramank);
    setVal('yog-date', yogState.date);
    setVal('yog-month', String(yogState.monthEnc));
  }

  /* ---- PDF Export ---- */
  function exportYogPDF() {
    var errors = [];
    if (!yogState.centerName.trim()) errors.push('केंद्र का नाम आवश्यक है');
    if (!yogState.date) errors.push('दिनांक आवश्यक है');
    yogState.rows.forEach(function (r, i) {
      if (!r.naam.trim()) errors.push('प्रशिक्षक ' + (i+1) + ': नाम आवश्यक है');
    });
    var eb = document.getElementById('yog-err-box');
    if (eb) {
      if (errors.length) { eb.style.display='block'; eb.innerHTML = errors.map(function(e){return '<div>⚠️ '+e+'</div>';}).join(''); window.soundFX.error(); return; }
      eb.style.display='none'; eb.innerHTML='';
    }
    if (!window.html2canvas || !window.jspdf) { window.showToast('⏳ PDF लाइब्रेरी लोड हो रही है...'); return; }
    var ov = document.getElementById('overlay'); if(ov) ov.classList.add('active');
    var pw = document.getElementById('yog-preview-wrap');
    var wasHidden = pw && pw.style.display !== 'block';
    renderYogDoc();
    if (pw) pw.style.display = 'block';
    var el = document.getElementById('yog-doc-page');
    document.fonts.ready.then(function () {
      setTimeout(function () {
        var dec = decodeMonth(yogState.monthEnc);
        var allEls = el ? el.querySelectorAll('*') : [];
        allEls.forEach(function (e) { e.style.fontFamily = "'Noto Serif Devanagari', 'Noto Sans Devanagari', serif"; });
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            var jsPDF = window.jspdf.jsPDF;
            window.html2canvas(el, {
              scale: 2, useCORS: true, letterRendering: true, scrollY: 0,
              windowWidth: 794, logging: false, backgroundColor: '#ffffff'
            }).then(function (canvas) {
              allEls.forEach(function (e) { e.style.fontFamily = ''; });
              if (wasHidden && pw) pw.style.display='none';
              var imgData = canvas.toDataURL('image/jpeg', 0.97);
              var pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
              var pdfW = pdf.internal.pageSize.getWidth();
              var pdfH = pdf.internal.pageSize.getHeight();
              var aspect = canvas.width / canvas.height;
              var imgW = pdfW - 10, imgH = (pdfW - 10) / aspect;
              if (imgH > pdfH - 10) { imgH = pdfH - 10; imgW = imgH * aspect; }
              pdf.addImage(imgData, 'JPEG', (pdfW - imgW) / 2, 5, imgW, imgH);
              pdf.save('Yoga_' + yogState.centerName.replace(/\s/g,'_') + '_' + MONTHS[dec.monthIdx] + '_' + dec.year + '.pdf');
              if (ov) ov.classList.remove('active');
              window.soundFX.success();
              var btn = document.getElementById('yog-btn-pdf');
              if (btn) { btn.classList.add('success-pulse'); setTimeout(function(){btn.classList.remove('success-pulse');},600); }
              window._saveReportToHistory({ id:Date.now().toString(), type:'yog', title:'योग प्रशिक्षक रिपोर्ट', subtitle:yogState.centerName, period:MONTHS[dec.monthIdx]+' '+dec.year, generatedAt:new Date().toISOString(), snapshot:JSON.stringify(yogState) });
              window._pdfDownloaded.yog = true;
              window.showToast('✅ PDF सफलतापूर्वक सहेजी गई');
            }).catch(function () {
              allEls.forEach(function (e) { e.style.fontFamily = ''; });
              if (wasHidden && pw) pw.style.display='none';
              if (ov) ov.classList.remove('active');
              window.soundFX.error(); window.showToast('❌ PDF निर्यात विफल');
            });
          });
        });
      }, 500);
    });
  }

  /* ---- Excel Export ---- */
  function exportYogExcel() {
    if (!window.XLSX) { window.showToast('⏳ कृपया प्रतीक्षा करें...'); return; }
    var dec = decodeMonth(yogState.monthEnc);
    var wb = window.XLSX.utils.book_new();
    var data = [
      ['योग प्रशिक्षक मानदेय रिपोर्ट'],
      ['केंद्र:', yogState.centerName, 'माह:', MONTHS[dec.monthIdx]+' '+dec.year],
      [],
      ['क्र.','नाम','लिंग','दिवस','जन घंटे','IEC घंटे','कुल','दर','भुगतान (₹)']
    ];
    yogState.rows.forEach(function (r, i) {
      var calc = calcYogRow(r, dec.monthIdx, dec.year);
      data.push([i+1, r.naam, r.gender, calc.days, calc.jan, r.gender==='महिला'?'N/A':calc.iec, calc.total, '₹'+calc.rate, calc.payment]);
    });
    var tot = yogState.rows.reduce(function(s,r){return s+calcYogRow(r,dec.monthIdx,dec.year).payment;},0);
    data.push(['','','','','','','','कुल:', tot]);
    var ws = window.XLSX.utils.aoa_to_sheet(data);
    ws['!cols'] = [{wch:5},{wch:25},{wch:10},{wch:8},{wch:12},{wch:12},{wch:10},{wch:8},{wch:14}];
    window.XLSX.utils.book_append_sheet(wb, ws, 'Yoga');
    window.XLSX.writeFile(wb, 'Yoga_'+yogState.centerName.replace(/\s/g,'_')+'_'+MONTHS[dec.monthIdx]+'.xlsx');
    window.showToast('✅ Excel डाउनलोड हो रहा है...');
  }

  /* ---- Init ---- */
  function initYog(fromRestore) {
    if (!document.getElementById('yog-table-body')) return;
    if (!fromRestore) loadYogDraft();
    // Build month select
    var ms = document.getElementById('yog-month');
    if (ms) {
      var cy = new Date().getFullYear(), opts = [];
      for (var y = cy-1; y <= cy+2; y++) {
        MONTHS.forEach(function(m, mi) { opts.push({ val: encodeMonth(mi,y), label: m+' '+y }); });
      }
      ms.innerHTML = opts.map(function(o){return '<option value="'+o.val+'"'+(o.val===yogState.monthEnc?' selected':'')+'>'+o.label+'</option>';}).join('');
    }
    syncYogForm();
    renderYogTable();

    var panel = document.getElementById('yog-panel');
    if (!panel) return;
    panel.removeEventListener('input', onYogInput);
    panel.removeEventListener('change', onYogInput);
    panel.removeEventListener('click', onYogClick);
    panel.addEventListener('input', onYogInput);
    panel.addEventListener('change', onYogInput);
    panel.addEventListener('click', onYogClick);
    var pdfBtn = document.getElementById('yog-btn-pdf'); if(pdfBtn) pdfBtn.onclick = exportYogPDF;
    var xlBtn = document.getElementById('yog-btn-excel'); if(xlBtn) xlBtn.onclick = exportYogExcel;
  }

  function updateYogRowCells(idx) {
    var tbody = document.getElementById('yog-table-body');
    if (!tbody || !tbody.rows[idx]) return;
    var tr = tbody.rows[idx];
    var dec = decodeMonth(yogState.monthEnc);
    var calc = calcYogRow(yogState.rows[idx], dec.monthIdx, dec.year);
    tr.cells[6].textContent = calc.total;
    tr.cells[7].textContent = '₹' + calc.rate;
    tr.cells[8].textContent = '₹' + calc.payment;
  }

  function onYogInput(e) {
    var tgt = e.target;
    if (tgt.id === 'yog-center-name') { yogState.centerName = tgt.value; renderYogDoc(); saveYogDraft(); return; }
    if (tgt.id === 'yog-kramank')     { yogState.kramank = tgt.value; renderYogDoc(); saveYogDraft(); return; }
    if (tgt.id === 'yog-date')        { yogState.date = tgt.value; renderYogDoc(); saveYogDraft(); return; }
    if (tgt.id === 'yog-month')       { yogState.monthEnc = parseInt(tgt.value)||yogState.monthEnc; renderYogTable(); saveYogDraft(); return; }
    var yi = tgt.dataset.yi, yf = tgt.dataset.yf;
    if (yi !== undefined && yf) {
      var idx = parseInt(yi);
      if (yf === 'naam')      { yogState.rows[idx].naam = tgt.value; renderYogDoc(); saveYogDraft(); return; }
      if (yf === 'gender')    { yogState.rows[idx].gender = tgt.value; renderYogTable(); saveYogDraft(); return; }
      if (yf === 'janHours')  { yogState.rows[idx].janHours = parseFloat(tgt.value)||0; updateYogRowCells(idx); renderYogDoc(); saveYogDraft(); return; }
      if (yf === 'iecHours')  { yogState.rows[idx].iecHours = parseFloat(tgt.value)||0; updateYogRowCells(idx); renderYogDoc(); saveYogDraft(); return; }
    }
  }

  function onYogClick(e) {
    var rmBtn = e.target.closest('[data-yrm]');
    if (rmBtn) {
      var idx = parseInt(rmBtn.dataset.yrm);
      if (yogState.rows.length > 1) { yogState.rows.splice(idx,1); renderYogTable(); saveYogDraft(); }
      return;
    }
    if (e.target.closest('#yog-add-row')) {
      yogState.rows.push({ naam:'', gender:'पुरुष', janHours:0, iecHours:0 });
      renderYogTable(); saveYogDraft(); return;
    }
    if (e.target.closest('#yog-btn-preview')) {
      var pw = document.getElementById('yog-preview-wrap');
      if (pw) { var v = pw.style.display==='block'; pw.style.display = v?'none':'block'; if(!v) pw.scrollIntoView({behavior:'smooth',block:'start'}); }
      return;
    }
    if (e.target.closest('#yog-btn-print')) { window.print(); return; }
  }

  window._initYog = initYog;
  window._yogState = yogState;

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-target="yog-panel"]')) {
      window.showPanel('yog-panel'); setTimeout(function(){ initYog(); }, 200);
    }
  });

  var yogObs = null;
  setTimeout(function () {
    var p = document.getElementById('yog-panel');
    if (p && !yogObs) {
      yogObs = new MutationObserver(function(){ if(p.style.display!=='none'){ initYog(); } });
      yogObs.observe(p, { attributes:true, attributeFilter:['style'] });
    }
  }, 700);

})();

/* ============================================================
   SECTION 5: SHARED HELPERS (DOM utils)
   ============================================================ */
function setText(id, val) { var el = document.getElementById(id); if (el) el.textContent = val; }
function setVal(id, val)  { var el = document.getElementById(id); if (el) el.value = val || ''; }
function esc(s)           { return (s||'').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
