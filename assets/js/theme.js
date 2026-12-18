/* ==========================================================================
   Theme switch — Chinmaya Patro UPSC Study Desk
   Three states, one button:

     system  follow the device (the default when nothing is saved)
     light   always ivory
     dark    always the warm near-black

   The saved choice lives in 'cp_theme' as 'light' or 'dark'. No key means
   "system", which is also what an older visit (before this menu existed)
   looks like, so the key stays readable by every version of the site and no
   progress key is touched.

   The resolved theme is applied before first paint by a small inline script
   in each page's <head>, so there is no flash of the wrong theme.
   ========================================================================== */

(function () {
  'use strict';

  var FALLBACK_KEY = 'cp_theme';
  var META = { light: '#FAF8F5', dark: '#16130F' };
  var MODES = ['system', 'light', 'dark'];
  var LABEL = {
    system: 'Colour theme: system, following your device',
    light: 'Colour theme: light',
    dark: 'Colour theme: dark'
  };

  var media = null;
  try {
    media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  } catch (e) {
    media = null;
  }

  function key() {
    return (window.StudyStorage && window.StudyStorage.KEYS && window.StudyStorage.KEYS.theme) ||
      FALLBACK_KEY;
  }

  function readMode() {
    try {
      var saved = window.localStorage.getItem(key());
      return saved === 'light' || saved === 'dark' ? saved : 'system';
    } catch (e) {
      return 'system';
    }
  }

  function writeMode(mode) {
    try {
      if (mode === 'light' || mode === 'dark') window.localStorage.setItem(key(), mode);
      else window.localStorage.removeItem(key());
    } catch (e) {
      /* Private mode / storage full: the theme still applies for this page */
    }
  }

  function resolve(mode) {
    if (mode === 'light' || mode === 'dark') return mode;
    return media && media.matches ? 'dark' : 'light';
  }

  function syncControls(mode, theme) {
    var root = document.documentElement;

    /* The trigger shows the mode, not the resolved theme: in "system" it wears
       the half-sun glyph so the third state is visible without opening it. */
    root.setAttribute('data-theme-mode', mode);

    Array.prototype.forEach.call(document.querySelectorAll('[data-theme-toggle]'), function (btn) {
      btn.setAttribute('aria-label', LABEL[mode] + '. Opens the theme menu.');
      btn.setAttribute('title', LABEL[mode]);
      btn.setAttribute('data-resolved', theme);
    });

    Array.prototype.forEach.call(document.querySelectorAll('[data-theme-set]'), function (option) {
      option.setAttribute('aria-checked', String(option.getAttribute('data-theme-set') === mode));
    });
  }

  function applyTheme(mode, persist) {
    var root = document.documentElement;
    var theme = resolve(mode);

    if (theme === 'dark') root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');

    root.style.colorScheme = theme;

    /* Every page carries two theme-color metas — one plain, one scoped to
       prefers-color-scheme: dark. Once a theme is resolved both are set to
       that theme's canvas colour, so the browser chrome follows the page even
       when the OS preference points the other way. */
    Array.prototype.forEach.call(document.querySelectorAll('meta[name="theme-color"]'), function (meta) {
      meta.setAttribute('content', META[theme] || META.light);
    });

    syncControls(mode, theme);
    if (persist) writeMode(mode);

    try {
      document.dispatchEvent(new CustomEvent('themechange', { detail: { theme: theme, mode: mode } }));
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
    var mode = readMode();

    /* The inline head script may already have painted the right theme; this
       call only re-syncs the controls and the metas. */
    applyTheme(mode, false);

    Array.prototype.forEach.call(document.querySelectorAll('[data-theme-switch]'), initMenu);

    /* Follow the device while the visitor has not pinned a theme */
    if (media) {
      var onChange = function () {
        if (readMode() === 'system') applyTheme('system', false);
      };
      if (media.addEventListener) media.addEventListener('change', onChange);
      else if (media.addListener) media.addListener(onChange);
    }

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
      return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    },
    set: function (mode) {
      applyTheme(MODES.indexOf(mode) === -1 ? 'system' : mode, true);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
