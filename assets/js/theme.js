/* ==========================================================================
   Theme switch — Chinmaya Patro UPSC Study Desk
   Two themes, one button:

     dark    the warm near-black (the default when nothing is saved)
     light   ivory paper

   There is no "system" mode: the device preference is never read, so a phone
   or laptop set to light still opens the desk dark, and the only thing that
   changes the theme is the visitor picking the other one from the menu.

   The saved choice lives in 'cp_theme' as 'light' or 'dark'. No key means
   dark, which is also what an older visit (before this menu existed) looks
   like, so the key stays readable by every version of the site and no
   progress key is touched.

   The resolved theme is applied before first paint by a small inline script
   in each page's <head>, so there is no flash of the wrong theme.
   ========================================================================== */

(function () {
  'use strict';

  var FALLBACK_KEY = 'cp_theme';
  var META = { light: '#FAF8F5', dark: '#16130F' };
  var MODES = ['dark', 'light'];
  var DEFAULT = 'dark';
  var LABEL = {
    light: 'Colour theme: light',
    dark: 'Colour theme: dark'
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

    Array.prototype.forEach.call(document.querySelectorAll('[data-theme-toggle]'), function (btn) {
      btn.setAttribute('aria-label', LABEL[mode] + '. Opens the theme menu.');
      btn.setAttribute('title', LABEL[mode]);
      btn.setAttribute('data-resolved', mode);
    });

    Array.prototype.forEach.call(document.querySelectorAll('[data-theme-set]'), function (option) {
      option.setAttribute('aria-checked', String(option.getAttribute('data-theme-set') === mode));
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

  /* ---------------------------------------------------------------------
     The menu: opens on click, closes on Escape, outside click or focus
     leaving the group, and moves with the arrow keys like a real menu.
     --------------------------------------------------------------------- */
  function initMenu(group) {
    var trigger = group.querySelector('[data-theme-toggle]');
    var menu = group.querySelector('[data-theme-menu]');
    if (!trigger || !menu) return;

    var options = Array.prototype.slice.call(menu.querySelectorAll('[data-theme-set]'));

    function isOpen() {
      return trigger.getAttribute('aria-expanded') === 'true';
    }

    function open(focusTarget) {
      menu.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      group.classList.add('is-open');
      if (focusTarget) {
        var checked = options.filter(function (o) {
          return o.getAttribute('aria-checked') === 'true';
        })[0];
        (focusTarget === 'first' ? options[0] : checked || options[0]).focus();
      }
    }

    function close(returnFocus) {
      if (!isOpen()) return;
      menu.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      group.classList.remove('is-open');
      if (returnFocus) trigger.focus();
    }

    trigger.addEventListener('click', function (event) {
      event.stopPropagation();
      if (isOpen()) close(false);
      else open('first');
    });

    trigger.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        open('first');
      }
    });

    menu.addEventListener('click', function (event) {
      var option = event.target.closest('[data-theme-set]');
      if (!option) return;
      applyTheme(option.getAttribute('data-theme-set'), true);
      close(true);
    });

    menu.addEventListener('keydown', function (event) {
      var index = options.indexOf(document.activeElement);
      var next = null;

      if (event.key === 'ArrowDown') next = options[(index + 1) % options.length];
      else if (event.key === 'ArrowUp') next = options[(index - 1 + options.length) % options.length];
      else if (event.key === 'Home') next = options[0];
      else if (event.key === 'End') next = options[options.length - 1];
      else if (event.key === 'Escape') {
        event.preventDefault();
        close(true);
        return;
      } else if (event.key === 'Tab') {
        close(false);
        return;
      }

      if (next) {
        event.preventDefault();
        next.focus();
      }
    });

    document.addEventListener('click', function (event) {
      if (!group.contains(event.target)) close(false);
    });

    group.addEventListener('focusout', function (event) {
      if (!group.contains(event.relatedTarget)) close(false);
    });
  }

  function init() {
    /* The inline head script may already have painted the right theme; this
       call only re-syncs the controls and the meta. */
    applyTheme(readMode(), false);

    /* A page cached from before the two-theme switch can still carry the old
       "System" row in its markup. Drop it on sight, so a stale copy of the
       page never shows a third state the switch no longer has. */
    Array.prototype.forEach.call(document.querySelectorAll('[data-theme-set="system"]'), function (option) {
      if (option.parentNode) option.parentNode.removeChild(option);
    });

    Array.prototype.forEach.call(document.querySelectorAll('[data-theme-switch]'), initMenu);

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
