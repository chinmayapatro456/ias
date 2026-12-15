/* ==========================================================================
   Math — model questions — Chinmaya Patro UPSC Study Desk
   The quiz half of /math/, under the formula sheet: a drill over the
   27,640-question SSC/RRB mathematics bank
   (data/model-math-index.js + data/model-math/ch*.js), drilled chapter by
   chapter as numeracy practice for CSAT Paper II.

   The bank is far too large to ship in one file, so it is split by chapter and
   a chapter file is fetched only when a set actually needs it — one <script>
   tag per chapter, cached for the session after that. Mixed sets load only the
   chapters that were ticked.

   Marking is CSAT's own (2.5 a question, one-third negative), available as a
   toggle: these are practice sets, not papers. Solutions are folded away by
   default and opened on demand, in the source's own words.

   Storage (additive; no existing key is touched): 'cp_model_state'.
   ========================================================================== */

(function () {
  'use strict';

  var INDEX = window.MODEL_MATH_INDEX || { chapters: [], total: 0 };
  var MARK = 2.5;
  var NEG = 0.83;
  /* A palette of 27,640 buttons would kill a phone, so one sitting is capped.
     Chapter files themselves are never truncated — only the set drawn from
     them is. */
  var SESSION_CAP = 500;
  var DATA_DIR = '../data/model-math/';
  var STAMP = '?v=20261215i';
  var STORE_KEY = 'cp_model_state';

  var state = {
    mode: 'chapter',
    chapter: null,
    picked: {},
    count: 20,
    order: 'random',
    negative: true,
    instant: false
  };

  var session = null;
  var lastReport = null;
  var reviewFilter = 'wrong';
  var timerId = null;
  var cache = {};    /* chapter id -> parsed chapter object */
  var pending = {};  /* chapter id -> in-flight promise */

  /* ---------------------------------------------------------------- utils */
  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function round2(n) {
    return Math.round(n * 100) / 100;
  }

  function formatDuration(totalSec) {
    var s = Math.max(0, Math.floor(totalSec || 0));
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var sec = s % 60;
    var pad = function (n) {
      return n < 10 ? '0' + n : String(n);
    };
    return h > 0 ? h + ':' + pad(m) + ':' + pad(sec) : pad(m) + ':' + pad(sec);
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  function toast(msg) {
    var el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.textContent = msg;
    document.body.appendChild(el);
    requestAnimationFrame(function () {
      el.classList.add('is-visible');
    });
    setTimeout(function () {
      el.classList.remove('is-visible');
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 300);
    }, 2600);
  }

  /* -------------------------------------------------------------- storage */
  function emptyState() {
    return { attempts: [], bookmarks: [], wrongRefs: [], chapterStats: {} };
  }

  function readState() {
    var base = emptyState();
    try {
      if (window.StudyStorage && window.StudyStorage.getModelState) {
        return window.StudyStorage.getModelState();
      }
      var raw = window.localStorage.getItem(STORE_KEY);
      if (!raw) return base;
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? Object.assign(base, parsed) : base;
    } catch (e) {
      return base;
    }
  }

  function saveState(next) {
    try {
      if (window.StudyStorage && window.StudyStorage.saveModelState) {
        window.StudyStorage.saveModelState(next);
      } else {
        window.localStorage.setItem(STORE_KEY, JSON.stringify(next));
      }
    } catch (e) {
      /* private mode: the session still works, it just is not remembered */
    }
  }

  /* ------------------------------------------------------------- chapters */
  function chapterById(id) {
    for (var i = 0; i < INDEX.chapters.length; i++) {
      if (INDEX.chapters[i].id === id) return INDEX.chapters[i];
    }
    return null;
  }

  /* One <script> per chapter, kept in the DOM and in `cache` afterwards. */
  function loadChapter(id) {
    var meta = chapterById(id);
    if (!meta) return Promise.reject(new Error('Unknown chapter: ' + id));
    if (cache[id]) return Promise.resolve(cache[id]);
    if (pending[id]) return pending[id];

    pending[id] = new Promise(function (resolve, reject) {
      var tag = document.createElement('script');
      tag.src = DATA_DIR + meta.file + STAMP;
      tag.async = true;
      tag.onload = function () {
        var data = window[meta.global];
        if (!data || !data.questions || !data.questions.length) {
          delete pending[id];
          reject(new Error('Chapter ' + meta.name + ' came back empty.'));
          return;
        }
        data.questions.forEach(function (q) {
          q.id = meta.id + '-' + q.n;
          q.chapterId = meta.id;
          q.chapterName = meta.name;
        });
        cache[id] = data;
        resolve(data);
      };
      tag.onerror = function () {
        delete pending[id];
        reject(new Error('Could not load ' + meta.name + '. Check the connection and try again.'));
      };
      document.head.appendChild(tag);
    });

    return pending[id];
  }

  function pickedChapters() {
    return Object.keys(state.picked).filter(function (id) {
      return state.picked[id];
    });
  }

  function poolSize() {
    if (state.mode === 'chapter') {
      var meta = chapterById(state.chapter);
      return meta ? meta.count : 0;
    }
    return pickedChapters().reduce(function (sum, id) {
      var m = chapterById(id);
      return sum + (m ? m.count : 0);
    }, 0);
  }

  function wantedCount() {
    if (state.count === 'all') return SESSION_CAP;
    return Math.min(Number(state.count) || 20, SESSION_CAP);
  }

  function sourceOrder(a, b) {
    var an = chapterById(a.chapterId), bn = chapterById(b.chapterId);
    var ac = an ? an.n : 0, bc = bn ? bn.n : 0;
    if (ac !== bc) return ac - bc;
    return a.n - b.n;
  }

  function finalisePool(pool) {
    var ordered = state.order === 'source' ? pool.slice().sort(sourceOrder) : shuffle(pool);
    return ordered.slice(0, Math.min(wantedCount(), ordered.length));
  }

  /* Resolves with the questions for the current choice. */
  function buildPool() {
    if (state.mode === 'chapter') {
      return loadChapter(state.chapter).then(function (data) {
        return finalisePool(data.questions);
      });
    }

    var ids = pickedChapters();
    if (!ids.length) return Promise.resolve([]);

    return Promise.all(ids.map(loadChapter)).then(function (list) {
      var want = wantedCount();
      /* Spread the set evenly over the ticked chapters, then shuffle the lot
         so no chapter arrives in a block. */
      var per = Math.ceil(want / list.length);
      var pool = [];
      list.forEach(function (data) {
        pool = pool.concat(shuffle(data.questions).slice(0, per));
      });
      return finalisePool(pool);
    });
  }

  /* --------------------------------------------------------------- lobby */
  function populateChapterSelect() {
    var sel = $('mm-chapter');
    if (!sel) return;

    var byUnit = {};
    var unitOrder = [];
    INDEX.chapters.forEach(function (c) {
      if (!byUnit[c.unit]) {
        byUnit[c.unit] = [];
        unitOrder.push(c.unit);
      }
      byUnit[c.unit].push(c);
    });

    sel.innerHTML = unitOrder
      .map(function (unit) {
        return (
          '<optgroup label="' + escapeHtml(unit) + '">' +
          byUnit[unit]
            .map(function (c) {
              return (
                '<option value="' + c.id + '">' + escapeHtml(c.name) + ' · ' + c.count + ' Qs</option>'
              );
            })
            .join('') +
          '</optgroup>'
        );
      })
      .join('');

    state.chapter = sel.value || (INDEX.chapters[0] && INDEX.chapters[0].id);
  }

  function renderChapterChips() {
    var box = $('mm-chapter-chips');
    if (!box) return;
    box.innerHTML = INDEX.chapters
      .map(function (c) {
        var on = Boolean(state.picked[c.id]);
        return (
          '<button type="button" class="chapter-chip" data-chapter="' + c.id + '" ' +
          'aria-pressed="' + on + '">' +
          escapeHtml(c.name) +
          '<span class="chip-count">' + c.count + '</span>' +
          '</button>'
        );
      })
      .join('');
  }

  function setLoading(isLoading, msg) {
    var loader = $('mm-loader');
    var loaderText = $('mm-loader-text');
    if (loader) loader.hidden = !isLoading;
    if (loaderText && msg) loaderText.textContent = msg;
    var startBtn = $('mm-start');
    if (startBtn) {
      startBtn.disabled = isLoading;
      startBtn.textContent = isLoading ? 'Loading…' : 'Start practice';
    }
    var match = $('mm-match-count');
    if (match && isLoading) match.textContent = msg || 'Loading…';
  }

  function syncModeFields() {
    var isChapter = state.mode === 'chapter';
    var chapterField = document.querySelector('[data-field="chapter"]');
    var chipsField = document.querySelector('[data-field="chapters"]');
    if (chapterField) chapterField.hidden = !isChapter;
    if (chipsField) chipsField.hidden = isChapter;

    var desc = $('mm-mode-desc');
    if (desc) {
      desc.textContent = isChapter
        ? 'One chapter at a time, straight out of the bank in the order you choose. The chapter file is fetched when you start, so the first set from a chapter takes a moment on a slow connection.'
        : 'Tick the chapters you want and the set is spread evenly across them — useful when you want percentages and profit-loss in the same sitting. Only the ticked chapters are fetched.';
    }

    var size = poolSize();
    var want = Math.min(wantedCount(), size);
    var match = $('mm-match-count');
    if (match) {
      match.textContent = size
        ? want + ' of ' + size.toLocaleString('en-IN') + ' questions · no time limit'
        : 'Tick at least one chapter';
    }
    var startBtn = $('mm-start');
    if (startBtn) startBtn.disabled = !size;
  }

  function renderLobbyWidgets() {
    var st = readState();

    var accEl = $('mm-chapter-accuracy');
    if (accEl) {
      var entries = Object.keys(st.chapterStats || {}).map(function (id) {
        var s = st.chapterStats[id] || {};
        var attempted = s.attempted || 0;
        var pct = attempted ? Math.round(((s.correct || 0) / attempted) * 100) : 0;
        return {
          name: s.name || (chapterById(id) ? chapterById(id).name : id),
          correct: s.correct || 0,
          attempted: attempted,
          pct: pct
        };
      });
      entries = entries.filter(function (e) {
        return e.attempted > 0;
      });
      entries.sort(function (a, b) {
        return b.attempted - a.attempted;
      });
      accEl.innerHTML = entries.length
        ? entries
            .slice(0, 8)
            .map(function (e) {
              return (
                '<div class="accuracy-row">' +
                '<span>' + escapeHtml(e.name) + '</span>' +
                '<span class="tag">' + e.correct + '/' + e.attempted + ' (' + e.pct + '%)</span>' +
                '</div>'
              );
            })
            .join('')
        : '<p class="muted">Finish a chapter drill to see per-chapter accuracy here.</p>';
    }

    var attEl = $('mm-attempts');
    if (attEl) {
      var list = (st.attempts || []).slice(0, 6);
      attEl.innerHTML = list.length
        ? list
            .map(function (a) {
              var dateStr = a.date
                ? new Date(a.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
                : '';
              return (
                '<div class="attempt-row">' +
                '<span><strong>' + escapeHtml(a.label) + '</strong> · ' + escapeHtml(dateStr) + '</span>' +
                '<span class="tag tag--accent">' + a.correct + '/' + a.total + '</span>' +
                '</div>'
              );
            })
            .join('')
        : '<p class="muted">No saved attempts yet.</p>';
    }

    var attemptBadge = $('mm-attempt-badge');
    if (attemptBadge) {
      var n = (st.attempts || []).length;
      attemptBadge.textContent = n + (n === 1 ? ' attempt' : ' attempts');
    }

    ['mm-retry-wrong', 'mm-retry-wrong-2'].forEach(function (id) {
      var b = $(id);
      if (b) b.disabled = !(st.wrongRefs || []).length;
    });
    var bmBtn = $('mm-practise-bookmarks');
    if (bmBtn) bmBtn.disabled = !(st.bookmarks || []).length;
  }

  function updateHeaderBadges() {
    var total = $('mm-total-badge');
    if (total) total.textContent = Number(INDEX.total || 0).toLocaleString('en-IN') + ' questions';
    var chapters = $('mm-chapter-badge');
    if (chapters) chapters.textContent = INDEX.chapters.length + ' chapters';
  }

  /* ----------------------------------------------------------- quiz view */
  function showView(which) {
    ['view-lobby', 'view-quiz', 'view-results'].forEach(function (id) {
      var el = $(id);
      if (el) el.hidden = id !== which;
    });
    /* The formula search is sticky and would cover the question; the sheet is
       not on screen while a set is running, so its controls step aside. */
    document.body.classList.toggle('is-quizzing', which !== 'view-lobby');

    var target =
      which === 'view-quiz'
        ? document.querySelector('.quiz-topbar')
        : which === 'view-results'
        ? document.querySelector('.results-header')
        : $('mm-mode-tabs');
    if (target) target.scrollIntoView({ block: 'start', behavior: 'auto' });
  }

  function startQuiz(questions, label) {
    if (!questions || !questions.length) {
      toast('No questions match that choice.');
      return;
    }
    session = {
      label: label,
      questions: questions,
      answers: {},
      flagged: {},
      openSolutions: {},
      index: 0,
      negative: state.negative,
      instant: state.instant,
      elapsedSec: 0
    };

    var modeEl = $('mm-mode-label');
    if (modeEl) modeEl.textContent = label;

    showView('view-quiz');
    startTimer();
    renderQuestion();
  }

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function startTimer() {
    stopTimer();
    var timerEl = $('mm-timer');
    function paint() {
      if (!timerEl || !session) return;
      timerEl.textContent = formatDuration(session.elapsedSec);
    }
    paint();
    timerId = setInterval(function () {
      if (!session) return;
      session.elapsedSec += 1;
      paint();
    }, 1000);
  }

  /* The source's working comes with step headings on their own lines; set them
     apart so a long solution can be scanned. */
  var STEP_HEADS = /^(Shortcut Trick|Alternate Method|Alternative Method|Additional Information|Direct Method|Solution|Given|Formula Used|Calculation)\s*:?\s*$/;

  function solutionHtml(text) {
    if (!text) return '<p class="muted">No working in the source for this one.</p>';
    return text
      .split('\n')
      .map(function (line) {
        if (STEP_HEADS.test(line.trim())) {
          return '<span class="sol-step">' + escapeHtml(line.trim()) + '</span>';
        }
        return escapeHtml(line);
      })
      .join('\n');
  }

  function figureHtml(q) {
    if (!q.images || !q.images.length) return '';
    return q.images
      .map(function (url) {
        return (
          '<a class="q-figure-link" href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer">' +
          '<img src="' + escapeHtml(url) + '" alt="Diagram for this question, from the source" ' +
          'loading="lazy" decoding="async" referrerpolicy="no-referrer">' +
          '</a>'
        );
      })
      .join('');
  }

  function renderQuestion() {
    if (!session) return;
    var q = session.questions[session.index];
    var total = session.questions.length;

    var progEl = $('mm-progress-text');
    if (progEl) progEl.textContent = 'Question ' + (session.index + 1) + ' of ' + total;

    var barEl = document.querySelector('[data-quiz-progress]');
    if (barEl) barEl.style.width = Math.round(((session.index + 1) / total) * 100) + '%';

    var metaEl = $('mm-q-meta');
    if (metaEl) {
      metaEl.innerHTML =
        '<span class="tag tag--accent">' + escapeHtml(q.chapterName || '') + '</span>' +
        '<span class="tag tag--sky tag--source">' + escapeHtml(q.exam || '') +
        (q.when ? ' · ' + escapeHtml(q.when) : '') + '</span>' +
        '<span class="tag">' + escapeHtml(q.level || 'Medium') + '</span>';
    }

    var figEl = $('mm-q-figure');
    if (figEl) {
      var fig = figureHtml(q);
      figEl.hidden = !fig;
      figEl.innerHTML = fig;
    }

    var stemEl = $('mm-q-stem');
    if (stemEl) stemEl.textContent = q.stem;

    var chosen = session.answers[q.id];
    var optsEl = $('mm-q-options');
    if (optsEl) {
      optsEl.innerHTML = q.options
        .map(function (text, i) {
          var key = 'abcd'[i];
          var cls = 'option-btn';
          if (chosen === key) cls += ' is-selected';
          if (session.instant && chosen) {
            if (q.answer && key === q.answer) cls += ' is-correct';
            else if (key === chosen && q.answer && key !== q.answer) cls += ' is-wrong';
          }
          return (
            '<button type="button" class="' + cls + '" data-key="' + key + '" role="radio" aria-checked="' +
            (chosen === key) + '">' +
            '<span class="option-key">' + key.toUpperCase() + '</span>' +
            '<span class="option-text">' + escapeHtml(text) + '</span>' +
            '</button>'
          );
        })
        .join('');
    }

    var fbEl = $('mm-q-feedback');
    if (fbEl) {
      if (session.instant && chosen && q.answer) {
        var keyText = '(' + q.answer.toUpperCase() + ')' + (q.answerText ? ' ' + q.answerText : '');
        fbEl.hidden = false;
        fbEl.className = 'q-feedback ' + (chosen === q.answer ? 'is-correct' : 'is-wrong');
        fbEl.textContent =
          chosen === q.answer
            ? 'Correct — ' + keyText + '. Open the solution if the route matters.'
            : 'Key: ' + keyText + '. Open the solution to see the working.';
      } else {
        fbEl.hidden = true;
        fbEl.textContent = '';
        fbEl.className = 'q-feedback';
      }
    }

    /* Folded solution */
    var solPanel = $('mm-q-solution');
    var solToggle = $('mm-q-solution-toggle');
    var open = Boolean(session.openSolutions[q.id]);
    if (solPanel) solPanel.hidden = !open;
    if (solToggle) {
      solToggle.setAttribute('aria-expanded', String(open));
      solToggle.textContent = open ? 'Hide solution' : 'Show solution (S)';
    }
    if (open) {
      var keyTag = $('mm-q-solution-key');
      if (keyTag) {
        keyTag.textContent = q.answer
          ? 'Key (' + q.answer.toUpperCase() + ')' + (q.answerText ? ' · ' + q.answerText : '')
          : 'No key in the source';
      }
      var body = $('mm-q-solution-body');
      if (body) body.innerHTML = solutionHtml(q.solution);
    }

    var flagBtn = $('mm-flag');
    if (flagBtn) {
      var flagged = Boolean(session.flagged[q.id]);
      flagBtn.classList.toggle('is-flagged-on', flagged);
      flagBtn.setAttribute('aria-pressed', String(flagged));
      flagBtn.textContent = flagged ? '⚑ Flagged' : '⚑ Flag for review';
    }

    var st = readState();
    var bmBtn = $('mm-bookmark');
    if (bmBtn) {
      var bm = (st.bookmarks || []).indexOf(q.id) !== -1;
      bmBtn.classList.toggle('is-bm-on', bm);
      bmBtn.setAttribute('aria-pressed', String(bm));
      bmBtn.textContent = bm ? '★ Bookmarked' : '☆ Bookmark';
    }

    var prevBtn = $('mm-prev');
    if (prevBtn) prevBtn.disabled = session.index === 0;
    var nextBtn = $('mm-next');
    if (nextBtn) nextBtn.textContent = session.index === total - 1 ? 'Finish & review →' : 'Next (N) →';

    renderPalette();
  }

  function renderPalette() {
    if (!session) return;
    var grid = $('mm-palette');
    var sumEl = $('mm-palette-summary');
    var answered = Object.keys(session.answers).length;
    if (sumEl) sumEl.textContent = answered + ' / ' + session.questions.length + ' answered';
    if (!grid) return;

    grid.innerHTML = session.questions
      .map(function (q, idx) {
        var cls = ['palette-btn'];
        if (session.answers[q.id]) cls.push('is-answered');
        if (session.flagged[q.id]) cls.push('is-flagged');
        if (idx === session.index) cls.push('is-current');
        return (
          '<button type="button" class="' + cls.join(' ') + '" data-jump="' + idx + '" ' +
          'aria-label="Go to question ' + (idx + 1) + '">' + (idx + 1) + '</button>'
        );
      })
      .join('');
  }

  function selectAnswer(key) {
    if (!session) return;
    var q = session.questions[session.index];
    if ('abcd'.indexOf(key) === -1) return;
    if (!q.options['abcd'.indexOf(key)]) return;
    session.answers[q.id] = key;
    renderQuestion();
  }

  function toggleSolution(force) {
    if (!session) return;
    var q = session.questions[session.index];
    var next = typeof force === 'boolean' ? force : !session.openSolutions[q.id];
    if (next) session.openSolutions[q.id] = true;
    else delete session.openSolutions[q.id];
    renderQuestion();
    if (next) {
      var panel = $('mm-q-solution');
      if (panel && panel.scrollIntoView) panel.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    }
  }

  function go(delta) {
    if (!session) return;
    var next = session.index + delta;
    if (next < 0) return;
    if (next >= session.questions.length) {
      submitQuiz();
      return;
    }
    session.index = next;
    renderQuestion();
  }

  /* ------------------------------------------------------------- scoring */
  function submitQuiz() {
    if (!session) return;
    stopTimer();

    var correct = 0;
    var wrong = 0;
    var skipped = 0;
    var chapterMap = {};
    var reviewItems = [];
    var wrongRefs = [];

    session.questions.forEach(function (q) {
      var userAns = session.answers[q.id] || null;
      var cid = q.chapterId || 'unknown';
      if (!chapterMap[cid]) {
        chapterMap[cid] = { name: q.chapterName || cid, correct: 0, wrong: 0, total: 0 };
      }
      chapterMap[cid].total += 1;

      if (!userAns) {
        skipped += 1;
        reviewItems.push({ q: q, userAns: null, outcome: 'skipped' });
        return;
      }
      if (userAns === q.answer) {
        correct += 1;
        chapterMap[cid].correct += 1;
        reviewItems.push({ q: q, userAns: userAns, outcome: 'correct' });
      } else {
        wrong += 1;
        chapterMap[cid].wrong += 1;
        wrongRefs.push(q.id);
        reviewItems.push({ q: q, userAns: userAns, outcome: 'wrong' });
      }
    });

    var attempted = correct + wrong;
    var maxScore = round2(session.questions.length * MARK);
    var score = round2(correct * MARK - (session.negative ? wrong * NEG : 0));
    var accuracy = attempted ? Math.round((correct / attempted) * 100) : 0;

    lastReport = {
      label: session.label,
      score: score,
      maxScore: maxScore,
      correct: correct,
      wrong: wrong,
      skipped: skipped,
      total: session.questions.length,
      accuracy: accuracy,
      negative: session.negative,
      elapsedSec: session.elapsedSec,
      avgSec: session.questions.length ? Math.round(session.elapsedSec / session.questions.length) : 0,
      chapterMap: chapterMap,
      reviewItems: reviewItems
    };

    var st = readState();
    st.attempts = [
      {
        date: new Date().toISOString(),
        label: lastReport.label,
        correct: correct,
        total: lastReport.total,
        score: score,
        maxScore: maxScore
      }
    ]
      .concat(st.attempts || [])
      .slice(0, 20);

    Object.keys(chapterMap).forEach(function (cid) {
      var prev = st.chapterStats[cid] || { correct: 0, attempted: 0, name: chapterMap[cid].name };
      st.chapterStats[cid] = {
        name: chapterMap[cid].name,
        correct: (prev.correct || 0) + chapterMap[cid].correct,
        attempted: (prev.attempted || 0) + chapterMap[cid].correct + chapterMap[cid].wrong
      };
    });

    var mergedWrong = (st.wrongRefs || []).filter(function (ref) {
      return wrongRefs.indexOf(ref) === -1;
    });
    st.wrongRefs = mergedWrong.concat(wrongRefs).slice(0, 400);
    saveState(st);

    reviewFilter = 'wrong';
    document.querySelectorAll('[data-review]').forEach(function (chip) {
      var on = chip.getAttribute('data-review') === 'wrong';
      chip.classList.toggle('is-active', on);
      chip.setAttribute('aria-pressed', String(on));
    });

    renderResults();
    showView('view-results');
    renderLobbyWidgets();
  }

  function renderResults() {
    if (!lastReport) return;
    var r = lastReport;

    var titleEl = $('mm-results-title');
    if (titleEl) titleEl.textContent = r.label;

    var scoreEl = $('mm-score');
    if (scoreEl) {
      var reduce =
        window.StudyMotion && typeof window.StudyMotion.prefersReducedMotion === 'function'
          ? window.StudyMotion.prefersReducedMotion()
          : false;
      var radius = 58;
      var circumference = 2 * Math.PI * radius;
      var frac = Math.max(0, Math.min(1, r.accuracy / 100));
      var offset = circumference * (1 - frac);
      scoreEl.innerHTML =
        '<div class="score-ring" aria-hidden="true">' +
        '<svg viewBox="0 0 132 132">' +
        '<circle class="score-ring-track" cx="66" cy="66" r="' + radius + '"></circle>' +
        '<circle class="score-ring-fill' + (reduce ? ' is-set' : '') + '" cx="66" cy="66" r="' + radius + '" ' +
        'stroke-dasharray="' + circumference.toFixed(1) + '" ' +
        'stroke-dashoffset="' + (reduce ? offset : circumference).toFixed(1) + '" ' +
        'data-offset="' + offset.toFixed(1) + '"></circle>' +
        '</svg>' +
        '<span class="score-ring-value">' + r.accuracy + '%</span>' +
        '</div>' +
        '<div class="score-copy">' +
        '<p class="eyebrow">Accuracy on attempted questions</p>' +
        '<p class="score-figure"><strong>' + r.score + '</strong> / ' + r.maxScore + ' marks' +
        (r.negative ? '' : ' · no negative marking') + '</p>' +
        '<p class="score-sub">' + r.correct + ' correct · ' + r.wrong + ' wrong · ' + r.skipped +
        ' skipped of ' + r.total + ' · CSAT marking +2.5 / −0.83</p>' +
        '</div>';

      if (!reduce) {
        requestAnimationFrame(function () {
          var fill = scoreEl.querySelector('.score-ring-fill');
          if (fill) fill.style.strokeDashoffset = fill.getAttribute('data-offset');
        });
      }
    }

    var kpisEl = $('mm-kpis');
    if (kpisEl) {
      kpisEl.innerHTML =
        '<article class="card kpi-card">' +
        '<span class="kpi-label">Marks</span>' +
        '<span class="kpi-value">' + r.score + ' / ' + r.maxScore + '</span>' +
        '<span class="kpi-sub">' + r.correct + ' right · ' + r.wrong + ' wrong</span>' +
        '</article>' +
        '<article class="card kpi-card">' +
        '<span class="kpi-label">Accuracy</span>' +
        '<span class="kpi-value">' + r.accuracy + '%</span>' +
        '<span class="kpi-sub">On the ' + (r.correct + r.wrong) + ' you attempted</span>' +
        '</article>' +
        '<article class="card kpi-card">' +
        '<span class="kpi-label">Time / question</span>' +
        '<span class="kpi-value">' + r.avgSec + 's</span>' +
        '<span class="kpi-sub">Total time ' + formatDuration(r.elapsedSec) + '</span>' +
        '</article>' +
        '<article class="card kpi-card">' +
        '<span class="kpi-label">Skipped</span>' +
        '<span class="kpi-value">' + r.skipped + '</span>' +
        '<span class="kpi-sub">No mark either way</span>' +
        '</article>';
    }

    var chartEl = $('mm-chapter-chart');
    if (chartEl) {
      var reduceMotion =
        window.StudyMotion && typeof window.StudyMotion.prefersReducedMotion === 'function'
          ? window.StudyMotion.prefersReducedMotion()
          : false;
      var ids = Object.keys(r.chapterMap);
      chartEl.innerHTML = ids.length
        ? ids
            .map(function (cid) {
              var d = r.chapterMap[cid];
              var scored = d.correct + d.wrong;
              var pct = scored ? Math.round((d.correct / scored) * 100) : 0;
              return (
                '<div class="subject-bar-row">' +
                '<div class="subject-bar-head">' +
                '<strong>' + escapeHtml(d.name) + '</strong>' +
                '<span class="muted">' + d.correct + '/' + scored + ' (' + pct + '%)</span>' +
                '</div>' +
                '<div class="subject-bar-track">' +
                '<div class="subject-bar-fill' + (reduceMotion ? '' : ' is-entering') + '" style="width:' + pct + '%"></div>' +
                '</div>' +
                '</div>'
              );
            })
            .join('')
        : '<p class="muted">No chapter breakdown for this session.</p>';

      if (!reduceMotion) {
        requestAnimationFrame(function () {
          chartEl.querySelectorAll('.subject-bar-fill.is-entering').forEach(function (bar) {
            bar.classList.remove('is-entering');
          });
        });
      }
    }

    renderReviewList();
  }

  function renderReviewList() {
    if (!lastReport) return;
    var listEl = $('mm-review-list');
    if (!listEl) return;

    var items = lastReport.reviewItems.filter(function (item) {
      if (reviewFilter === 'wrong') return item.outcome === 'wrong' || item.outcome === 'skipped';
      return true;
    });

    if (!items.length) {
      listEl.innerHTML = '<p class="muted">Nothing in this filter — clean sheet.</p>';
      return;
    }

    listEl.innerHTML = items
      .map(function (item) {
        var q = item.q;
        var badge =
          item.outcome === 'correct'
            ? '<span class="tag tag--success">Correct</span>'
            : item.outcome === 'wrong'
            ? '<span class="tag tag--danger">Wrong</span>'
            : '<span class="tag">Skipped</span>';

        var optsHtml = q.options
          .map(function (text, i) {
            var key = 'abcd'[i];
            var cls = 'review-opt';
            if (key === q.answer) cls += ' is-right-key';
            else if (key === item.userAns && item.outcome === 'wrong') cls += ' is-user-wrong';
            return (
              '<li class="' + cls + '"><strong>' + key.toUpperCase() + '.</strong> ' +
              escapeHtml(text) + '</li>'
            );
          })
          .join('');

        return (
          '<article class="card review-card is-' + item.outcome + '">' +
          '<div class="q-meta-row">' + badge +
          '<span class="tag tag--accent">' + escapeHtml(q.chapterName || '') + '</span>' +
          '<span class="tag tag--sky tag--source">' + escapeHtml(q.exam || '') +
          (q.when ? ' · ' + escapeHtml(q.when) : '') + '</span>' +
          '</div>' +
          (q.images && q.images.length ? '<div class="review-figure">' + figureHtml(q) + '</div>' : '') +
          '<p class="q-stem" style="margin-top:0.75rem">' + escapeHtml(q.stem) + '</p>' +
          '<ul class="review-options">' + optsHtml + '</ul>' +
          '<details class="review-solution">' +
          '<summary>Solution — key (' + (q.answer ? q.answer.toUpperCase() : '—') + ')' +
          (q.answerText ? ' · ' + escapeHtml(q.answerText) : '') + '</summary>' +
          '<div class="review-solution-body">' + solutionHtml(q.solution) + '</div>' +
          '</details>' +
          '</article>'
        );
      })
      .join('');
  }

  /* Practise a saved set of question refs ("ch01-123") — wrong answers or
     bookmarks — by fetching only the chapters they live in. */
  function practiseFromRefs(refs, label) {
    if (!refs || !refs.length) {
      toast('Nothing saved there yet.');
      return;
    }
    var wanted = {};
    var byChapter = {};
    refs.forEach(function (ref) {
      wanted[ref] = true;
      var cid = String(ref).split('-')[0];
      byChapter[cid] = true;
    });

    setLoading(true, 'Loading saved questions…');
    Promise.all(
      Object.keys(byChapter).map(function (cid) {
        return loadChapter(cid).catch(function () {
          return null;
        });
      })
    )
      .then(function () {
        setLoading(false);
        var pool = [];
        Object.keys(byChapter).forEach(function (cid) {
          var data = cache[cid];
          if (!data) return;
          data.questions.forEach(function (q) {
            if (wanted[q.id]) pool.push(q);
          });
        });
        if (!pool.length) {
          toast('Those questions are no longer in the bank.');
          return;
        }
        var capped = shuffle(pool).slice(0, SESSION_CAP);
        startQuiz(capped, label + ' · ' + capped.length + ' Qs');
      })
      .catch(function (err) {
        setLoading(false);
        toast(err && err.message ? err.message : 'Could not load those questions.');
      });
  }

  /* -------------------------------------------------------------- wiring */
  function init() {
    if (!INDEX.chapters.length) {
      var card = document.querySelector('.setup-card');
      if (card) {
        card.innerHTML =
          '<div class="empty-state"><h3>Chapter index not loaded</h3>' +
          '<p>Add <code>data/model-math-index.js</code> and reload this page.</p></div>';
      }
      return;
    }

    updateHeaderBadges();
    populateChapterSelect();
    /* A mixed set with one chapter ticked is just a chapter drill, so start
       with the first three ticked and the rest available. */
    INDEX.chapters.slice(0, 3).forEach(function (c) {
      state.picked[c.id] = true;
    });
    renderChapterChips();
    syncModeFields();
    renderLobbyWidgets();

    /* The formula search is sticky; it should stop being sticky once the sheet
       it filters has gone off the top of the screen, or it would float over the
       quiz lobby. */
    var sheet = document.querySelector('section[aria-label="The formula sheet"]');
    if (sheet && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var past = !entry.isIntersecting && entry.boundingClientRect.top < 0;
          document.body.classList.toggle('is-past-sheet', past);
        });
      }).observe(sheet);
    }

    document.querySelectorAll('#mm-mode-tabs [data-mode]').forEach(function (tab) {
      tab.addEventListener('click', function () {
        state.mode = tab.getAttribute('data-mode') === 'mixed' ? 'mixed' : 'chapter';
        document.querySelectorAll('#mm-mode-tabs [data-mode]').forEach(function (t) {
          t.setAttribute('aria-selected', String(t === tab));
        });
        syncModeFields();
      });
    });

    var chapterSel = $('mm-chapter');
    if (chapterSel) {
      chapterSel.addEventListener('change', function () {
        state.chapter = chapterSel.value;
        syncModeFields();
      });
    }

    var chipsEl = $('mm-chapter-chips');
    if (chipsEl) {
      chipsEl.addEventListener('click', function (e) {
        var chip = e.target.closest('[data-chapter]');
        if (!chip) return;
        var id = chip.getAttribute('data-chapter');
        state.picked[id] = !state.picked[id];
        chip.setAttribute('aria-pressed', String(Boolean(state.picked[id])));
        syncModeFields();
      });
    }

    ['mm-chips-all', 'mm-chips-none'].forEach(function (id) {
      var btn = $(id);
      if (!btn) return;
      btn.addEventListener('click', function () {
        var on = id === 'mm-chips-all';
        INDEX.chapters.forEach(function (c) {
          state.picked[c.id] = on;
        });
        renderChapterChips();
        syncModeFields();
      });
    });

    var countSel = $('mm-count');
    if (countSel) {
      countSel.addEventListener('change', function () {
        state.count = countSel.value === 'all' ? 'all' : Number(countSel.value);
        syncModeFields();
      });
    }

    var orderSel = $('mm-order');
    if (orderSel) {
      orderSel.addEventListener('change', function () {
        state.order = orderSel.value === 'source' ? 'source' : 'random';
      });
    }

    var negBox = $('mm-neg-marking');
    if (negBox) {
      negBox.addEventListener('change', function () {
        state.negative = negBox.checked;
      });
      state.negative = negBox.checked;
    }

    var instantBox = $('mm-instant');
    if (instantBox) {
      instantBox.addEventListener('change', function () {
        state.instant = instantBox.checked;
      });
      state.instant = instantBox.checked;
    }

    var startBtn = $('mm-start');
    if (startBtn) {
      startBtn.addEventListener('click', function () {
        if (!poolSize()) {
          toast('Pick a chapter first.');
          return;
        }
        setLoading(true, 'Loading the chapter…');
        buildPool()
          .then(function (pool) {
            setLoading(false);
            if (!pool.length) {
              toast('No questions in that choice.');
              return;
            }
            var label =
              state.mode === 'chapter'
                ? (chapterById(state.chapter) || { name: 'Chapter' }).name + ' · ' + pool.length + ' Qs'
                : 'Mixed · ' + pickedChapters().length + ' chapters · ' + pool.length + ' Qs';
            startQuiz(pool, label);
          })
          .catch(function (err) {
            setLoading(false);
            toast(err && err.message ? err.message : 'Could not load that chapter.');
          });
      });
    }

    var optsEl = $('mm-q-options');
    if (optsEl) {
      optsEl.addEventListener('click', function (e) {
        var btn = e.target.closest('.option-btn');
        if (btn) selectAnswer(btn.getAttribute('data-key'));
      });
    }

    var paletteEl = $('mm-palette');
    if (paletteEl) {
      paletteEl.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-jump]');
        if (!btn || !session) return;
        session.index = Number(btn.getAttribute('data-jump'));
        renderQuestion();
      });
    }

    var clearBtn = $('mm-clear-choice');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        if (!session) return;
        var q = session.questions[session.index];
        delete session.answers[q.id];
        renderQuestion();
      });
    }

    var solBtn = $('mm-q-solution-toggle');
    if (solBtn) {
      solBtn.addEventListener('click', function () {
        toggleSolution();
      });
    }

    var flagBtn = $('mm-flag');
    if (flagBtn) {
      flagBtn.addEventListener('click', function () {
        if (!session) return;
        var q = session.questions[session.index];
        if (session.flagged[q.id]) delete session.flagged[q.id];
        else session.flagged[q.id] = true;
        renderQuestion();
      });
    }

    var bmBtn = $('mm-bookmark');
    if (bmBtn) {
      bmBtn.addEventListener('click', function () {
        if (!session) return;
        var q = session.questions[session.index];
        var st = readState();
        var idx = (st.bookmarks || []).indexOf(q.id);
        if (idx === -1) st.bookmarks.push(q.id);
        else st.bookmarks.splice(idx, 1);
        saveState(st);
        renderQuestion();
      });
    }

    var prevBtn = $('mm-prev');
    if (prevBtn) prevBtn.addEventListener('click', function () { go(-1); });
    var nextBtn = $('mm-next');
    if (nextBtn) nextBtn.addEventListener('click', function () { go(1); });

    var submitBtn = $('mm-submit');
    if (submitBtn) {
      submitBtn.addEventListener('click', function () {
        if (!session) return;
        var left = session.questions.length - Object.keys(session.answers).length;
        if (left > 0 && !window.confirm(left + ' question(s) are still unanswered. Submit anyway?')) return;
        submitQuiz();
      });
    }

    var exitBtn = $('mm-exit');
    if (exitBtn) {
      exitBtn.addEventListener('click', function () {
        if (!window.confirm('Leave this set? Your answers in it are not saved.')) return;
        stopTimer();
        session = null;
        showView('view-lobby');
      });
    }

    var backBtn = $('mm-back');
    if (backBtn) {
      backBtn.addEventListener('click', function () {
        showView('view-lobby');
        renderLobbyWidgets();
      });
    }

    ['mm-retry-wrong', 'mm-retry-wrong-2'].forEach(function (id) {
      var b = $(id);
      if (!b) return;
      b.addEventListener('click', function () {
        practiseFromRefs(readState().wrongRefs || [], 'Wrong answers');
      });
    });

    var bmPractice = $('mm-practise-bookmarks');
    if (bmPractice) {
      bmPractice.addEventListener('click', function () {
        practiseFromRefs(readState().bookmarks || [], 'Bookmarked');
      });
    }

    var clearProgress = $('mm-clear');
    if (clearProgress) {
      clearProgress.addEventListener('click', function () {
        if (!window.confirm('Clear all model-question attempts, bookmarks and wrong-answer history on this browser?')) return;
        saveState(emptyState());
        renderLobbyWidgets();
        toast('Model-question progress cleared.');
      });
    }

    document.querySelectorAll('[data-review]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        reviewFilter = chip.getAttribute('data-review') || 'wrong';
        document.querySelectorAll('[data-review]').forEach(function (c) {
          var on = c === chip;
          c.classList.toggle('is-active', on);
          c.setAttribute('aria-pressed', String(on));
        });
        renderReviewList();
      });
    });

    document.addEventListener('keydown', function (e) {
      if (!session || $('view-quiz').hidden) return;
      if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var k = e.key.toLowerCase();
      if ('abcd'.indexOf(k) !== -1) {
        selectAnswer(k);
        e.preventDefault();
      } else if (k === 'n' || k === 'arrowright') {
        go(1);
        e.preventDefault();
      } else if (k === 'p' || k === 'arrowleft') {
        go(-1);
        e.preventDefault();
      } else if (k === 's') {
        toggleSolution();
        e.preventDefault();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
