/* ==========================================================================
   Smoothness layer — Chinmaya Patro UPSC Study Desk
   The behavioural half of assets/css/smooth.css. Four jobs, no dependencies:

   1. Navigation progress bar — a 2 px line at the top edge the instant an
      internal link is tapped, so a tap is never a silent 300 ms.
   2. Prefetch fallback — browsers without the Speculation Rules API still get
      the next page's HTML fetched on hover / touchstart, so the click lands on
      a warm document. Where speculation rules ARE supported, the inline
      <script type="speculationrules"> in each page does this natively and this
      part stays out of the way.
   3. Sticky header condensation — one IntersectionObserver on a sentinel,
      never a scroll listener.
   4. Drawer drag-to-close — the mobile menu follows the finger and can be
      flicked shut, the way every app's drawer does.

   Everything is additive: if a step throws, the page keeps working.
   ========================================================================== */

(function () {
  'use strict';

  var reducedMotion = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  function prefersReducedMotion() {
    return Boolean(reducedMotion && reducedMotion.matches);
  }

  /* ---------------------------------------------------------------------
     1. Navigation progress bar
     --------------------------------------------------------------------- */
  var progress = null;
  var progressBar = null;
  var progressTimer = null;

  function ensureProgress() {
    if (progress) return progress;
    progress = document.createElement('div');
    progress.className = 'nav-progress';
    progress.setAttribute('aria-hidden', 'true');
    progressBar = document.createElement('span');
    progressBar.className = 'nav-progress-bar';
    progress.appendChild(progressBar);
    document.body.appendChild(progress);
    return progress;
  }

  function startProgress() {
    if (prefersReducedMotion()) return;
    if (!document.body) return;
    ensureProgress();

    if (progressTimer) {
      clearTimeout(progressTimer);
      progressTimer = null;
    }

    progress.classList.remove('is-finishing');
    progress.classList.add('is-active');
    document.documentElement.classList.add('is-navigating');
    progressBar.style.transition = 'transform 400ms cubic-bezier(0.22, 1, 0.36, 1)';
    progressBar.style.transform = 'scaleX(0.7)';

    /* Creep towards 0.9 while the next document is on its way. It never
       reaches 1 on its own: finishing is the new page's job, so a slow
       network cannot fake a completed load. */
    progressTimer = setTimeout(function () {
      progressBar.style.transition = 'transform 900ms cubic-bezier(0.22, 1, 0.36, 1)';
      progressBar.style.transform = 'scaleX(0.9)';
    }, 420);
  }

  function finishProgress() {
    if (!progress || !progress.classList.contains('is-active')) return;
    if (progressTimer) {
      clearTimeout(progressTimer);
      progressTimer = null;
    }
    progressBar.style.transition = 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)';
    progressBar.style.transform = 'scaleX(1)';
    progress.classList.add('is-finishing');

    setTimeout(function () {
      progress.classList.remove('is-active', 'is-finishing');
      document.documentElement.classList.remove('is-navigating');
      progressBar.style.transition = 'none';
      progressBar.style.transform = 'scaleX(0)';
    }, 220);
  }

  function isInternalNavigation(event, link) {
    if (event.defaultPrevented) return false;
    if (event.button !== 0 && event.type === 'click') return false;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    if (!link || !link.href) return false;
    if (link.target && link.target !== '_self') return false;
    if (link.hasAttribute('download')) return false;
    if (link.getAttribute('rel') === 'external') return false;

    var url;
    try {
      url = new URL(link.href, location.href);
    } catch (e) {
      return false;
    }
    if (url.origin !== location.origin) return false;
    if (/^(mailto|tel|javascript):/i.test(link.getAttribute('href') || '')) return false;

    /* Same document, only a hash: the browser handles it, no page load. */
    if (url.pathname === location.pathname && url.search === location.search && url.hash) {
      return false;
    }
    return true;
  }

  function initProgress() {
    document.addEventListener(
      'click',
      function (event) {
        var link = event.target && event.target.closest ? event.target.closest('a[href]') : null;
        if (!link) return;
        if (!isInternalNavigation(event, link)) return;
        startProgress();
      },
      true
    );

    /* A form submit that leaves the page deserves the same signal. */
    document.addEventListener(
      'submit',
      function (event) {
        if (event.defaultPrevented) return;
        var form = event.target;
        if (!form || form.target === '_blank') return;
        startProgress();
      },
      true
    );

    window.addEventListener('pagehide', finishProgress);

    /* bfcache: coming back to a page that was left mid-navigation. */
    window.addEventListener('pageshow', finishProgress);
  }

  /* ---------------------------------------------------------------------
     2. Prefetch fallback (only where Speculation Rules are unsupported)
     --------------------------------------------------------------------- */
  function supportsSpeculationRules() {
    return (
      typeof HTMLScriptElement !== 'undefined' &&
      typeof HTMLScriptElement.supports === 'function' &&
      HTMLScriptElement.supports('speculationrules')
    );
  }

  function initPrefetch() {
    if (supportsSpeculationRules()) return;
    if (navigator.connection && navigator.connection.saveData) return;

    var seen = Object.create(null);
    var count = 0;
    var MAX = 16;

    function prefetch(link) {
      if (count >= MAX) return;
      var url;
      try {
        url = new URL(link.href, location.href);
      } catch (e) {
        return;
      }
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      if (seen[url.pathname + url.search]) return;
      seen[url.pathname + url.search] = true;
      count += 1;

      var hint = document.createElement('link');
      hint.rel = 'prefetch';
      hint.href = url.href;
      hint.as = 'document';
      document.head.appendChild(hint);
    }

    function onIntent(event) {
      var link = event.target && event.target.closest ? event.target.closest('a[href]') : null;
      if (!link) return;
      if (link.target && link.target !== '_self') return;
      if (link.hasAttribute('download')) return;
      prefetch(link);
    }

    document.addEventListener('pointerover', onIntent, true);
    document.addEventListener('touchstart', onIntent, { capture: true, passive: true });
    document.addEventListener('focusin', onIntent);
  }

  /* ---------------------------------------------------------------------
     3. Sticky header condensation
     --------------------------------------------------------------------- */
  function initHeaderState() {
    var nav = document.querySelector('.site-nav');
    if (!nav || typeof IntersectionObserver === 'undefined') return;

    var sentinel = document.createElement('div');
    sentinel.setAttribute('aria-hidden', 'true');
    sentinel.style.cssText =
      'position:absolute;top:0;left:0;width:1px;height:1px;pointer-events:none;visibility:hidden;';
    document.body.insertBefore(sentinel, document.body.firstChild);

    var observer = new IntersectionObserver(
      function (entries) {
        var scrolled = !entries[0].isIntersecting;
        if (scrolled !== nav.classList.contains('is-scrolled')) {
          nav.classList.toggle('is-scrolled', scrolled);
        }
      },
      { threshold: 0 }
    );
    observer.observe(sentinel);
  }

  /* ---------------------------------------------------------------------
     4. Drawer drag-to-close
     --------------------------------------------------------------------- */
  function initDrawerDrag() {
    var drawer = document.querySelector('[data-nav-drawer]');
    if (!drawer) return;

    var backdrop = document.querySelector('[data-nav-backdrop]');
    var closeBtn = drawer.querySelector('[data-nav-close]');
    var startX = 0;
    var startY = 0;
    var dx = 0;
    var dragging = false;
    var decided = false;
    var startedAt = 0;
    var width = 0;

    function reset(animate) {
      drawer.classList.remove('is-dragging');
      if (backdrop) backdrop.classList.remove('is-dragging');
      if (!animate) {
        drawer.style.transform = '';
        if (backdrop) backdrop.style.opacity = '';
        return;
      }
      /* Clearing the inline transform with the CSS transition restored makes
         the panel glide back to its resting position. */
      drawer.style.transform = '';
      if (backdrop) backdrop.style.opacity = '';
    }

    drawer.addEventListener(
      'touchstart',
      function (event) {
        if (!drawer.classList.contains('is-open')) return;
        if (event.touches.length !== 1) return;
        startX = event.touches[0].clientX;
        startY = event.touches[0].clientY;
        startedAt = Date.now();
        dx = 0;
        dragging = false;
        decided = false;
        width = drawer.offsetWidth || 320;
      },
      { passive: true }
    );

    drawer.addEventListener(
      'touchmove',
      function (event) {
        if (!startX || event.touches.length !== 1) return;
        var x = event.touches[0].clientX;
        var y = event.touches[0].clientY;
        var moveX = x - startX;
        var moveY = y - startY;

        if (!decided) {
          /* Wait for a clear direction so vertical scrolling still works. */
          if (Math.abs(moveX) < 8 && Math.abs(moveY) < 8) return;
          decided = true;
          if (Math.abs(moveY) > Math.abs(moveX) || moveX < 0) {
            startX = 0;
            return;
          }
          dragging = true;
          drawer.classList.add('is-dragging');
          if (backdrop) backdrop.classList.add('is-dragging');
        }

        if (!dragging) return;
        dx = Math.max(0, moveX);
        drawer.style.transform = 'translateX(' + dx + 'px)';
        if (backdrop) {
          backdrop.style.opacity = String(Math.max(0, 1 - dx / width));
        }
      },
      { passive: true }
    );

    drawer.addEventListener(
      'touchend',
      function () {
        if (!dragging) {
          startX = 0;
          return;
        }
        var elapsed = Math.max(1, Date.now() - startedAt);
        var velocity = dx / elapsed;
        var shouldClose = dx > width * 0.3 || velocity > 0.5;

        dragging = false;
        startX = 0;

        if (shouldClose && closeBtn) {
          drawer.style.transform = 'translateX(100%)';
          if (backdrop) backdrop.style.opacity = '0';
          drawer.classList.remove('is-dragging');
          if (backdrop) backdrop.classList.remove('is-dragging');
          setTimeout(function () {
            closeBtn.click();
            drawer.style.transform = '';
            if (backdrop) backdrop.style.opacity = '';
          }, 180);
        } else {
          reset(true);
        }
      },
      { passive: true }
    );

    drawer.addEventListener('touchcancel', function () {
      dragging = false;
      startX = 0;
      reset(true);
    });
  }

  /* ---------------------------------------------------------------------
     Boot
     --------------------------------------------------------------------- */
  function initAll() {
    try {
      initProgress();
    } catch (e) {}
    try {
      initPrefetch();
    } catch (e) {}
    try {
      initHeaderState();
    } catch (e) {}
    try {
      initDrawerDrag();
    } catch (e) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
