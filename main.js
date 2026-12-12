/* itsmezihad.cv | shared behaviour (page curtain, reveals, counters, cursor, menu) */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var curtain = document.querySelector('.curtain');

  if (window.__fallback) clearTimeout(window.__fallback);

  /* ---------- Counters start at zero, then count up when seen ---------- */
  var counters = document.querySelectorAll('[data-count]');
  if (!reduce) counters.forEach(function (el) { el.textContent = '0'; });

  function count(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    var to = parseInt(el.dataset.count, 10);
    if (reduce) { el.textContent = to; return; }
    var t0 = performance.now();
    var dur = 1500;
    (function step(t) {
      var p = Math.min((t - t0) / dur, 1);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---------- Reveal on scroll ---------- */
  function startReveals() {
    var els = document.querySelectorAll('.reveal, [data-io]');
    if (!('IntersectionObserver' in window) || reduce) {
      els.forEach(function (e) { e.classList.add('in'); });
      counters.forEach(count);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var t = en.target;
        t.classList.add('in');
        if (t.hasAttribute('data-count')) count(t);
        t.querySelectorAll('[data-count]').forEach(count);
        io.unobserve(t);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  /* ---------- Curtain: lift on arrival, drop on leaving ---------- */
  function ready() {
    if (root.classList.contains('is-ready')) return;
    root.classList.add('is-ready');
    startReveals();
  }
  var fonts = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
  Promise.race([fonts, new Promise(function (r) { setTimeout(r, 1500); })]).then(function () {
    setTimeout(ready, reduce ? 0 : 450);
  });

  function restart(el) {
    if (!el) return;
    el.style.animation = 'none';
    void el.getBoundingClientRect();
    el.style.animation = '';
  }

  function leave(href) {
    if (reduce || !curtain) { window.location.href = href; return; }
    document.body.classList.remove('menu-open');
    curtain.style.pointerEvents = 'auto';
    curtain.style.transition = 'none';
    curtain.style.transform = 'translateY(100%)';
    void curtain.offsetHeight;
    curtain.style.transition = '';
    curtain.style.transform = 'translateY(0)';
    restart(curtain.querySelector('svg'));
    setTimeout(function () { window.location.href = href; }, 750);
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a') : null;
    if (!a || !a.href) return;
    if (a.target || a.hasAttribute('download')) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    var url;
    try { url = new URL(a.href, window.location.href); } catch (err) { return; }
    if (url.origin !== window.location.origin) return;
    if (url.pathname === window.location.pathname) return;
    e.preventDefault();
    leave(url.href);
  });

  /* Coming back with the browser's back button */
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted || !curtain) return;
    curtain.style.transition = 'none';
    curtain.style.transform = 'translateY(-100%)';
    curtain.style.pointerEvents = '';
    root.classList.add('is-ready');
  });

  /* ---------- Mobile menu ---------- */
  var menuBtn = document.querySelector('.menu-btn');
  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    if (!menuBtn) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    var label = menuBtn.querySelector('span');
    if (label) label.textContent = open ? 'Close' : 'Menu';
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { setMenu(!document.body.classList.contains('menu-open')); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Current page in the nav ---------- */
  document.querySelectorAll('.nav a').forEach(function (a) {
    if (new URL(a.href).pathname === window.location.pathname) a.setAttribute('aria-current', 'page');
  });

  /* ---------- Copy email (contact page) ---------- */
  var copyBtn = document.querySelector('[data-copy]');
  if (copyBtn) {
    var original = copyBtn.textContent;
    copyBtn.addEventListener('click', function () {
      var text = copyBtn.getAttribute('data-copy');
      var done = function () {
        copyBtn.textContent = 'Copied \u2713';
        setTimeout(function () { copyBtn.textContent = original; }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, done);
      } else {
        var ta = document.createElement('textarea');
        ta.value = text; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch (err) { /* ignore */ }
        document.body.removeChild(ta); done();
      }
    });
  }

  /* ---------- Magnetic buttons ---------- */
  if (!reduce && window.matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.magnet').forEach(function (b) {
      b.addEventListener('mousemove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.18) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.28) + 'px)';
      });
      b.addEventListener('mouseleave', function () { b.style.transform = ''; });
    });

    /* ---------- Cursor ring ---------- */
    var c = document.createElement('div');
    c.className = 'cursor';
    c.setAttribute('aria-hidden', 'true');
    c.appendChild(document.createElement('i'));
    document.body.appendChild(c);
    var x = -100, y = -100, cx = x, cy = y;
    window.addEventListener('mousemove', function (e) { x = e.clientX; y = e.clientY; c.classList.add('on'); });
    document.addEventListener('mouseover', function (e) {
      c.classList.toggle('big', !!(e.target.closest && e.target.closest('a, button, .row, .card')));
    });
    (function loop() {
      cx += (x - cx) * 0.18;
      cy += (y - cy) * 0.18;
      c.style.transform = 'translate(' + cx + 'px,' + cy + 'px)';
      requestAnimationFrame(loop);
    })();

    /* ---------- Doodle parallax (home) ---------- */
    var doodles = document.querySelectorAll('.doodle[data-depth]');
    if (doodles.length) {
      window.addEventListener('mousemove', function (e) {
        var nx = e.clientX / window.innerWidth - 0.5;
        var ny = e.clientY / window.innerHeight - 0.5;
        doodles.forEach(function (d) {
          var k = parseFloat(d.getAttribute('data-depth'));
          d.style.transform = 'translate(' + (nx * k) + 'px,' + (ny * k) + 'px)';
        });
      });
    }
  }
})();
