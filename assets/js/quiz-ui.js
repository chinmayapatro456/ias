/* ==========================================================================
   quiz-ui.js — focus aids for the quiz interface
   Chinmaya Patro · UPSC Study Desk / CSAT Maths

   Presentation only. This file never touches question data, answer keys,
   scoring or the quiz state; it decorates markup the engine has already
   rendered and adds two reading controls.

     1. Trap-word underline  — <mark class="q-trap"> around only/always/…
     2. A− / A+ reading size — --q-scale, 90–130%, saved in localStorage
     3. Trap-word switch     — on by default, saved
     4. Keyboard extras      — Enter submits, → goes to the next question
     5. Option state labels  — "Correct" / "Your answer", so state is never
                               carried by colour alone
     6. Explain on Google    — once an option is picked, a link opens a
                               Google search for the whole question text

   Everything is idempotent: the observers below re-run after each render and
   find nothing left to do, so nothing is ever wrapped twice.
   ========================================================================== */

(function () {
  'use strict';

  var SCALE_KEY = 'cp_quiz_scale';
  var TRAP_KEY = 'cp_quiz_trap';
  var SCALE_MIN = 0.9;
  var SCALE_MAX = 1.3;
  var SCALE_STEP = 0.05;

  /* 1 ── Trap words -------------------------------------------------------
     "at least" / "at most" come first so they are matched whole. The boundary
     classes include the Devanagari block, so a Latin trap word glued to a
     Devanagari word ("not" inside a hybrid token) is left alone, and nothing
     is ever split mid-word in Hindi text. */
  var TRAP_WORDS = ['at least', 'at most', 'only', 'always', 'never', 'except',
    'not', 'all', 'none', 'both'];

  var TRAP_RE = new RegExp(
    '(^|[^\\w\\u0900-\\u097F-])(' + TRAP_WORDS.join('|') + ')(?![\\w\\u0900-\\u097F-])',
    'gi'
  );

  var SKIP_TAGS = /^(SCRIPT|STYLE|CODE|PRE|TEXTAREA|MARK|svg|SVG)$/;
  var SKIP_SEL = 'mark.q-trap, .option-flag, .option-key, .q-marker, code, pre, kbd';

  var ICON = {
    correct: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" ' +
      'stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true"><path d="M3 8.6l3.2 3.2L13 4.9"/></svg>',
    wrong: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" ' +
      'stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true"><path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6"/></svg>'
  };

  var trapOn = true;
  var scale = 1;

  /* ── storage ---------------------------------------------------------- */

  function readNum(key, fallback) {
    try {
      var v = parseFloat(localStorage.getItem(key));
      return isNaN(v) ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try { localStorage.setItem(key, String(value)); } catch (e) {}
  }

  /* ── 2/3 ── reading size and trap switch ------------------------------ */

  function applyScale(next, announce) {
    var v = Math.round(next * 100) / 100;
    v = Math.min(SCALE_MAX, Math.max(SCALE_MIN, v));
    scale = v;
    document.documentElement.style.setProperty('--q-scale', String(v));
    var out = document.querySelector('[data-quiz-scale-value]');
    if (out) out.textContent = Math.round(v * 100) + '%';
    write(SCALE_KEY, v);
    if (announce) announce.textContent = 'Text size ' + Math.round(v * 100) + '%';
  }

  function applyTrap(on) {
    trapOn = Boolean(on);
    document.documentElement.classList.toggle('trap-off', !trapOn);
    var btn = document.querySelector('[data-quiz-trap]');
    if (btn) {
      btn.classList.toggle('is-on', trapOn);
      btn.setAttribute('aria-pressed', String(trapOn));
    }
    write(TRAP_KEY, trapOn ? '1' : '0');
    if (trapOn) enhance();
    else unpaintTraps();
  }

  function unpaintTraps() {
    var marks = document.querySelectorAll('mark.q-trap');
    for (var i = 0; i < marks.length; i++) {
      var m = marks[i];
      var text = document.createTextNode(m.textContent);
      if (m.parentNode) m.parentNode.replaceChild(text, m);
    }
  }

  /* ── 1 ── wrapping trap words ----------------------------------------- */

  function walkText(root, fn) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue || !/\S/.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
        var p = node.parentNode;
        if (!p || p.nodeType !== 1) return NodeFilter.FILTER_REJECT;
        if (SKIP_TAGS.test(p.nodeName)) return NodeFilter.FILTER_REJECT;
        if (p.closest && p.closest(SKIP_SEL)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    }, false);

    var batch = [];
    var n;
    while ((n = walker.nextNode())) batch.push(n);
    for (var i = 0; i < batch.length; i++) fn(batch[i]);
  }

  function paintNode(node) {
    var text = node.nodeValue;
    TRAP_RE.lastIndex = 0;
    if (!TRAP_RE.test(text)) return;
    TRAP_RE.lastIndex = 0;

    var frag = document.createDocumentFragment();
    var last = 0;
    var m;

    while ((m = TRAP_RE.exec(text)) !== null) {
      var start = m.index + m[1].length;
      var word = m[2];
      if (start > last) frag.appendChild(document.createTextNode(text.slice(last, start)));

      var mark = document.createElement('mark');
      mark.className = 'q-trap';
      mark.textContent = word;
      frag.appendChild(mark);

      last = start + word.length;
      if (TRAP_RE.lastIndex <= m.index) TRAP_RE.lastIndex = m.index + 1;
    }

    if (last === 0) return;
    if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    if (node.parentNode) node.parentNode.replaceChild(frag, node);
  }

  /* ── statement badges --------------------------------------------------
     "1." / "(i)" / "III." fit a 1.7rem circle only once the separator is
     dropped; the numeral itself is unchanged, so nothing is lost. */

  function tidyMarkers(root) {
    var list = root.querySelectorAll('.q-marker');
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el.getAttribute('data-mk') === '1') continue;
      el.setAttribute('data-mk', '1');

      var raw = (el.textContent || '').trim();
      var clean = raw.replace(/^[([{]/, '').replace(/[)\]}.:,]$/, '');
      if (/^(\d{1,2}|[ivxlcdmIVXLCDM]{1,6})$/.test(clean)) {
        el.textContent = clean;
      }
    }
  }

  /* ── 5 ── "Correct" / "Your answer" labels ----------------------------- */

  function labelOptions(root) {
    var list = root.querySelectorAll('.option-btn.is-correct, .option-btn.is-wrong');
    for (var i = 0; i < list.length; i++) {
      var btn = list[i];
      if (btn.querySelector('.option-flag')) continue;

      var good = btn.classList.contains('is-correct');
      var flag = document.createElement('span');
      flag.className = 'option-flag';
      flag.innerHTML = (good ? ICON.correct : ICON.wrong) +
        '<span>' + (good ? 'Correct' : 'Your answer') + '</span>';
      btn.appendChild(flag);
    }
  }

  /* ── 6 ── Explain on Google --------------------------------------------
     The banks carry keys but no explanations, so the way to check one is to
     search the question on the web. A link does exactly that: the passage,
     stem and options are packed into one Google query and opened in a new
     tab. It only reads the text the engine has already rendered, so keys,
     scoring and state are untouched. */

  var EXPLAIN_MAX = 1200;

  var SEARCH_ICON =
    '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" ' +
    'stroke-width="1.9" stroke-linecap="round" aria-hidden="true">' +
    '<circle cx="7" cy="7" r="4.6"></circle><path d="M10.6 10.6L14 14"></path></svg>';

  function flat(s) {
    return String(s || '').replace(/\s+/g, ' ').trim();
  }

  /* innerText keeps a space where the blocks meet (statements, option lines);
     textContent glues them together ("India:IThe Supreme Court"). */
  function textOf(el) {
    if (!el) return '';
    return flat(el.innerText || el.textContent);
  }

  function optionTexts(root, selector) {
    var out = [];
    var list = root.querySelectorAll(selector);
    for (var i = 0; i < list.length; i++) out.push(textOf(list[i]));
    return out;
  }

  /* Passage + stem + options in one query. When that runs too long to be a
     useful search, the passage goes first, then the options; the stem stays. */
  function explainUrl(passage, stem, options) {
    stem = flat(stem);
    if (!stem) return '';
    var query = [flat(passage), stem].concat(options).join(' ').replace(/\s+/g, ' ').trim();
    if (query.length > EXPLAIN_MAX) query = [stem].concat(options).join(' ');
    if (query.length > EXPLAIN_MAX) query = stem;
    if (query.length > EXPLAIN_MAX) query = query.slice(0, EXPLAIN_MAX).replace(/\s+\S*$/, '');
    return 'https://www.google.com/search?q=' + encodeURIComponent(query);
  }

  function explainLink() {
    var a = document.createElement('a');
    a.className = 'btn btn-secondary btn-sm quiz-explain-btn';
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.title = 'Search this question on Google (opens in a new tab)';
    a.setAttribute('data-quiz-explain', '1');
    a.innerHTML = SEARCH_ICON + '<span>Explain on Google</span>';
    return a;
  }

  /* CSAT passages are printed once for a run of questions, so a card further
     down the run borrows the passage printed on the card above it. */
  function sharedPassage(card) {
    var own = card.querySelector('.q-passage-body');
    if (own) return textOf(own);
    var prev = card.previousElementSibling;
    while (prev) {
      if (prev.classList && prev.classList.contains('review-card')) {
        var p = prev.querySelector('.q-passage-body');
        if (p) return textOf(p);
      }
      prev = prev.previousElementSibling;
    }
    return '';
  }

  function enhanceExplain() {
    /* Quiz stage: one link in the tools row, live only once an option is
       picked, and gone again when the answer is cleared. */
    var stage = document.querySelector('#view-quiz .question-stage');
    if (stage) {
      var row = stage.querySelector('.q-tools-row');
      if (row) {
        var link = row.querySelector('[data-quiz-explain]');
        if (!link) {
          link = explainLink();
          row.insertBefore(link, row.firstChild);
        }

        var chosen = stage.querySelector('.option-btn.is-selected');
        var stemEl = stage.querySelector('.q-stem');
        var passageEl = stage.querySelector('.q-passage-body');
        var url = chosen
          ? explainUrl(
              textOf(passageEl),
              textOf(stemEl),
              optionTexts(stage, '.option-text')
            )
          : '';

        if (url) {
          if (link.getAttribute('href') !== url) link.setAttribute('href', url);
          if (link.hidden) link.hidden = false;
        } else if (!link.hidden) {
          link.hidden = true;
          link.removeAttribute('href');
        }
      }
    }

    /* Review list: a link on every card. */
    var cards = document.querySelectorAll('#view-results .review-card');
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      if (card.querySelector('[data-quiz-explain]')) continue;
      var stem = card.querySelector('.q-stem');
      if (!stem) continue;
      var href = explainUrl(
        sharedPassage(card),
        textOf(stem),
        optionTexts(card, '.review-options li')
      );
      if (!href) continue;
      var a = explainLink();
      a.setAttribute('href', href);
      a.className += ' quiz-explain-btn--review';
      card.appendChild(a);
    }
  }

  /* ── enhance ----------------------------------------------------------- */

  var observer = null;
  var queued = false;

  function enhance() {
    var stems = document.querySelectorAll('.q-stem');
    for (var i = 0; i < stems.length; i++) {
      var stem = stems[i];
      if (trapOn) walkText(stem, paintNode);
      tidyMarkers(stem);
    }
    labelOptions(document);
    enhanceExplain();
  }

  function run() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
      queued = false;
      if (observer) observer.disconnect();
      try {
        enhance();
      } catch (e) {
        /* A decoration must never break the quiz. */
      }
      observe();
    });
  }

  function observe() {
    if (!observer) return;
    ['view-quiz', 'view-results'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) observer.observe(el, { childList: true, subtree: true, characterData: true });
    });
  }

  /* ── 4 ── keyboard extras ---------------------------------------------- */

  function bindKeys() {
    document.addEventListener('keydown', function (e) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;

      var t = e.target;
      if (t && t.nodeType === 1) {
        if (t.isContentEditable) return;
        if (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return;
      }

      var view = document.getElementById('view-quiz');
      if (!view || view.hidden) return;

      if (e.key === 'Enter') {
        /* Enter on a focused control belongs to that control. */
        if (t && t.closest && t.closest('button, a, [role="radio"]')) return;
        var submit = document.getElementById('btn-submit-quiz') ||
          document.getElementById('submit-btn');
        if (submit) {
          e.preventDefault();
          submit.click();
        }
      } else if (e.key === 'ArrowRight') {
        var next = document.getElementById('btn-next-q') ||
          document.getElementById('next-btn');
        if (next) {
          e.preventDefault();
          next.click();
        }
      }
    });
  }

  /* ── toolbar ----------------------------------------------------------- */

  function buildToolbar() {
    var topbar = document.querySelector('.quiz-topbar');
    if (!topbar || document.getElementById('quiz-display-tools')) return null;

    var wrap = document.createElement('div');
    wrap.className = 'quiz-display-tools';
    wrap.id = 'quiz-display-tools';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Reading options');

    wrap.innerHTML =
      '<button type="button" class="quiz-tool-btn" data-quiz-scale="-1" ' +
        'aria-label="Decrease question text size">A&minus;</button>' +
      '<span class="quiz-scale-value" data-quiz-scale-value aria-hidden="true">100%</span>' +
      '<button type="button" class="quiz-tool-btn" data-quiz-scale="1" ' +
        'aria-label="Increase question text size">A+</button>' +
      '<button type="button" class="quiz-tool-btn" data-quiz-trap ' +
        'aria-pressed="true" aria-label="Highlight trap words">Trap words</button>' +
      '<span class="sr-only" data-quiz-live role="status" aria-live="polite"></span>';

    topbar.appendChild(wrap);

    var live = wrap.querySelector('[data-quiz-live]');

    wrap.addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;

      if (btn.hasAttribute('data-quiz-trap')) {
        applyTrap(!trapOn);
        if (live) live.textContent = trapOn ? 'Trap words highlighted' : 'Trap words highlight off';
        return;
      }

      var dir = parseInt(btn.getAttribute('data-quiz-scale'), 10);
      if (dir) applyScale(scale + dir * SCALE_STEP, live);
    });

    return wrap;
  }

  /* ── boot -------------------------------------------------------------- */

  function init() {
    scale = readNum(SCALE_KEY, 1);
    applyScale(scale, null);

    var savedTrap = readNum(TRAP_KEY, 1);
    trapOn = savedTrap !== 0;
    document.documentElement.classList.toggle('trap-off', !trapOn);

    buildToolbar();
    applyTrap(trapOn);

    if (window.MutationObserver) {
      observer = new MutationObserver(run);
      observe();
    }

    bindKeys();
    enhance();
  }

  window.QuizUI = { enhance: run, setScale: applyScale };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
