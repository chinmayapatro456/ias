/* ==========================================================================
   Theme switch — Chinmaya Patro UPSC Study Desk
   Two themes, one button, no menu:

     dark    the warm near-black (the default when nothing is saved)
     light   ivory paper

   A tap or click on the toggle flips straight to the other theme and saves it.
   There is no list to open and no "system" mode: the device preference is
   never read, so a phone or laptop set to light still opens the desk dark.

   The saved choice lives in 'cp_theme' as 'light' or 'dark'. No key means
   dark, which is also what an older visit (before this switch existed) looks
   like, so the key stays readable by every version of the site and no
   progress key is touched.

   The resolved theme is applied before first paint by a small inline script
   in each page's <head>, so there is no flash of the wrong theme.
   ========================================================================== */

(function () {
  'use strict';

  var FALLBACK_KEY = 'cp_theme';
  var META = { light: '#FAF8F5', dark: '#16130F' };
  var DEFAULT = 'dark';
  var LABEL = {
    light: 'Switch to the dark theme',
    dark: 'Switch to the light theme'
  };

  function key() {
    return (window.StudyStorage && window.StudyStorage.KEYS && window.StudyStorage.KEYS.theme) ||
      FALLBACK_KEY;
  }

  function readMode() {
    try {
      return window.localStorage.getItem(key()) === 'light' ? 'light' : DEFAULT;
    } catch (e) {
      return DEFAULT;
    }
  }

  function writeMode(mode) {
    try {
      window.localStorage.setItem(key(), mode);
    } catch (e) {
      /* Private mode / storage full: the theme still applies for this page */
    }
  }

  function syncControls(mode) {
    var root = document.documentElement;

    root.setAttribute('data-theme', mode);

    /* The one button says what a tap will do, not what is showing: on dark it
       reads "Switch to the light theme", and the sun glyph in it matches. */
    Array.prototype.forEach.call(document.querySelectorAll('[data-theme-toggle]'), function (btn) {
      btn.setAttribute('aria-label', LABEL[mode]);
      btn.setAttribute('title', LABEL[mode]);
      btn.setAttribute('data-resolved', mode);
    });
  }

  function applyTheme(mode, persist) {
    var root = document.documentElement;

    if (mode !== 'light') mode = DEFAULT;

    root.setAttribute('data-theme', mode);
    root.style.colorScheme = mode;

    /* The single theme-color meta is rewritten to the canvas of the theme
       showing, so the browser chrome always matches the page. */
    Array.prototype.forEach.call(document.querySelectorAll('meta[name="theme-color"]'), function (meta) {
      meta.setAttribute('content', META[mode] || META[DEFAULT]);
    });

    syncControls(mode);
    if (persist) writeMode(mode);

    try {
      document.dispatchEvent(new CustomEvent('themechange', { detail: { theme: mode, mode: mode } }));
    } catch (e) {
      /* Older browsers: no CustomEvent constructor */
    }
  }

  /* One tap, one flip. Nothing opens, so there is no outside-click, focus or
     arrow-key handling left to do: the button is a button. */
  function initToggle(btn) {
    /* A cached page from the menu era still marks this button as a popup
       trigger; clear those three attributes so assistive tech reads a plain
       toggle rather than a disclosure that opens nothing. */
    btn.removeAttribute('aria-haspopup');
    btn.removeAttribute('aria-expanded');
    btn.removeAttribute('aria-controls');

    btn.addEventListener('click', function () {
      applyTheme(readMode() === 'dark' ? 'light' : 'dark', true);
    });
  }

  function init() {
    /* The inline head script may already have painted the right theme; this
       call only re-syncs the controls and the meta. */
    applyTheme(readMode(), false);

    /* A page cached from before the switch became a direct toggle can still
       carry the old dropdown markup. Remove it on sight, so a stale copy of
       the page never shows a menu the switch no longer has. */
    Array.prototype.forEach.call(document.querySelectorAll('[data-theme-menu]'), function (menu) {
      if (menu.parentNode) menu.parentNode.removeChild(menu);
    });

    Array.prototype.forEach.call(document.querySelectorAll('[data-theme-toggle]'), initToggle);

    /* Keep two open tabs in step */
    window.addEventListener('storage', function (event) {
      if (event.key !== key()) return;
      applyTheme(readMode(), false);
    });
  }

  window.StudyTheme = {
    mode: function () {
      return readMode();
    },
    current: function () {
      return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    },
    set: function (mode) {
      applyTheme(mode, true);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
