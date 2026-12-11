/* Sweets for the Sweeties concept: vanilla JS, no libraries. Every feature degrades to plain content. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Loader: the awning rolls down stripe by stripe (40ms apart), the logo lands and holds ~700ms, then it lifts away. Once per session. */
  var intro = document.querySelector('[data-intro]');
  if (intro) {
    var seen = false;
    try { seen = sessionStorage.getItem('sfts-intro') === '1'; } catch (e) {}
    if (seen) { intro.remove(); }
    else {
      try { sessionStorage.setItem('sfts-intro', '1'); } catch (e) {}
      var bars = intro.querySelector('.bars');
      var note = intro.querySelector('.skipnote');
      if (note && !window.matchMedia('(pointer: coarse)').matches) note.textContent = 'Click or press Esc to skip';
      var w = window.innerWidth < 700 ? 30 : 64;
      var n = Math.max(9, Math.ceil(window.innerWidth / w));
      var step = Math.min(40, 900 / n);
      for (var i = 0; i < n; i++) {
        var b = document.createElement('i');
        b.style.transitionDelay = Math.round(i * step) + 'ms';
        bars.appendChild(b);
      }
      var timers = [], done = false;
      var at = function (ms, fn) { timers.push(setTimeout(fn, ms)); };
      var finish = function () {
        if (done) return; done = true;
        timers.forEach(clearTimeout);
        intro.classList.add('is-down', 'is-mark', 'is-gone');
        setTimeout(function () { intro.remove(); }, reduce ? 320 : 900);
      };
      if (reduce) {
        intro.classList.add('is-down', 'is-mark');
        at(200, finish);
      } else {
        var unroll = Math.round(n * step) + 750;                 /* last stripe lands */
        at(40, function () { intro.classList.add('is-down'); });
        at(Math.min(unroll - 300, 1000), function () { intro.classList.add('is-mark'); }); /* logo rises: 0.75s */
        at(Math.min(unroll - 300, 1000) + 750 + 700, finish);   /* 700ms hold, then the awning lifts: 0.85s */
      }
      intro.addEventListener('click', finish);
      document.addEventListener('keydown', function onKey() { finish(); document.removeEventListener('keydown', onKey); });
    }
  }

  /* Header hairline once scrolled */
  var header = document.querySelector('[data-header]');
  var onScroll = function () { if (header) header.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* Phone menu */
  var mnav = document.getElementById('mnav');
  var opener = document.querySelector('[data-menu-open]');
  var closeNav = function () {};
  if (mnav && opener) {
    var closer = mnav.querySelector('[data-menu-close]');
    var openNav = function () {
      mnav.classList.add('is-open'); mnav.setAttribute('aria-hidden', 'false'); opener.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden'; setTimeout(function () { closer.focus(); }, 60);
    };
    closeNav = function (keepFocus) {
      mnav.classList.remove('is-open'); mnav.setAttribute('aria-hidden', 'true'); opener.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = ''; if (!keepFocus) opener.focus();
    };
    opener.addEventListener('click', openNav); closer.addEventListener('click', function () { closeNav(); });
    mnav.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeNav();
      if (e.key === 'Tab') {
        var f = mnav.querySelectorAll('a, button'); var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* Order sheet (native dialog) */
  var sheet = document.getElementById('order');
  if (sheet && typeof sheet.showModal === 'function') {
    var lastOpener = null;
    document.querySelectorAll('[data-order]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (mnav && mnav.classList.contains('is-open')) closeNav(true);
        lastOpener = b; sheet.showModal();
      });
    });
    sheet.querySelector('[data-close]').addEventListener('click', function () { sheet.close(); });
    sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.close(); });
    sheet.addEventListener('close', function () { if (lastOpener && mnav && mnav.contains(lastOpener) && opener) opener.focus(); else if (lastOpener && lastOpener.offsetParent) lastOpener.focus(); else if (opener) opener.focus(); });
  } else {
    /* No dialog support: Order goes to the menu page's delivery and pickup note */
    document.querySelectorAll('[data-order]').forEach(function (b) {
      b.addEventListener('click', function () { location.href = 'menu.html#order-note'; });
    });
  }

  /* Today's hours in New York time (Google listing). Index 0 = Sunday. Values in hours. */
  var HOURS = { 0: null, 1: null, 2: null, 3: [16.5, 21], 4: [16.5, 21], 5: [16.5, 22], 6: [13.5, 22] };
  var NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var fmt = function (h) {
    var hr = Math.floor(h), m = Math.round((h - hr) * 60), s = hr >= 12 ? 'PM' : 'AM', x = hr % 12 || 12;
    return x + ':' + (m < 10 ? '0' : '') + m + ' ' + s;
  };
  var ny;
  try { ny = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })); } catch (e) { ny = new Date(); }
  var day = ny.getDay(), now = ny.getHours() + ny.getMinutes() / 60;
  var monFirst = (day + 6) % 7; /* table rows are Monday-first */
  document.querySelectorAll('.hours tr[data-day="' + monFirst + '"]').forEach(function (tr) { tr.classList.add('is-today'); });
  var t = HOURS[day], text, open = false, long;
  if (t && now >= t[0] && now < t[1]) { open = true; text = 'Open now until ' + fmt(t[1]); long = 'Open now, until ' + fmt(t[1]) + ' today'; }
  else if (t && now < t[0]) { text = 'Opens today at ' + fmt(t[0]); long = 'Open today, ' + fmt(t[0]) + ' – ' + fmt(t[1]); }
  else {
    for (var k = 1; k <= 7; k++) {
      var d = (day + k) % 7;
      if (HOURS[d]) { text = 'Closed now · opens ' + (k === 1 ? 'tomorrow' : NAMES[d]) + ' at ' + fmt(HOURS[d][0]); long = text; break; }
    }
  }
  document.querySelectorAll('[data-status]').forEach(function (s) {
    s.textContent = s.hasAttribute('data-long') ? long : text;
    s.classList.toggle('is-open', open);
  });

  /* Menu chips follow the section in view */
  var chips = document.querySelector('[data-chips]');
  if (chips && 'IntersectionObserver' in window) {
    var links = chips.querySelectorAll('a');
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var setActive = function (id) {
      links.forEach(function (a) { a.classList.remove('is-active'); a.removeAttribute('aria-current'); });
      var a = map[id]; if (!a) return;
      a.classList.add('is-active'); a.setAttribute('aria-current', 'true');
      chips.scrollTo({ left: chips.scrollLeft + a.getBoundingClientRect().left - chips.getBoundingClientRect().left, behavior: reduce ? 'auto' : 'smooth' });
    };
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) setActive(en.target.id); });
    }, { rootMargin: '-35% 0px -60% 0px' });
    document.querySelectorAll('.menu-cat').forEach(function (s) { obs.observe(s); });
  }

  /* Demo form: never submits. Shows a receipt of what the team would receive. */
  var form = document.querySelector('[data-demo-form]');
  if (form) {
    var addr = form.querySelector('[data-addr]');
    var doneBox = document.querySelector('[data-done]');
    form.querySelectorAll('input[name="service"]').forEach(function (r) {
      r.addEventListener('change', function () { var e = form.querySelector('[data-err]'); if (e) e.hidden = true; });
    });
    form.querySelectorAll('input[name="how"]').forEach(function (r) {
      r.addEventListener('change', function () {
        var del = form.querySelector('input[name="how"]:checked').value === 'Delivery';
        addr.hidden = !del; addr.querySelector('input').required = del;
        if (!del) addr.querySelector('input').value = '';
      });
    });
    var esc = function (s) { var x = document.createElement('div'); x.textContent = s; return x.innerHTML; };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      root.classList.remove('kb-open');
      var err = form.querySelector('[data-err]');
      if (err) err.hidden = !!form.querySelector('input[name="service"]:checked');
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var v = function (n) { var el = form.elements[n]; return el ? (el.value || '').trim() : ''; };
      var svc = form.querySelector('input[name="service"]:checked');
      var when = v('date');
      try { when = new Date(when + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); } catch (er) {}
      var rows = [['Request', svc ? svc.value : ''], ['Needed by', when], ['How', (function () { var h = form.querySelector('input[name="how"]:checked').value; return h === 'Delivery' && v('address') ? h + ', ' + v('address') : h; })()],
        ['Guests', v('guests') || 'Not given'], ['From', v('first') + ' ' + v('last')], ['Email', v('email')], ['Phone', v('phone')], ['Notes', v('notes') || 'None']];
      doneBox.querySelector('[data-receipt]').innerHTML = rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('');
      form.hidden = true; doneBox.hidden = false; doneBox.focus();
      doneBox.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    });
    doneBox.querySelector('[data-again]').addEventListener('click', function () {
      form.reset(); addr.hidden = true; doneBox.hidden = true; form.hidden = false;
      form.querySelector('input[name="service"]').focus();
    });
  }

  /* Typing on a phone: size to the visual viewport, keep the field in view, show the compact Send bar, hide the action bar */
  var vv = window.visualViewport;
  var setVV = function () { if (vv) { root.style.setProperty('--vv-h', vv.height + 'px'); root.style.setProperty('--vv-top', vv.offsetTop + 'px'); } };
  if (vv) { vv.addEventListener('resize', setVV); vv.addEventListener('scroll', setVV); setVV(); }
  /* If the keyboard finishes opening late, bring the focused field back above the Send bar */
  if (vv) vv.addEventListener('resize', function () {
    var el = document.activeElement;
    if (root.classList.contains('kb-open') && el && el.matches && el.matches('input:not([type=radio]):not([type=checkbox]), textarea, select')) el.scrollIntoView({ block: 'nearest', behavior: 'auto' });
  });
  var typing = function (el) { return el && el.matches && el.matches('input:not([type=radio]):not([type=checkbox]), textarea, select'); };
  document.addEventListener('focusin', function (e) {
    var el = e.target;
    if (!typing(el)) return;
    root.classList.add('kb-open');
    setTimeout(function () { setVV(); el.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }); }, 300);
  });
  document.addEventListener('focusout', function () {
    setTimeout(function () { if (!typing(document.activeElement)) root.classList.remove('kb-open'); }, 150);
  });
  /* The compact Send button must not steal focus before it submits */
  document.querySelectorAll('.kb-send .btn').forEach(function (b) {
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); });
    b.addEventListener('click', function (e) { e.preventDefault(); if (form) form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true })); });
  });

  /* Phone bar: hidden while a filled Order button on the page is on screen, so it never repeats it (design-standard 4) */
  var pbar = document.querySelector('[data-pbar]');
  var ctas = document.querySelectorAll('[data-cta]');
  if (pbar && ctas.length && 'IntersectionObserver' in window) {
    var seen = new Set();
    var ctaObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) seen.add(en.target); else seen.delete(en.target); });
      pbar.classList.toggle('is-hidden', seen.size > 0);
    }, { threshold: 0.01 });
    ctas.forEach(function (c) { ctaObs.observe(c); });
  }

  /* Menu rows: hide the dotted leader when a long name wraps, so no stub is left behind */
  var lines = document.querySelectorAll('.line');
  var fitLines = function () {
    lines.forEach(function (l) {
      var n = l.querySelector('.name'); if (!n) return;
      var lh = parseFloat(getComputedStyle(n).lineHeight) || n.offsetHeight;
      l.classList.toggle('is-wrapped', n.offsetHeight > lh * 1.5);
    });
  };
  if (lines.length) { fitLines(); window.addEventListener('resize', fitLines); if (document.fonts) document.fonts.ready.then(fitLines); }
})();
