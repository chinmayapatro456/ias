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
      /* -10% bottom margin: a block starts revealing just before it is fully
         in view, so it never sits faint at the fold. */
      { threshold: 0.01, rootMargin: '0px 0px -10% 0px' }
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

    /* Capped at 300ms: a count-up is a flourish, not a readout. Anything
       longer leaves a wrong number legible on a factual statistic. */
    var duration = 300;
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

  /* 6. Desktop only: the sticky filter bar tucks itself away while the reader
     scrolls down, and comes straight back on the first upward scroll.
     Pinned under a 68px nav it is 66px tall, so whatever it covers stays
     covered. This only moves it off-screen (transform, in base.css) — the
     layout never changes, so nothing reflows and the list does not jump.
     The distance to travel is measured from the bar's own position each time,
     so it clears the screen whatever the density or the number of rows the bar
     has wrapped to.
     Below the nav's breakpoint the bar is not sticky at all (base.css): it
     scrolls away with the page, so there is nothing to hide and this does
     nothing. The sticky check is read live, so a resize either way is handled.
     It is never hidden while the filter panel is open or while focus is inside
     it — the reader is using it then. */
  function initAutoHideFilterbar() {
    var bars = document.querySelectorAll('.filterbar');
    if (!bars.length) return;

    var HIDE_AFTER = 12; /* px of downward travel before it tucks away */
    var CLEARANCE = 12; /* px of margin above the hidden bar */
    var lastY = window.pageYOffset || 0;
    var travelled = 0;
    var ticking = false;

    function panelIsOpen(bar) {
      var panel = bar.querySelector('.filters-panel');
      return Boolean(panel && panel.classList.contains('is-open'));
    }

    function showAll() {
      bars.forEach(function (bar) {
        bar.classList.remove('filterbar--hidden');
      });
    }

    function update() {
      ticking = false;
      var y = window.pageYOffset || 0;
      var delta = y - lastY;
      lastY = y;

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

      /* Not sticky (phone, tablet, drawer-nav widths): the bar already scrolls
         away with the page. Make sure nothing stale is left on it. */
      if (window.getComputedStyle(bars[0]).position !== 'sticky') {
        showAll();
        return;
      }

      var nav = document.querySelector('.site-nav');
      var navBottom = nav ? nav.getBoundingClientRect().bottom : 0;

      bars.forEach(function (bar) {
        if (bar.classList.contains('filterbar--hidden')) return;

        /* Measure before the class goes on, so this never reads a moved bar. */
        var rect = bar.getBoundingClientRect();

        /* Only once the bar is up against the nav. Further down the page it is
           still in the flow and hiding it there would leave a visible gap. */
        if (rect.top > navBottom + 8) return;
        if (panelIsOpen(bar)) return;
        if (bar.contains(document.activeElement)) return;

        /* Slide it up by its own top edge plus its height: that is exactly
           enough to put its bottom edge above the viewport, whether it is
           pinned under the nav or a few pixels below it. */
        bar.style.setProperty(
          '--filterbar-hide',
          Math.ceil(rect.top + rect.height + CLEARANCE) + 'px'
        );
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

    /* A resize or a rotation changes the bar's height and its distance from
       the nav, so drop any hide and let the next scroll decide again. */
    window.addEventListener(
      'resize',
      function () {
        lastY = window.pageYOffset || 0;
        travelled = 0;
        showAll();
      },
      { passive: true }
    );
  }

  /* 7. A preference can change while the page is open. Removing .js-motion is
     the whole fix: every before-state in the CSS is gated on that class, so the
     page collapses to its finished state and the observers stop mattering. */
  function watchReducedMotion() {
    if (!reducedMotionQuery || !reducedMotionQuery.addEventListener) return;

    reducedMotionQuery.addEventListener('change', function (event) {
      if (!event.matches) return;
      document.documentElement.classList.remove('js-motion');
      Array.prototype.forEach.call(document.querySelectorAll('.reveal'), function (el) {
        el.classList.add('is-visible');
      });
      Array.prototype.forEach.call(document.querySelectorAll('[data-draw-svg]'), function (svg) {
        svg.classList.add('is-drawn');
        Array.prototype.forEach.call(svg.querySelectorAll('path[data-draw-path]'), function (path) {
          path.style.strokeDashoffset = '0';
        });
      });
    });
  }

  /* 9. Scroll progress — a 2px hairline along the top edge, the one piece of
     chrome the policy corner has and this desk did not. It is created here so
     no page needs a new element, and it is only 2px wide on screen: nothing
     shifts if it never runs. */
  function initScrollProgress() {
    if (document.querySelector('.scroll-progress')) return;

    var bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);

    var ticking = false;

    function paint() {
      ticking = false;
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var y = window.pageYOffset || doc.scrollTop || 0;
      var ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      bar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
      bar.classList.toggle('is-live', y > 8);
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(paint);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    paint();
  }

  function initAll() {
    try {
      initReveal();
      initTiltCards();
      initCounters();
      initSvgDraw();
      initStickyBars();
      initAutoHideFilterbar();
      initScrollProgress();
      watchReducedMotion();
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
