/* =====================================================================
   BETHEL BIBLE CHURCH  |  main.js
   One script for every page. Each feature is its own small module and
   only runs when its markup exists, so it is safe to load site-wide.

   CONTENTS
     1.  Utilities
     2.  Scroll hub (one scroll listener for everything)
     3.  Opening film
     4.  Header, progress bar, mobile menu, scroll-spy
     5.  Hero (slideshow, pointer depth, golden dust)
     6.  Reveal on scroll (split titles, verse words, counters)
     7.  Parallax pictures
     8.  Image loader (shimmer, blur-up, broken-image fallback)
     9.  Interactions (magnetic buttons, ripple, spotlight, candle cursor)
     10. Share the Word
     11. Lightbox
     12. Page curtain
     13. Logo swap
     14. Boot
   ===================================================================== */
(function () {
  'use strict';

  if (window.__bbcMain) return;            /* safe if the file is included twice */
  window.__bbcMain = true;

  var doc = document;
  var root = doc.documentElement;
  var body = doc.body;
  root.classList.add('js');


  /* ===================================================================
     1. UTILITIES
     =================================================================== */
  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function rand(min, max) { return min + Math.random() * (max - min); }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  function make(tag, className, parent) {
    var node = doc.createElement(tag);
    if (className) node.className = className;
    if (parent) parent.appendChild(node);
    return node;
  }

  function matches(query) {
    return !!(window.matchMedia && window.matchMedia(query).matches);
  }

  var reduceMotion = matches('(prefers-reduced-motion: reduce)');
  var finePointer = matches('(hover: hover) and (pointer: fine)');
  var smallScreen = matches('(max-width: 720px)');
  var saveData = !!(navigator.connection && navigator.connection.saveData);
  var calm = reduceMotion || saveData;     /* skip purely decorative motion */

  var session = {
    get: function (key) { try { return sessionStorage.getItem(key); } catch (e) { return null; } },
    set: function (key, value) { try { sessionStorage.setItem(key, value); } catch (e) { /* private mode */ } }
  };

  /* Several features can freeze page scrolling; a counter keeps them from clashing */
  var scrollLock = (function () {
    var count = 0;
    return {
      on: function () { count++; body.classList.add('locked'); },
      off: function () { count = Math.max(0, count - 1); if (!count) body.classList.remove('locked'); }
    };
  })();


  /* ===================================================================
     2. SCROLL HUB: one throttled listener shared by every feature
     =================================================================== */
  var Scroll = (function () {
    var tasks = [];
    var queued = false;

    function run() {
      queued = false;
      var state = { y: window.pageYOffset, vh: window.innerHeight };
      for (var i = 0; i < tasks.length; i++) tasks[i](state);
    }
    function request() {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(run);
    }

    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    return { add: function (fn) { tasks.push(fn); }, request: request };
  })();


  /* ===================================================================
     3. OPENING FILM (plays once per browser session)
     =================================================================== */
  function initIntro() {
    var intro = $('#intro');

    function enterSite() {
      body.classList.remove('locked');
      window.setTimeout(function () { body.classList.remove('pre'); }, 450);
    }

    if (!intro) { body.classList.remove('locked', 'pre'); return; }

    if (calm || root.classList.contains('skip-intro') || session.get('bbc_intro')) {
      intro.style.display = 'none';
      body.classList.remove('locked', 'pre');
      return;
    }

    /* Church name, letter by letter */
    var nameBox = $('#introName');
    if (nameBox) {
      (nameBox.getAttribute('aria-label') || '').split('').forEach(function (ch, i) {
        var span = make('span', ch === ' ' ? 'sp' : 'ch', nameBox);
        span.setAttribute('aria-hidden', 'true');
        if (ch !== ' ') { span.textContent = ch; span.style.setProperty('--i', i); }
      });
    }

    /* Twinkling stars */
    var starBox = $('#stars');
    if (starBox) {
      for (var i = 0, total = smallScreen ? 36 : 70; i < total; i++) {
        var star = make('span', '', starBox);
        star.style.setProperty('--x', rand(0, 100) + '%');
        star.style.setProperty('--y', rand(0, 100) + '%');
        star.style.setProperty('--s', rand(1.5, 3.5) + 'px');
        star.style.setProperty('--t', rand(2.5, 6) + 's');
        star.style.setProperty('--d', rand(0, 4) + 's');
      }
    }

    scrollLock.on();
    var finished = false;
    var timer = 0;

    function finish() {
      if (finished) return;
      finished = true;
      window.clearTimeout(timer);
      session.set('bbc_intro', '1');
      intro.classList.add('done');
      scrollLock.off();
      enterSite();
    }

    var skip = $('#skip');
    if (skip) skip.addEventListener('click', finish);
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') finish(); });
    timer = window.setTimeout(finish, 5300);
  }


  /* ===================================================================
     4. HEADER, PROGRESS BAR, MOBILE MENU, SCROLL-SPY
     =================================================================== */
  function initHeader() {
    var header = $('#hdr') || $('header');
    var bar = make('div', 'scroll-progress', body);
    bar.setAttribute('aria-hidden', 'true');

    var lastY = 0;
    Scroll.add(function (s) {
      var max = root.scrollHeight - s.vh;
      bar.style.setProperty('--p', max > 0 ? (s.y / max).toFixed(4) : '0');

      if (!header) return;
      header.classList.toggle('scrolled', s.y > 60);

      /* Slide away when reading downwards, return on the way up */
      if (Math.abs(s.y - lastY) > 4) {
        var menuOpen = body.classList.contains('menu-open');
        if (s.y > lastY && s.y > 520 && !menuOpen) header.classList.add('hide');
        else header.classList.remove('hide');
        lastY = s.y;
      }
    });
  }

  function initMenu() {
    var burger = $('#burger');
    var nav = $('#nav');
    if (!burger || !nav) return;

    function setOpen(open) {
      burger.classList.toggle('open', open);
      nav.classList.toggle('open', open);
      body.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    burger.addEventListener('click', function () { setOpen(!nav.classList.contains('open')); });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 900) setOpen(false); });
  }

  /* Highlights the menu link of the section you are reading */
  function initScrollSpy() {
    if (!('IntersectionObserver' in window)) return;
    var links = $$('#nav a[href*="#"], header nav a[href*="#"]');
    var seen = [];

    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = '#' + entry.target.id;
        links.forEach(function (a) {
          var hash = a.hash || '';
          a.classList.toggle('active', hash === id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });

    links.forEach(function (a) {
      if (!a.hash || a.pathname !== location.pathname) return;
      var section = doc.getElementById(a.hash.slice(1));
      if (section && seen.indexOf(section) === -1) { seen.push(section); spy.observe(section); }
    });
  }


  /* ===================================================================
     5. HERO
     =================================================================== */
  function initHero() {
    var hero = $('.hero');
    if (!hero) return;

    /* 5a. Slideshow with dots */
    var slides = $$('#heroSlides .slide');
    var dotBox = $('#heroDots');

    if (slides.length > 1 && dotBox) {
      var current = 0;
      var timer = 0;
      var dots = slides.map(function (_, i) {
        var dot = make('button', '', dotBox);
        dot.type = 'button';
        dot.setAttribute('aria-label', 'Slide ' + (i + 1));
        dot.addEventListener('click', function () { show(i); restart(); });
        return dot;
      });
      dotBox.removeAttribute('aria-hidden');

      var show = function (n) {
        slides[current].classList.remove('active');
        dots[current].classList.remove('on');
        current = (n + slides.length) % slides.length;
        slides[current].classList.add('active');
        dots[current].classList.add('on');
      };
      var stop = function () { window.clearInterval(timer); timer = 0; };
      var restart = function () {
        stop();
        if (!reduceMotion && !doc.hidden) timer = window.setInterval(function () { show(current + 1); }, 6500);
      };

      dots[0].classList.add('on');
      doc.addEventListener('visibilitychange', function () { if (doc.hidden) stop(); else restart(); });
      restart();
    }

    if (calm) return;

    /* 5b. Pointer depth: text, dust and photo drift at different speeds */
    if (finePointer) {
      hero.addEventListener('pointermove', function (e) {
        var r = hero.getBoundingClientRect();
        hero.style.setProperty('--hx', (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
        hero.style.setProperty('--hy', (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
      });
      hero.addEventListener('pointerleave', function () {
        hero.style.setProperty('--hx', '0');
        hero.style.setProperty('--hy', '0');
      });
    }

    /* 5c. Photo drifts slower than the page */
    Scroll.add(function (s) {
      if (s.y < s.vh * 1.2) hero.style.setProperty('--hero-y', (s.y * 0.25).toFixed(1) + 'px');
    });

    /* 5d. Golden dust */
    var dust = $('#dust');
    if (dust) {
      for (var i = 0, total = smallScreen ? 14 : 28; i < total; i++) {
        var mote = make('span', '', dust);
        mote.style.setProperty('--x', rand(0, 100) + '%');
        mote.style.setProperty('--s', rand(2, 5) + 'px');
        mote.style.setProperty('--t', rand(9, 20) + 's');
        mote.style.setProperty('--d', rand(0, 12) + 's');
        mote.style.setProperty('--dx', rand(-80, 80) + 'px');
      }
    }
  }


  /* ===================================================================
     6. REVEAL ON SCROLL
     =================================================================== */

  /* Section titles: each word rises out of a mask */
  function splitTitles() {
    $$('.title').forEach(function (title) {
      if (title.children.length) return;
      var words = title.textContent.trim().split(/\s+/);
      title.textContent = '';
      words.forEach(function (word, i) {
        var mask = make('span', 'w', title);
        var inner = make('span', '', mask);
        inner.textContent = word;
        inner.style.setProperty('--i', i);
        title.appendChild(doc.createTextNode(' '));
      });
    });
  }

  /* Word of the Day: the verse appears one word at a time */
  function splitVerse() {
    $$('.word-card blockquote').forEach(function (quote) {
      if (quote.children.length) return;
      var words = quote.textContent.trim().split(/\s+/);
      quote.textContent = '';
      words.forEach(function (word, i) {
        var span = make('span', 'wd', quote);
        span.textContent = word;
        span.style.setProperty('--i', i);
        quote.appendChild(doc.createTextNode(' '));
      });
    });
  }

  function countUp(node) {
    var target = parseFloat(node.getAttribute('data-count')) || 0;
    if (calm) { node.textContent = target.toLocaleString(); return; }
    var start = null;
    var duration = 1800;
    function tick(t) {
      if (start === null) start = t;
      var p = Math.min((t - start) / duration, 1);
      node.textContent = Math.round(target * (1 - Math.pow(1 - p, 4))).toLocaleString();
      if (p < 1) window.requestAnimationFrame(tick);
    }
    window.requestAnimationFrame(tick);
  }

  function initReveal() {
    splitTitles();
    splitVerse();

    var items = $$('.reveal');

    /* A ".wipe" picture is clipped to nothing until revealed, and browsers never
       report a fully clipped element as visible, so its parent is watched instead. */
    function watched(node) {
      return node.classList.contains('wipe') && node.parentNode ? node.parentNode : node;
    }
    function reveal(target) {
      items.forEach(function (node) {
        if (watched(node) !== target) return;
        node.classList.add('in');
        $$('[data-count]', node).forEach(countUp);
      });
    }

    if (!('IntersectionObserver' in window)) {
      items.forEach(function (node) { reveal(watched(node)); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        reveal(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    var seen = [];
    items.forEach(function (node) {
      var target = watched(node);
      if (seen.indexOf(target) === -1) { seen.push(target); observer.observe(target); }
    });
  }


  /* ===================================================================
     7. PARALLAX PICTURES
     =================================================================== */
  function initParallax() {
    if (calm) return;
    var pictures = $$('.img[data-speed]');
    if (!pictures.length) return;

    Scroll.add(function (s) {
      pictures.forEach(function (pic) {
        var r = pic.parentNode.getBoundingClientRect();
        if (r.bottom < 0 || r.top > s.vh) return;
        var offset = (r.top + r.height / 2 - s.vh / 2) * parseFloat(pic.getAttribute('data-speed'));
        pic.style.setProperty('--py', (-offset).toFixed(1) + 'px');
      });
    });
  }


  /* ===================================================================
     8. IMAGE LOADER
     Frames show a gold shimmer while a photo downloads, the photo then
     melts in from a soft blur, and a broken file shows a cross instead
     of an ugly empty box. Works for admin-uploaded leader photos too.
     =================================================================== */
  function trackImage(frame, img) {
    function loaded() { frame.classList.remove('is-loading'); frame.classList.add('is-loaded'); }
    function broken() { frame.classList.remove('is-loading'); frame.classList.add('is-broken'); }

    if (frame.__tracked) return;
    frame.__tracked = true;

    if (img.complete) {
      if (img.naturalWidth > 0) loaded(); else if (img.getAttribute('src')) broken();
      return;
    }
    frame.classList.add('is-loading');
    img.addEventListener('load', loaded);
    img.addEventListener('error', broken);
  }

  function trackImages(scope) {
    $$('.pic, .g-item', scope).forEach(function (frame) {
      var img = $('img', frame);
      if (img) trackImage(frame, img);
    });
  }

  function initImageLoader() { trackImages(doc); }


  /* ===================================================================
     9. INTERACTIONS
     =================================================================== */
  function initInteractions() {
    /* Click ripple (every device) */
    $$('.btn').forEach(function (btn) {
      btn.addEventListener('pointerdown', function (e) {
        if (calm) return;
        var r = btn.getBoundingClientRect();
        var size = Math.max(r.width, r.height) * 2;
        var ripple = make('span', 'ripple', btn);
        ripple.style.width = ripple.style.height = size + 'px';
        ripple.style.left = (e.clientX - r.left - size / 2) + 'px';
        ripple.style.top = (e.clientY - r.top - size / 2) + 'px';
        ripple.addEventListener('animationend', function () { ripple.remove(); });
      });
    });

    if (calm || !finePointer) return;

    /* Magnetic buttons lean toward the pointer */
    $$('.btn-primary, .btn-outline').forEach(function (btn) {
      btn.addEventListener('pointermove', function (e) {
        var r = btn.getBoundingClientRect();
        btn.style.setProperty('--mx', clamp((e.clientX - r.left - r.width / 2) * 0.22, -12, 12).toFixed(1) + 'px');
        btn.style.setProperty('--my', clamp((e.clientY - r.top - r.height / 2) * 0.3, -9, 9).toFixed(1) + 'px');
      });
      btn.addEventListener('pointerleave', function () {
        btn.style.setProperty('--mx', '0px');
        btn.style.setProperty('--my', '0px');
      });
    });

    /* Cards catch a soft golden spotlight */
    $$('.a-card, .cta-card, .q-item').forEach(function (card) {
      card.classList.add('spot');
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--gx', (e.clientX - r.left).toFixed(0) + 'px');
        card.style.setProperty('--gy', (e.clientY - r.top).toFixed(0) + 'px');
      });
    });

    /* A candle-light glow follows the cursor */
    var glow = make('div', 'cursor-glow', body);
    glow.setAttribute('aria-hidden', 'true');
    var x = window.innerWidth / 2, y = window.innerHeight / 2, tx = x, ty = y, frame = 0;

    function follow() {
      x += (tx - x) * 0.14;
      y += (ty - y) * 0.14;
      glow.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      frame = (Math.abs(tx - x) > 0.5 || Math.abs(ty - y) > 0.5) ? window.requestAnimationFrame(follow) : 0;
    }
    doc.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      glow.classList.add('on');
      if (!frame) frame = window.requestAnimationFrame(follow);
    });
    root.addEventListener('mouseleave', function () { glow.classList.remove('on'); });
    doc.addEventListener('mouseover', function (e) {
      glow.classList.toggle('hot', !!(e.target.closest && e.target.closest('a, button, [role="button"]')));
    });
  }


  /* ===================================================================
     10. SHARE THE WORD
     =================================================================== */
  function initShare() {
    var button = $('#shareWord');
    if (!button) return;

    button.addEventListener('click', function () {
      var text = button.getAttribute('data-text') || '';
      var label = $('span', button);

      function flash(message) {
        if (!label) return;
        var original = label.textContent;
        label.textContent = message;
        window.setTimeout(function () { label.textContent = original; }, 2200);
      }

      if (navigator.share) {
        navigator.share({ title: 'Word of the Day - Bethel Bible Church', text: text, url: location.href })
          .catch(function () { /* the person closed the share sheet */ });
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text + ' ' + location.href).then(function () { flash('Copied. Asante!'); });
      }
    });
  }


  /* ===================================================================
     11. LIGHTBOX
     =================================================================== */
  function initLightbox() {
    var box = $('#lightbox');
    var figures = $$('.g-item');
    if (!box || !figures.length) return;

    var bigImage = $('.lb-img', box);
    var caption = $('.lb-cap', box);
    var counter = $('.lb-count', box);
    var closeBtn = $('.lb-close', box);
    var prevBtn = $('.lb-prev', box);
    var nextBtn = $('.lb-next', box);

    var index = 0;
    var ticket = 0;               /* ignores slow loads that are no longer wanted */
    var lastFocus = null;

    function sourceOf(i) {
      var img = $('img', figures[(i + figures.length) % figures.length]);
      return img ? (img.currentSrc || img.src) : '';
    }

    function show(n) {
      index = (n + figures.length) % figures.length;
      var figure = figures[index];
      var img = $('img', figure);
      var note = $('figcaption', figure);
      var mine = ++ticket;
      var loader = new Image();

      box.classList.add('loading');
      bigImage.classList.remove('in');
      caption.textContent = note && note.textContent.trim() !== 'View' ? note.textContent.trim() : '';
      counter.textContent = (index + 1) + ' / ' + figures.length;

      function ready() {
        if (mine !== ticket) return;
        bigImage.src = loader.src;
        bigImage.alt = img ? img.alt : '';
        box.classList.remove('loading');
        window.requestAnimationFrame(function () { bigImage.classList.add('in'); });
        /* warm up the neighbours so arrows feel instant */
        new Image().src = sourceOf(index + 1);
        new Image().src = sourceOf(index - 1);
      }
      loader.onload = ready;
      loader.onerror = ready;
      loader.src = sourceOf(index);
    }

    function open(n) {
      lastFocus = doc.activeElement;
      box.hidden = false;
      scrollLock.on();
      window.requestAnimationFrame(function () { box.classList.add('open'); });
      show(n);
      closeBtn.focus();
    }

    function close() {
      ticket++;
      box.classList.remove('open', 'loading');
      scrollLock.off();
      window.setTimeout(function () {
        if (box.classList.contains('open')) return;
        box.hidden = true;
        bigImage.classList.remove('in');
        bigImage.removeAttribute('src');
      }, 350);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    figures.forEach(function (figure, i) {
      figure.addEventListener('click', function () { open(i); });
      figure.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); }
      });
    });

    closeBtn.addEventListener('click', close);
    prevBtn.addEventListener('click', function () { show(index - 1); });
    nextBtn.addEventListener('click', function () { show(index + 1); });
    box.addEventListener('click', function (e) {
      if (e.target === box || e.target.classList.contains('lb-fig')) close();
    });

    doc.addEventListener('keydown', function (e) {
      if (box.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(index - 1);
      else if (e.key === 'ArrowRight') show(index + 1);
      else if (e.key === 'Tab') {                       /* keep focus inside the viewer */
        var order = [closeBtn, prevBtn, nextBtn];
        var at = order.indexOf(doc.activeElement);
        e.preventDefault();
        order[(at + (e.shiftKey ? -1 : 1) + order.length) % order.length].focus();
      }
    });

    /* Swipe on phones */
    var startX = null;
    box.addEventListener('touchstart', function (e) { startX = e.changedTouches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
      startX = null;
    }, { passive: true });
  }


  /* ===================================================================
     12. PAGE CURTAIN: a gold-edged night curtain between pages
     =================================================================== */
  function initPageCurtain() {
    if (calm) return;
    var curtain = make('div', 'curtain', body);
    curtain.setAttribute('aria-hidden', 'true');

    doc.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var link = e.target.closest && e.target.closest('a[href]');
      if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;

      var url;
      try { url = new URL(link.href, location.href); } catch (err) { return; }
      if (url.origin !== location.origin) return;
      if (/^\/(admin|media|static)\//.test(url.pathname)) return;
      if (url.pathname === location.pathname && url.search === location.search) return;   /* same page or #anchor */

      e.preventDefault();
      curtain.classList.add('on');
      window.setTimeout(function () { location.href = url.href; }, 550);
    });

    /* Coming back with the browser's Back button */
    window.addEventListener('pageshow', function (e) { if (e.persisted) curtain.classList.remove('on'); });
  }


  /* ===================================================================
     13. LOGO SWAP: if a logo image exists, it replaces the cross
     =================================================================== */
  function initLogo() {
    $$('.logo-mark').forEach(function (mark) {
      var img = $('.logo-img', mark);
      if (!img) return;
      function ok() { mark.classList.add('has-logo'); }
      if (img.complete && img.naturalWidth > 0) ok(); else img.addEventListener('load', ok);
    });
  }


  /* ===================================================================
     14. BOOT: a failing feature never stops the others
     =================================================================== */
  var modules = [
    ['intro', initIntro],
    ['header', initHeader],
    ['menu', initMenu],
    ['scroll-spy', initScrollSpy],
    ['hero', initHero],
    ['reveal', initReveal],
    ['parallax', initParallax],
    ['images', initImageLoader],
    ['interactions', initInteractions],
    ['share', initShare],
    ['lightbox', initLightbox],
    ['curtain', initPageCurtain],
    ['logo', initLogo]
  ];

  function boot() {
    modules.forEach(function (m) {
      try { m[1](); } catch (err) { if (window.console) console.warn('[Bethel] ' + m[0] + ' failed:', err); }
    });
    Scroll.request();
  }

  window.BBC = { trackImages: trackImages };   /* call BBC.trackImages(container) after adding photos with JS */

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else boot();
})();