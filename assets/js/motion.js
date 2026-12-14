/* ==========================================================================
   Motion & Lightweight 3D Interactions — Chinmaya Patro UPSC Study Desk
   - Scroll-reveal via IntersectionObserver (transform & opacity only)
   - Pointer-tilt parallax on desktop (>= 768px, fine pointer only)
   - Animated numeric counters (also callable dynamically via StudyMotion)
   - Inline SVG outline draw-in (India map & progress visuals)
   - Respects prefers-reduced-motion and degrades cleanly if JS fails
   ========================================================================== */

(function () {
  'use strict';

  var reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  function prefersReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  function isDesktopPointer() {
    if (window.innerWidth < 768) return false;
    if (!window.matchMedia) return true;
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  }

  /* 1. Scroll Reveal */
  function initReveal() {
    var nodes = document.querySelectorAll('.reveal');
    if (!nodes.length) return;

    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      nodes.forEach(function (el) {
        el.classList.add('is-visible');
      });
      return;
    }

    document.documentElement.classList.add('js-motion');

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -32px 0px' }
    );

    nodes.forEach(function (el) {
      observer.observe(el);
    });
  }

  /* 2. Pointer-Tilt Parallax Cards (Desktop Only) */
  function initTiltCards() {
    if (prefersReducedMotion() || !isDesktopPointer()) return;

    var cards = document.querySelectorAll('[data-tilt]');
    if (!cards.length) return;

    cards.forEach(function (card) {
      var maxTilt = parseFloat(card.getAttribute('data-tilt-max')) || 6;
      var rafId = null;

      function onMove(event) {
        if (!isDesktopPointer() || prefersReducedMotion()) return;
        var rect = card.getBoundingClientRect();
        var relX = (event.clientX - rect.left) / rect.width - 0.5;
        var relY = (event.clientY - rect.top) / rect.height - 0.5;
        var rotY = (relX * maxTilt * 2).toFixed(2);
        var rotX = (-relY * maxTilt * 2).toFixed(2);

        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(function () {
          card.style.transform =
            'perspective(900px) rotateX(' + rotX + 'deg) rotateY(' + rotY + 'deg) translateZ(0)';
        });
      }

      function onLeave() {
        if (rafId) cancelAnimationFrame(rafId);
        card.style.transform = '';
      }

      card.addEventListener('pointermove', onMove, { passive: true });
      card.addEventListener('pointerleave', onLeave, { passive: true });
      card.addEventListener('pointercancel', onLeave, { passive: true });
    });
  }

  /* 3. Animated Numeric Counters */
  function formatNumber(n) {
    try {
      return Number(n).toLocaleString('en-IN');
    } catch (e) {
      return String(n);
    }
  }

  function animateCounter(el, targetValue) {
    if (!el) return;
    var target = Number(targetValue);
    if (!Number.isFinite(target) || target < 0) return;

    var suffix = el.getAttribute('data-suffix') || '';
    if (prefersReducedMotion() || target === 0) {
      el.textContent = formatNumber(target) + suffix;
      return;
    }

    var duration = 700;
    var startTime = null;

    function tick(now) {
      if (!startTime) startTime = now;
      var elapsed = now - startTime;
      var progress = Math.min(elapsed / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      var current = Math.round(eased * target);
      el.textContent = formatNumber(current) + suffix;
      if (progress < 1) {
        requestAnimationFrame(tick);
      }
    }

    requestAnimationFrame(tick);
  }

  function initCounters() {
    var counters = document.querySelectorAll('[data-counter]');
    if (!counters.length) return;

    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      counters.forEach(function (el) {
        var target = el.getAttribute('data-target');
        if (target !== null) animateCounter(el, Number(target));
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var target = entry.target.getAttribute('data-target');
            if (target !== null) {
              animateCounter(entry.target, Number(target));
            }
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.25 }
    );

    counters.forEach(function (el) {
      observer.observe(el);
    });
  }

  /* 4. Inline SVG Outline Draw-In (e.g., India Map) */
  function initSvgDraw() {
    var svgs = document.querySelectorAll('[data-draw-svg]');
    if (!svgs.length) return;

    /* Mark the document as motion-capable, so the CSS that transitions the
       draw-in only applies when this script is actually driving it. Without
       JS (or with reduced motion) the SVG simply shows its finished state. */
    if (!prefersReducedMotion()) {
      document.documentElement.classList.add('js-motion');
    }

    if (prefersReducedMotion()) {
      svgs.forEach(function (svg) {
        svg.classList.add('is-drawn');
      });
      return;
    }

    svgs.forEach(function (svg) {
      var paths = svg.querySelectorAll('path[data-draw-path]');
      paths.forEach(function (path) {
        try {
          var len = Math.ceil(path.getTotalLength());
          path.style.strokeDasharray = String(len);
          path.style.strokeDashoffset = String(len);
        } catch (e) {
          /* Ignore non-rendered paths */
        }
      });
    });

    if (typeof IntersectionObserver === 'undefined') {
      svgs.forEach(function (svg) {
        svg.classList.add('is-drawn');
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var svg = entry.target;
            svg.classList.add('is-drawn');
            var paths = svg.querySelectorAll('path[data-draw-path]');
            paths.forEach(function (path) {
              path.style.strokeDashoffset = '0';
            });
            observer.unobserve(svg);
          }
        });
      },
      { threshold: 0.15 }
    );

    svgs.forEach(function (svg) {
      observer.observe(svg);
    });
  }

  /* 5. Sticky bar hook — .filterbar is position:sticky, but it only earns its
     shadow and bottom hairline once it has actually detached from the flow.
     A 1px sentinel is inserted above the bar; when it leaves the viewport the
     bar gets .is-stuck. Cheap (one observer, no scroll listener). */
  function initStickyBars() {
    var bars = document.querySelectorAll('.filterbar');
    if (!bars.length || typeof IntersectionObserver === 'undefined') return;

    bars.forEach(function (bar) {
      if (!bar.parentNode) return;
      var sentinel = document.createElement('div');
      sentinel.className = 'sticky-sentinel';
      sentinel.setAttribute('aria-hidden', 'true');
      bar.parentNode.insertBefore(sentinel, bar);

      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            bar.classList.toggle('is-stuck', !entry.isIntersecting);
          });
        },
        { threshold: 0 }
      );

      observer.observe(sentinel);
    });
  }

  /* 6. Phone: the sticky filter bar tucks itself away while the reader scrolls
     down, and comes straight back on the first upward scroll.
     The bar is 161px tall at 360px wide, pinned under a 68px nav, so it was
     covering the top of every question card. This only moves it off-screen
     (transform, in base.css); the layout never changes, so nothing reflows and
     the list does not jump. The bar is never hidden while the filter panel is
     open or while focus is inside it — the reader is using it then. */
  function initAutoHideFilterbar() {
    var bars = document.querySelectorAll('.filterbar');
    if (!bars.length) return;

    var phoneQuery = window.matchMedia
      ? window.matchMedia('(max-width: 767px)')
      : { matches: false };

    var HIDE_AFTER = 24; /* px of downward travel before it tucks away */
    var lastY = window.pageYOffset || 0;
    var travelled = 0;
    var ticking = false;

    function panelIsOpen(bar) {
      var panel = bar.querySelector('.filters-panel');
      return Boolean(panel && panel.classList.contains('is-open'));
    }

    function show(bar) {
      bar.classList.remove('filterbar--hidden');
    }

    function showAll() {
      bars.forEach(show);
    }

    function update() {
      ticking = false;
      var y = window.pageYOffset || 0;
      var delta = y - lastY;
      lastY = y;

      if (!phoneQuery.matches) {
        showAll();
        return;
      }

      /* Any upward movement brings it back at once — that is the gesture
         readers use to get at the filters. */
      if (delta < 0) {
        travelled = 0;
        showAll();
        return;
      }

      if (delta === 0) return;
      travelled += delta;

      if (y <= 8 || travelled < HIDE_AFTER) return;

      var nav = document.querySelector('.site-nav');
      var navBottom = nav ? nav.getBoundingClientRect().bottom : 0;

      bars.forEach(function (bar) {
        /* Only once the bar is actually pinned under the nav. Further up the
           page it is still in the flow, and sliding it away there would leave
           a hole where the reader can see the gap. The measurement is taken
           before the class is added, so it is never reading a moved bar. */
        if (bar.classList.contains('filterbar--hidden')) return;
        if (bar.getBoundingClientRect().top > navBottom + 2) return;
        if (panelIsOpen(bar)) return;
        if (bar.contains(document.activeElement)) return;
        bar.classList.add('filterbar--hidden');
      });
    }

    window.addEventListener(
      'scroll',
      function () {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(update);
      },
      { passive: true }
    );

    /* Widening past the phone breakpoint must never leave the bar hidden. */
    function onQueryChange() {
      lastY = window.pageYOffset || 0;
      travelled = 0;
      if (!phoneQuery.matches) showAll();
    }

    if (phoneQuery.addEventListener) {
      phoneQuery.addEventListener('change', onQueryChange);
    } else if (phoneQuery.addListener) {
      phoneQuery.addListener(onQueryChange);
    }

    window.addEventListener('resize', onQueryChange, { passive: true });
  }

  function initAll() {
    try {
      initReveal();
      initTiltCards();
      initCounters();
      initSvgDraw();
      initStickyBars();
      initAutoHideFilterbar();
    } catch (err) {
      document.documentElement.classList.remove('js-motion');
    }
  }

  window.StudyMotion = {
    animateCounter: animateCounter,
    prefersReducedMotion: prefersReducedMotion
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
