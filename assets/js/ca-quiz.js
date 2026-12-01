/* ==========================================================================
   Current Affairs Quiz — Chinmaya Patro UPSC Study Desk
   Drishti IAS Monthly Editorial Quiz (May–October 2026) as data/ca-quiz-data.js:
   one paper per month, or a random drill across every month.

   Marking follows UPSC Prelims GS Paper I: +2 for a correct answer, −0.66 for a
   wrong one, 0 for a skip. Nothing is timed — you sit a month at your own pace
   and the clock only counts up so the review can show the time you took.

   Explanations are not part of the dataset: a question carries its key only.

   Storage (its own key; no existing key is touched): 'cp_ca_quiz_state'.
   ========================================================================== */

(function () {
  'use strict';

  var DATA = window.CA_QUIZ_DATA || { months: [], questions: [] };
  var MARK = 2;
  var NEG = 0.66;
  var STORAGE_KEY = 'cp_ca_quiz_state';

  var MONTH_LABEL = {};
  var MONTH_SHORT = {};
  (DATA.months || []).forEach(function (m) {
    MONTH_LABEL[m.key] = m.label;
    MONTH_SHORT[m.key] = m.short;
  });

  var state = {
    mode: 'month',
    month: null,
    count: 20,
    negative: true,
    instant: false
  };

  var session = null;
  var lastReport = null;
  var reviewFilter = 'wrong';
  var timerId = null;

  /* ---------------------------------------------------------------- utils */
  function $(id) {
    return document.getElementById(id);
  }

  /* Prelims Practice's presentation layer (assets/js/prelims-format.js) turns
     a flat stem back into a lead line, a statement list and a code footer.
     Fall back to plain text if the module is not on the page. */
  function stemHtml(text) {
    if (window.PrelimsFormat && typeof window.PrelimsFormat.stem === 'function') {
      try {
        return window.PrelimsFormat.stem(text);
      } catch (e) {
        /* fall through to plain text */
      }
    }
    return escapeHtml(text);
  }

  function optionHtml(text) {
    if (window.PrelimsFormat && typeof window.PrelimsFormat.option === 'function') {
      try {
        return window.PrelimsFormat.option(text);
      } catch (e) {
        /* fall through to plain text */
      }
    }
    return escapeHtml(text);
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
    }, 2400);
  }

  /* -------------------------------------------------------------- storage */
  function emptyState() {
    return { attempts: [], bookmarks: [], wrongIds: [], monthStats: {} };
  }

  function readState() {
    var base = emptyState();
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? Object.assign(base, parsed) : base;
    } catch (e) {
      return base;
    }
  }

  function saveState(next) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (e) {
      /* private mode: the session still works, it just is not remembered */
    }
  }

  /* ------------------------------------------------------------- selection */
  function byMonth(key) {
    return DATA.questions.filter(function (q) {
      return q.month === key;
    });
  }

  function currentPool() {
    if (state.mode === 'month') return byMonth(state.month);
    if (state.count === 'all') return shuffle(DATA.questions);
    return shuffle(DATA.questions).slice(0, Number(state.count) || 20);
  }

  /* ----------------------------------------------------------------- lobby */
  function populateSelects() {
    var monthSel = $('ca-month');
    if (monthSel) {
      monthSel.innerHTML = DATA.months
        .map(function (m) {
          return (
            '<option value="' + m.key + '">' + escapeHtml(m.label) +
            ' · ' + m.count + ' Qs</option>'
          );
        })
        .join('');
      state.month = monthSel.value || (DATA.months[0] && DATA.months[0].key);
    }
  }

  function syncModeFields() {
    var isMonth = state.mode === 'month';
    var monthField = document.querySelector('[data-field="month"]');
    var countField = document.querySelector('[data-field="count"]');
    if (monthField) monthField.hidden = !isMonth;
    if (countField) countField.hidden = isMonth;

    var desc = $('ca-mode-desc');
    if (desc) {
      desc.textContent = isMonth
        ? 'One month’s editorial quiz in the paper’s own order — every question it printed, with no clock running against you.'
        : 'A random draw from all six months, no clock. Use it to keep older editorials in play.';
    }

    var count = currentPool().length;
    var match = $('ca-match-count');
    if (match) {
      match.textContent = count + (count === 1 ? ' question' : ' questions') + ' · no time limit';
    }
    var startBtn = $('ca-start');
    if (startBtn) startBtn.disabled = count === 0;
  }

  function renderLobbyWidgets() {
    var st = readState();

    var accEl = $('ca-month-accuracy');
    if (accEl) {
      var entries = Object.keys(st.monthStats || {}).map(function (k) {
        var s = st.monthStats[k];
        var pct = s.attempted ? Math.round((s.correct / s.attempted) * 100) : 0;
        return { key: k, correct: s.correct || 0, attempted: s.attempted || 0, pct: pct };
      });
      entries.sort(function (a, b) {
        return b.attempted - a.attempted;
      });
      accEl.innerHTML = entries.length
        ? entries
            .slice(0, 6)
            .map(function (e) {
              return (
                '<div class="accuracy-row">' +
                '<span>' + escapeHtml(MONTH_LABEL[e.key] || e.key) + '</span>' +
                '<span class="tag">' + e.correct + '/' + e.attempted + ' (' + e.pct + '%)</span>' +
                '</div>'
              );
            })
            .join('')
        : '<p class="muted">Finish a quiz to see month-wise accuracy here.</p>';
    }

    var attEl = $('ca-attempts');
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
                '<span class="tag tag--accent">' + a.score + ' / ' + a.maxScore + '</span>' +
                '</div>'
              );
            })
            .join('')
        : '<p class="muted">No saved attempts yet.</p>';
    }

    var attemptBadge = $('ca-attempt-badge');
    if (attemptBadge) {
      var n = (st.attempts || []).length;
      attemptBadge.textContent = n + (n === 1 ? ' attempt' : ' attempts');
    }

    var retryBtn = $('ca-retry-wrong');
    if (retryBtn) retryBtn.disabled = !(st.wrongIds || []).length;
    var retryBtn2 = $('ca-retry-wrong-2');
    if (retryBtn2) retryBtn2.disabled = !(st.wrongIds || []).length;
  }

  function updateHeaderBadges() {
    var total = $('ca-total-badge');
    if (total) total.textContent = DATA.questions.length.toLocaleString('en-IN') + ' questions';
    var months = $('ca-month-badge');
    if (months) months.textContent = DATA.months.length + ' months';
  }

  /* ------------------------------------------------------------ quiz view */
  function showView(which) {
    ['view-lobby', 'view-quiz', 'view-results'].forEach(function (id) {
      var el = $(id);
      if (el) el.hidden = id !== which;
    });
    var target =
      which === 'view-quiz'
        ? document.querySelector('.quiz-topbar')
        : which === 'view-results'
        ? document.querySelector('.results-header')
        : $('ca-mode-tabs');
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
      index: 0,
      negative: state.negative,
      instant: state.instant,
      elapsedSec: 0
    };

    var modeEl = $('ca-mode-label');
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
    var timerEl = $('ca-timer');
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

  function renderQuestion() {
    if (!session) return;
    var q = session.questions[session.index];
    var total = session.questions.length;

    var progEl = $('ca-progress-text');
    if (progEl) progEl.textContent = 'Question ' + (session.index + 1) + ' of ' + total;

    var barEl = document.querySelector('[data-quiz-progress]');
    if (barEl) barEl.style.width = Math.round(((session.index + 1) / total) * 100) + '%';

    var metaEl = $('ca-q-meta');
    if (metaEl) {
      metaEl.innerHTML =
        '<span class="tag tag--accent">' + escapeHtml(MONTH_LABEL[q.month] || q.month) + '</span>' +
        '<span class="tag tag--sky">Q' + q.qno + '</span>';
    }

    var stemEl = $('ca-q-stem');
    if (stemEl) stemEl.innerHTML = stemHtml(q.stem);

    var chosen = session.answers[q.id];
    var optsEl = $('ca-q-options');
    if (optsEl) {
      optsEl.innerHTML = q.options
        .map(function (text, i) {
          var key = 'abcd'[i];
          var cls = 'option-btn';
          if (chosen === key) cls += ' is-selected';
          if (session.instant && chosen) {
            if (key === q.answer) cls += ' is-correct';
            else if (key === chosen) cls += ' is-wrong';
          }
          return (
            '<button type="button" class="' + cls + '" data-key="' + key + '" role="radio" aria-checked="' +
            (chosen === key) + '">' +
            '<span class="option-key">' + key.toUpperCase() + '</span>' +
            '<span class="option-text">' + optionHtml(text) + '</span>' +
            '</button>'
          );
        })
        .join('');
    }

    var fbEl = $('ca-q-feedback');
    if (fbEl) {
      if (session.instant && chosen) {
        fbEl.hidden = false;
        if (chosen === q.answer) {
          fbEl.className = 'q-feedback is-correct';
          fbEl.textContent = 'Correct — key ' + q.answer.toUpperCase() + '.';
        } else {
          fbEl.className = 'q-feedback is-wrong';
          fbEl.textContent = 'Key: ' + q.answer.toUpperCase() + '.';
        }
      } else {
        fbEl.hidden = true;
        fbEl.textContent = '';
      }
    }

    var flagBtn = $('ca-flag');
    if (flagBtn) {
      var flagged = Boolean(session.flagged[q.id]);
      flagBtn.classList.toggle('is-flagged-on', flagged);
      flagBtn.setAttribute('aria-pressed', String(flagged));
      flagBtn.textContent = flagged ? '⚑ Flagged' : '⚑ Flag for review';
    }

    var st = readState();
    var bmBtn = $('ca-bookmark');
    if (bmBtn) {
      var bm = (st.bookmarks || []).indexOf(q.id) !== -1;
      bmBtn.classList.toggle('is-bm-on', bm);
      bmBtn.setAttribute('aria-pressed', String(bm));
      bmBtn.textContent = bm ? '★ Bookmarked' : '☆ Bookmark';
    }

    var prevBtn = $('ca-prev');
    if (prevBtn) prevBtn.disabled = session.index === 0;
    var nextBtn = $('ca-next');
    if (nextBtn) nextBtn.textContent = session.index === total - 1 ? 'Finish & review →' : 'Next (N) →';

    renderPalette();
  }

  function renderPalette() {
    if (!session) return;
    var grid = $('ca-palette');
    var sumEl = $('ca-palette-summary');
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

  /* -------------------------------------------------------------- scoring */
  function submitQuiz() {
    if (!session) return;
    stopTimer();

    var correct = 0;
    var wrong = 0;
    var skipped = 0;
    var monthMap = {};
    var reviewItems = [];
    var wrongIds = [];

    session.questions.forEach(function (q) {
      var userAns = session.answers[q.id] || null;
      var mk = q.month || 'general';
      if (!monthMap[mk]) monthMap[mk] = { correct: 0, wrong: 0, total: 0 };
      monthMap[mk].total += 1;

      if (!userAns) {
        skipped += 1;
        reviewItems.push({ q: q, userAns: null, outcome: 'skipped' });
        return;
      }

      if (userAns === q.answer) {
        correct += 1;
        monthMap[mk].correct += 1;
        reviewItems.push({ q: q, userAns: userAns, outcome: 'correct' });
      } else {
        wrong += 1;
        monthMap[mk].wrong += 1;
        wrongIds.push(q.id);
        reviewItems.push({ q: q, userAns: userAns, outcome: 'wrong' });
      }
    });

    var scorable = correct + wrong;
    var maxScore = round2(session.questions.length * MARK);
    var score = round2(correct * MARK - (session.negative ? wrong * NEG : 0));
    var pct = maxScore ? round2((score / maxScore) * 100) : 0;
    var accuracy = scorable ? Math.round((correct / scorable) * 100) : 0;

    lastReport = {
      label: session.label,
      score: score,
      maxScore: maxScore,
      pct: pct,
      correct: correct,
      wrong: wrong,
      skipped: skipped,
      accuracy: accuracy,
      elapsedSec: session.elapsedSec,
      avgSec: session.questions.length ? Math.round(session.elapsedSec / session.questions.length) : 0,
      monthMap: monthMap,
      reviewItems: reviewItems
    };

    var st = readState();
    st.attempts = [
      {
        date: new Date().toISOString(),
        label: lastReport.label,
        score: lastReport.score,
        maxScore: lastReport.maxScore
      }
    ].concat(st.attempts || []).slice(0, 20);

    Object.keys(monthMap).forEach(function (k) {
      var prev = st.monthStats[k] || { correct: 0, attempted: 0 };
      st.monthStats[k] = {
        correct: (prev.correct || 0) + monthMap[k].correct,
        attempted: (prev.attempted || 0) + monthMap[k].correct + monthMap[k].wrong
      };
    });

    var mergedWrong = (st.wrongIds || []).filter(function (id) {
      return wrongIds.indexOf(id) === -1;
    });
    st.wrongIds = mergedWrong.concat(wrongIds).slice(0, 400);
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

    var titleEl = $('ca-results-title');
    if (titleEl) titleEl.textContent = r.label;

    var scoreEl = $('ca-score');
    if (scoreEl) {
      var reduce =
        window.StudyMotion && typeof window.StudyMotion.prefersReducedMotion === 'function'
          ? window.StudyMotion.prefersReducedMotion()
          : false;
      var radius = 58;
      var circumference = 2 * Math.PI * radius;
      var frac = Math.max(0, Math.min(1, r.pct / 100));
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
        '<span class="score-ring-value">' + Math.round(r.pct) + '%</span>' +
        '</div>' +
        '<div class="score-copy">' +
        '<p class="eyebrow">Session summary</p>' +
        '<p class="score-figure"><strong>' + r.score + '</strong> / ' + r.maxScore + ' marks</p>' +
        '<p class="score-sub">' + r.correct + ' correct · ' + r.wrong + ' wrong · ' + r.skipped +
        ' skipped · ' + r.accuracy + '% accuracy · +2 / −0.66 marking</p>' +
        '</div>';

      if (!reduce) {
        requestAnimationFrame(function () {
          var fill = scoreEl.querySelector('.score-ring-fill');
          if (fill) fill.style.strokeDashoffset = fill.getAttribute('data-offset');
        });
      }
    }

    var kpisEl = $('ca-kpis');
    if (kpisEl) {
      kpisEl.innerHTML =
        '<article class="card kpi-card">' +
        '<span class="kpi-label">Score</span>' +
        '<span class="kpi-value">' + r.score + ' / ' + r.maxScore + '</span>' +
        '<span class="kpi-sub">' + r.correct + ' correct · ' + r.wrong + ' wrong</span>' +
        '</article>' +
        '<article class="card kpi-card">' +
        '<span class="kpi-label">Accuracy</span>' +
        '<span class="kpi-value">' + r.accuracy + '%</span>' +
        '<span class="kpi-sub">On the questions you attempted</span>' +
        '</article>' +
        '<article class="card kpi-card">' +
        '<span class="kpi-label">Time / question</span>' +
        '<span class="kpi-value">' + r.avgSec + 's</span>' +
        '<span class="kpi-sub">Total time ' + formatDuration(r.elapsedSec) + '</span>' +
        '</article>' +
        '<article class="card kpi-card">' +
        '<span class="kpi-label">Skipped</span>' +
        '<span class="kpi-value">' + r.skipped + '</span>' +
        '<span class="kpi-sub">Left blank, scored 0</span>' +
        '</article>';
    }

    var chartEl = $('ca-month-chart');
    if (chartEl) {
      var reduceMotion =
        window.StudyMotion && typeof window.StudyMotion.prefersReducedMotion === 'function'
          ? window.StudyMotion.prefersReducedMotion()
          : false;
      var keys = Object.keys(r.monthMap).filter(function (k) {
        return r.monthMap[k].total > 0;
      });
      keys.sort(function (a, b) {
        return a < b ? 1 : a > b ? -1 : 0;
      });
      chartEl.innerHTML = keys.length
        ? keys
            .map(function (k) {
              var d = r.monthMap[k];
              var scored = d.correct + d.wrong;
              var pct = scored ? Math.round((d.correct / scored) * 100) : 0;
              return (
                '<div class="subject-bar-row">' +
                '<div class="subject-bar-head">' +
                '<strong>' + escapeHtml(MONTH_LABEL[k] || k) + '</strong>' +
                '<span class="muted">' + d.correct + '/' + scored + ' (' + pct + '%)</span>' +
                '</div>' +
                '<div class="subject-bar-track">' +
                '<div class="subject-bar-fill' + (reduceMotion ? '' : ' is-entering') + '" style="width:' + pct + '%"></div>' +
                '</div>' +
                '</div>'
              );
            })
            .join('')
        : '<p class="muted">No month breakdown for this session.</p>';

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
    var listEl = $('ca-review-list');
    if (!listEl) return;

    var items = lastReport.reviewItems.filter(function (item) {
      if (reviewFilter === 'wrong') return item.outcome === 'wrong';
      if (reviewFilter === 'skipped') return item.outcome === 'skipped';
      return true;
    });

    if (!items.length) {
      listEl.innerHTML = '<p class="muted">Nothing in this filter.</p>';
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
            : '<span class="tag">Skipped (0)</span>';

        var optsHtml = q.options
          .map(function (text, i) {
            var key = 'abcd'[i];
            var cls = 'review-opt';
            if (key === q.answer) cls += ' is-right-key';
            else if (key === item.userAns && item.outcome === 'wrong') cls += ' is-user-wrong';
            return '<li class="' + cls + '"><strong>' + key.toUpperCase() + '.</strong> ' + optionHtml(text) + '</li>';
          })
          .join('');

        return (
          '<article class="card review-card is-' + item.outcome + '">' +
          '<div class="q-meta-row">' + badge +
          '<span class="tag tag--accent">' + escapeHtml(MONTH_LABEL[q.month] || q.month) + '</span>' +
          '<span class="tag tag--sky">Q' + q.qno + '</span>' +
          '</div>' +
          '<div class="q-stem review-stem" style="margin-top:0.75rem">' + stemHtml(q.stem) + '</div>' +
          '<ul class="review-options">' + optsHtml + '</ul>' +
          '<p class="review-explanation"><strong>Key:</strong> ' + q.answer.toUpperCase() + '</p>' +
          '</article>'
        );
      })
      .join('');
  }

  /* ------------------------------------------------------------- wiring */
  function init() {
    if (!DATA.questions.length) {
      var card = document.querySelector('.setup-card');
      if (card) {
        card.innerHTML =
          '<div class="empty-state"><h3>CA Quiz dataset not loaded</h3>' +
          '<p>Add <code>data/ca-quiz-data.js</code> and reload this page.</p></div>';
      }
      return;
    }

    updateHeaderBadges();
    populateSelects();
    syncModeFields();
    renderLobbyWidgets();

    document.querySelectorAll('#ca-mode-tabs [data-mode]').forEach(function (tab) {
      tab.addEventListener('click', function () {
        state.mode = tab.getAttribute('data-mode') === 'drill' ? 'drill' : 'month';
        document.querySelectorAll('#ca-mode-tabs [data-mode]').forEach(function (t) {
          t.setAttribute('aria-selected', String(t === tab));
        });
        syncModeFields();
      });
    });

    var monthSel = $('ca-month');
    if (monthSel) {
      monthSel.addEventListener('change', function () {
        state.month = monthSel.value;
        syncModeFields();
      });
    }

    var countSel = $('ca-count');
    if (countSel) {
      countSel.addEventListener('change', function () {
        state.count = countSel.value === 'all' ? 'all' : Number(countSel.value);
        syncModeFields();
      });
    }

    var negBox = $('ca-neg-marking');
    if (negBox) {
      negBox.addEventListener('change', function () {
        state.negative = negBox.checked;
      });
      state.negative = negBox.checked;
    }

    var instantBox = $('ca-instant');
    if (instantBox) {
      instantBox.addEventListener('change', function () {
        state.instant = instantBox.checked;
      });
      state.instant = instantBox.checked;
    }

    var startBtn = $('ca-start');
    if (startBtn) {
      startBtn.addEventListener('click', function () {
        var pool = currentPool();
        var label =
          state.mode === 'month'
            ? (MONTH_LABEL[state.month] || state.month) + ' · editorial quiz'
            : 'Random drill · ' + pool.length + ' Qs';
        startQuiz(pool, label);
      });
    }

    var optsEl = $('ca-q-options');
    if (optsEl) {
      optsEl.addEventListener('click', function (e) {
        var btn = e.target.closest('.option-btn');
        if (btn) selectAnswer(btn.getAttribute('data-key'));
      });
    }

    var paletteEl = $('ca-palette');
    if (paletteEl) {
      paletteEl.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-jump]');
        if (!btn || !session) return;
        session.index = Number(btn.getAttribute('data-jump'));
        renderQuestion();
      });
    }

    var clearBtn = $('ca-clear-choice');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        if (!session) return;
        var q = session.questions[session.index];
        delete session.answers[q.id];
        renderQuestion();
      });
    }

    var flagBtn = $('ca-flag');
    if (flagBtn) {
      flagBtn.addEventListener('click', function () {
        if (!session) return;
        var q = session.questions[session.index];
        if (session.flagged[q.id]) delete session.flagged[q.id];
        else session.flagged[q.id] = true;
        renderQuestion();
      });
    }

    var bmBtn = $('ca-bookmark');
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

    var prevBtn = $('ca-prev');
    if (prevBtn) prevBtn.addEventListener('click', function () { go(-1); });
    var nextBtn = $('ca-next');
    if (nextBtn) nextBtn.addEventListener('click', function () { go(1); });

    var submitBtn = $('ca-submit');
    if (submitBtn) {
      submitBtn.addEventListener('click', function () {
        if (!session) return;
        var left = session.questions.length - Object.keys(session.answers).length;
        if (left > 0 && !window.confirm(left + ' question(s) are still unanswered. Submit anyway?')) return;
        submitQuiz();
      });
    }

    var exitBtn = $('ca-exit');
    if (exitBtn) {
      exitBtn.addEventListener('click', function () {
        if (!window.confirm('Leave this quiz? Your answers in it are not saved.')) return;
        stopTimer();
        session = null;
        showView('view-lobby');
      });
    }

    var backBtn = $('ca-back');
    if (backBtn) {
      backBtn.addEventListener('click', function () {
        showView('view-lobby');
        renderLobbyWidgets();
      });
    }

    function retryWrong() {
      var st = readState();
      var ids = st.wrongIds || [];
      var pool = DATA.questions.filter(function (q) {
        return ids.indexOf(q.id) !== -1;
      });
      if (!pool.length) {
        toast('No wrong answers saved yet.');
        return;
      }
      startQuiz(shuffle(pool).slice(0, 30), 'Wrong answers · ' + Math.min(pool.length, 30) + ' Qs');
    }

    ['ca-retry-wrong', 'ca-retry-wrong-2'].forEach(function (id) {
      var b = $(id);
      if (b) b.addEventListener('click', retryWrong);
    });

    var clearProgress = $('ca-clear');
    if (clearProgress) {
      clearProgress.addEventListener('click', function () {
        if (!window.confirm('Clear all CA Quiz attempts, bookmarks and wrong-answer history on this browser?')) return;
        saveState(emptyState());
        renderLobbyWidgets();
        toast('CA Quiz progress cleared.');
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
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
