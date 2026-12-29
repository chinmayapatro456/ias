/* ==========================================================================
   Current Affairs Quiz — Chinmaya Patro UPSC Study Desk
   Two Drishti IAS current-affairs banks in one page (data/ca-quiz-data.js):

     editorial  Monthly Editorial Quiz, May–October 2026 — six papers, 943 Qs
     mcq        Current Affairs MCQ, May–October 2026 — eleven part-papers, 931 Qs
                each question tagged with the subject heading the paper prints

   Modes: one paper at a time (in the paper's own order), a topic drill on one
   subject, or a random drill across the whole bank.

   Marking follows UPSC Prelims GS Paper I: +2 for a correct answer, −0.66 for a
   wrong one, 0 for a skip. Nothing is timed — the clock only counts up so the
   review can show how long a paper took. Explanations are not in the dataset:
   a question carries its key only, and the one question with no key in the
   source (October MCQ Part I, Q15) is shown but never scored.

   Storage (its own key; no existing key is touched): 'cp_ca_quiz_state'.
   ========================================================================== */

(function () {
  'use strict';

  var DATA = window.CA_QUIZ_DATA || { months: [], papers: [], topics: [], questions: [] };
  var MARK = 2;
  var NEG = 0.66;
  var STORAGE_KEY = 'cp_ca_quiz_state';

  var MONTH_LABEL = {};
  var PAPER_LABEL = {};
  var PAPER_TITLE = {};
  (DATA.months || []).forEach(function (m) {
    MONTH_LABEL[m.key] = m.label;
  });
  (DATA.papers || []).forEach(function (p) {
    PAPER_LABEL[p.key] = p.monthLabel + ' · ' + p.title;
    PAPER_TITLE[p.key] = p.title;
  });

  var state = {
    mode: 'paper',
    paper: null,
    topic: null,
    count: 20,
    negative: true,
    instant: false
  };

  var session = null;
  var lastReport = null;
  var reviewFilter = 'wrong';
  var timerId = null;
  /* Index of the question the stage is showing. When it changes, the view
     goes back to the start of the new question (see scrollToQuestionTop). */
  var lastRenderedIndex = -1;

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
    return { attempts: [], bookmarks: [], wrongIds: [], monthStats: {}, topicStats: {} };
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
  function byPaper(key) {
    return DATA.questions.filter(function (q) {
      return q.paper === key;
    });
  }

  function byTopic(topic) {
    return DATA.questions.filter(function (q) {
      return q.topic === topic;
    });
  }

  function currentPool() {
    if (state.mode === 'paper') return byPaper(state.paper);
    var pool = state.mode === 'topic' ? byTopic(state.topic) : DATA.questions;
    if (state.count === 'all') return shuffle(pool);
    return shuffle(pool).slice(0, Number(state.count) || 20);
  }

  /* ----------------------------------------------------------------- lobby */
  function populateSelects() {
    var paperSel = $('ca-paper');
    if (paperSel) {
      /* Flat list, newest month first: the closed select has to say which month
         it is on, and an <optgroup> label disappears once the list closes. */
      paperSel.innerHTML = DATA.papers
        .map(function (p) {
          return (
            '<option value="' + p.key + '">' + escapeHtml(p.monthLabel) + ' · ' +
            escapeHtml(p.title) + ' · ' + p.count + ' Qs' +
            (p.withKey === 0 ? ' · answers pending' : '') + '</option>'
          );
        })
        .join('');
      state.paper = paperSel.value || (DATA.papers[0] && DATA.papers[0].key);
    }

    var topicSel = $('ca-topic');
    if (topicSel) {
      topicSel.innerHTML = DATA.topics
        .map(function (t) {
          var n = byTopic(t).length;
          return '<option value="' + escapeHtml(t) + '">' + escapeHtml(t) + ' · ' + n + '</option>';
        })
        .join('');
      state.topic = topicSel.value || DATA.topics[0];
    }
  }

  function syncModeFields() {
    var isPaper = state.mode === 'paper';
    var isTopic = state.mode === 'topic';
    var paperField = document.querySelector('[data-field="paper"]');
    var topicField = document.querySelector('[data-field="topic"]');
    var countField = document.querySelector('[data-field="count"]');
    if (paperField) paperField.hidden = !isPaper;
    if (topicField) topicField.hidden = !isTopic;
    if (countField) countField.hidden = isPaper;

    var desc = $('ca-mode-desc');
    if (desc) {
      desc.textContent = isPaper
        ? 'One paper in the order it was printed — every question it carried, with no clock running against you.'
        : isTopic
        ? 'One subject at a time, drawn at random from every month. Use these to fix a weak section.'
        : 'A random draw from the whole bank — both series, all six months, no clock.';
    }

    var count = currentPool().length;
    var match = $('ca-match-count');
    if (match) {
      match.textContent = count + (count === 1 ? ' question' : ' questions') + ' · no time limit';
    }
    var startBtn = $('ca-start');
    if (startBtn) startBtn.disabled = count === 0;
  }

  function accuracyRows(stats, labelFn, limit) {
    var entries = Object.keys(stats || {}).map(function (k) {
      var s = stats[k];
      var pct = s.attempted ? Math.round((s.correct / s.attempted) * 100) : 0;
      return { key: k, correct: s.correct || 0, attempted: s.attempted || 0, pct: pct };
    });
    entries.sort(function (a, b) {
      return b.attempted - a.attempted;
    });
    return entries.slice(0, limit).map(function (e) {
      return (
        '<div class="accuracy-row">' +
        '<span>' + escapeHtml(labelFn(e.key)) + '</span>' +
        '<span class="tag">' + e.correct + '/' + e.attempted + ' (' + e.pct + '%)</span>' +
        '</div>'
      );
    });
  }

  function renderLobbyWidgets() {
    var st = readState();

    var accEl = $('ca-accuracy');
    if (accEl) {
      var months = accuracyRows(st.monthStats, function (k) {
        return MONTH_LABEL[k] || k;
      }, 6);
      var topics = accuracyRows(st.topicStats, function (k) {
        return k;
      }, 6);
      if (!months.length && !topics.length) {
        accEl.innerHTML = '<p class="muted">Finish a quiz to see month and subject accuracy here.</p>';
      } else {
        accEl.innerHTML =
          (months.length
            ? '<p class="accuracy-head">By month</p>' + months.join('')
            : '') +
          (topics.length
            ? '<p class="accuracy-head">By subject</p>' + topics.join('')
            : '');
      }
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
      /* Neutral while there is nothing to show; the colour returns with data */
      attemptBadge.setAttribute('data-zero', String(n === 0));
    }

    var retryBtn = $('ca-retry-wrong');
    if (retryBtn) retryBtn.disabled = !(st.wrongIds || []).length;
    var retryBtn2 = $('ca-retry-wrong-2');
    if (retryBtn2) retryBtn2.disabled = !(st.wrongIds || []).length;
  }

  function updateHeaderBadges() {
    var total = $('ca-total-badge');
    if (total) total.textContent = DATA.questions.length.toLocaleString('en-IN') + ' questions';
    var papers = $('ca-paper-badge');
    if (papers) papers.textContent = DATA.papers.length + ' papers';
    var topics = $('ca-topic-badge');
    if (topics) topics.textContent = DATA.topics.length + ' subjects';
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

  /* The stage keeps the page's scroll position when the engine swaps the
     question, so the next question would open part-way down its stem. Put the
     top of the question card — its meta tags, then the stem — back just under
     the sticky nav, so a question always opens at its first line. */
  function scrollToQuestionTop() {
    var stage = document.querySelector('#view-quiz .question-stage');
    if (!stage) return;
    var navH = 0;
    try {
      navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-height')) || 0;
    } catch (e) {}
    var y = stage.getBoundingClientRect().top + (window.pageYOffset || 0) - navH - 12;
    window.scrollTo(0, Math.max(0, Math.round(y)));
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
    lastRenderedIndex = -1;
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
        '<span class="tag tag--sky">' + escapeHtml(PAPER_TITLE[q.paper] || '') + '</span>' +
        (q.topic ? '<span class="tag tag--sage">' + escapeHtml(q.topic) + '</span>' : '') +
        '<span class="tag">Q' + q.qno + '</span>' +
        (q.answer ? '' : '<span class="tag tag--warning">No key · unscored</span>');
    }

    var noteEl = $('ca-unscored-note');
    if (noteEl) {
      noteEl.hidden = Boolean(q.answer);
      noteEl.textContent = q.answer
        ? ''
        : 'The source prints no key for this question, so it is shown for practice and never scored.';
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
          if (session.instant && chosen && q.answer) {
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
        if (!q.answer) {
          fbEl.className = 'q-feedback';
          fbEl.textContent = 'No key for this one — it is not scored.';
        } else if (chosen === q.answer) {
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

    /* A new question opens at its first line, not wherever the last answer
       left the page scrolled. Answering, flagging or bookmarking keeps the
       same index, so those never move the page. */
    if (session.index !== lastRenderedIndex) {
      lastRenderedIndex = session.index;
      scrollToQuestionTop();
    }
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
    var unscored = 0;
    var monthMap = {};
    var topicMap = {};
    var reviewItems = [];
    var wrongIds = [];

    session.questions.forEach(function (q) {
      var userAns = session.answers[q.id] || null;
      var mk = q.month || 'general';
      var tk = q.topic || '';
      if (!monthMap[mk]) monthMap[mk] = { correct: 0, wrong: 0, total: 0 };
      monthMap[mk].total += 1;
      if (tk) {
        if (!topicMap[tk]) topicMap[tk] = { correct: 0, wrong: 0, total: 0 };
        topicMap[tk].total += 1;
      }

      if (!q.answer) {
        unscored += 1;
        reviewItems.push({ q: q, userAns: userAns, outcome: 'unscored' });
        return;
      }

      if (!userAns) {
        skipped += 1;
        reviewItems.push({ q: q, userAns: null, outcome: 'skipped' });
        return;
      }

      if (userAns === q.answer) {
        correct += 1;
        monthMap[mk].correct += 1;
        if (tk) topicMap[tk].correct += 1;
        reviewItems.push({ q: q, userAns: userAns, outcome: 'correct' });
      } else {
        wrong += 1;
        monthMap[mk].wrong += 1;
        if (tk) topicMap[tk].wrong += 1;
        wrongIds.push(q.id);
        reviewItems.push({ q: q, userAns: userAns, outcome: 'wrong' });
      }
    });

    var scorable = correct + wrong;
    /* A paper whose source prints no key cannot be scored: everything in it is
       unscored, so the results view says so instead of showing 0 / 0. */
    var pending = session.questions.every(function (q) {
      return !q.answer;
    });
    var maxScore = round2(
      session.questions.filter(function (q) {
        return Boolean(q.answer);
      }).length * MARK
    );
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
      unscored: unscored,
      accuracy: accuracy,
      elapsedSec: session.elapsedSec,
      avgSec: session.questions.length ? Math.round(session.elapsedSec / session.questions.length) : 0,
      monthMap: monthMap,
      topicMap: topicMap,
      reviewItems: reviewItems,
      answered: Object.keys(session.answers).length,
      total: session.questions.length,
      pending: pending
    };

    var st = readState();
    if (pending) {
      saveState(st);
      reviewFilter = 'all';
      document.querySelectorAll('[data-review]').forEach(function (chip) {
        var on = chip.getAttribute('data-review') === 'all';
        chip.classList.toggle('is-active', on);
        chip.setAttribute('aria-pressed', String(on));
      });
      renderResults();
      showView('view-results');
      renderLobbyWidgets();
      return;
    }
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
    Object.keys(topicMap).forEach(function (k) {
      var prev = st.topicStats[k] || { correct: 0, attempted: 0 };
      st.topicStats[k] = {
        correct: (prev.correct || 0) + topicMap[k].correct,
        attempted: (prev.attempted || 0) + topicMap[k].correct + topicMap[k].wrong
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

  function barRows(map, labelFn, reduceMotion) {
    var keys = Object.keys(map).filter(function (k) {
      return map[k].total > 0;
    });
    keys.sort(function (a, b) {
      return map[b].total - map[a].total;
    });
    return keys
      .map(function (k) {
        var d = map[k];
        var scored = d.correct + d.wrong;
        var pct = scored ? Math.round((d.correct / scored) * 100) : 0;
        return (
          '<div class="subject-bar-row">' +
          '<div class="subject-bar-head">' +
          '<strong>' + escapeHtml(labelFn(k)) + '</strong>' +
          '<span class="muted">' + d.correct + '/' + scored + ' (' + pct + '%)</span>' +
          '</div>' +
          '<div class="subject-bar-track">' +
          '<div class="subject-bar-fill' + (reduceMotion ? '' : ' is-entering') + '" style="width:' + pct + '%"></div>' +
          '</div>' +
          '</div>'
        );
      })
      .join('');
  }

  function renderResults() {
    if (!lastReport) return;
    var r = lastReport;

    var titleEl = $('ca-results-title');
    if (titleEl) titleEl.textContent = r.label;

    var scoreEl = $('ca-score');
    if (scoreEl && r.pending) {
      scoreEl.innerHTML =
        '<div class="score-copy">' +
        '<p class="eyebrow">Answers pending</p>' +
        '<p class="score-figure"><strong>' + r.answered + '</strong> / ' +
        r.total + ' answered</p>' +
        '<p class="score-sub">This paper\u2019s source prints the questions without a key, so ' +
        'nothing is scored yet. Your answers are kept on this page until you leave it; ' +
        'once the keys are added the same paper will score normally.</p>' +
        '</div>';
    } else if (scoreEl) {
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
    if (kpisEl && r.pending) {
      kpisEl.innerHTML =
        '<article class="card kpi-card">' +
        '<span class="kpi-label">Answered</span>' +
        '<span class="kpi-value">' + r.answered + '</span>' +
        '<span class="kpi-sub">Of ' + r.total + ' questions</span>' +
        '</article>' +
        '<article class="card kpi-card">' +
        '<span class="kpi-label">Left blank</span>' +
        '<span class="kpi-value">' + (r.total - r.answered) + '</span>' +
        '<span class="kpi-sub">Not answered</span>' +
        '</article>' +
        '<article class="card kpi-card">' +
        '<span class="kpi-label">Time / question</span>' +
        '<span class="kpi-value">' + r.avgSec + 's</span>' +
        '<span class="kpi-sub">Total time ' + formatDuration(r.elapsedSec) + '</span>' +
        '</article>' +
        '<article class="card kpi-card">' +
        '<span class="kpi-label">Scored</span>' +
        '<span class="kpi-value">0</span>' +
        '<span class="kpi-sub">No key in the source yet</span>' +
        '</article>';
    } else if (kpisEl) {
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

    var section = $('ca-breakdown');
    var chartEl = $('ca-month-chart');
    if (chartEl) {
      var reduceMotion =
        window.StudyMotion && typeof window.StudyMotion.prefersReducedMotion === 'function'
          ? window.StudyMotion.prefersReducedMotion()
          : false;
      /* Subject bars when the session came from the MCQ bank, which is the one
         that carries subject headings; a month bar is meaningless on a paper. */
      var useTopics = Object.keys(r.topicMap).length > 0;
      var html = useTopics
        ? barRows(r.topicMap, function (k) {
            return k;
          }, reduceMotion)
        : barRows(r.monthMap, function (k) {
            return MONTH_LABEL[k] || k;
          }, reduceMotion);

      var heading = $('ca-breakdown-heading');
      if (heading) heading.textContent = useTopics ? 'Subject-wise breakdown' : 'Month-wise breakdown';
      /* A single bar (one paper's month, or a one-subject drill) says nothing
         the KPI row has not already said, so the card steps out of the way. */
      var rows = chartEl.querySelectorAll('.subject-bar-row').length;
      if (section) section.hidden = r.pending || rows < 2;
      chartEl.innerHTML = html;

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
      if (reviewFilter === 'unscored') return item.outcome === 'unscored';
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
            : item.outcome === 'unscored'
            ? '<span class="tag tag--warning">Unscored</span>'
            : '<span class="tag">Skipped (0)</span>';

        var optsHtml = q.options
          .map(function (text, i) {
            var key = 'abcd'[i];
            var cls = 'review-opt';
            if (q.answer && key === q.answer) cls += ' is-right-key';
            else if (key === item.userAns && item.outcome === 'wrong') cls += ' is-user-wrong';
            return '<li class="' + cls + '"><strong>' + key.toUpperCase() + '.</strong> ' + optionHtml(text) + '</li>';
          })
          .join('');

        return (
          '<article class="card review-card is-' + item.outcome + '">' +
          '<div class="q-meta-row">' + badge +
          '<span class="tag tag--accent">' + escapeHtml(MONTH_LABEL[q.month] || q.month) + '</span>' +
          '<span class="tag tag--sky">' + escapeHtml(PAPER_TITLE[q.paper] || '') + '</span>' +
          (q.topic ? '<span class="tag tag--sage">' + escapeHtml(q.topic) + '</span>' : '') +
          '<span class="tag">Q' + q.qno + '</span>' +
          '</div>' +
          '<div class="q-stem review-stem" style="margin-top:0.75rem">' + stemHtml(q.stem) + '</div>' +
          '<ul class="review-options">' + optsHtml + '</ul>' +
          '<p class="review-explanation"><strong>Key:</strong> ' +
          (q.answer ? q.answer.toUpperCase()
                    : (lastReport.pending ? 'answers pending' : 'not printed in the source')) + '</p>' +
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
          '<div class="empty-state"><h3>CA dataset not loaded</h3>' +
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
        var m = tab.getAttribute('data-mode');
        state.mode = m === 'topic' ? 'topic' : m === 'random' ? 'random' : 'paper';
        document.querySelectorAll('#ca-mode-tabs [data-mode]').forEach(function (t) {
          t.setAttribute('aria-selected', String(t === tab));
        });
        syncModeFields();
      });
    });

    var paperSel = $('ca-paper');
    if (paperSel) {
      paperSel.addEventListener('change', function () {
        state.paper = paperSel.value;
        syncModeFields();
      });
    }

    var topicSel = $('ca-topic');
    if (topicSel) {
      topicSel.addEventListener('change', function () {
        state.topic = topicSel.value;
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
        var label;
        if (state.mode === 'paper') {
          label = PAPER_LABEL[state.paper] || state.paper;
        } else if (state.mode === 'topic') {
          label = state.topic + ' · ' + pool.length + ' Qs';
        } else {
          label = 'Random drill · ' + pool.length + ' Qs';
        }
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
        if (!window.confirm('Clear all CA attempts, bookmarks and wrong-answer history on this browser?')) return;
        saveState(emptyState());
        renderLobbyWidgets();
        toast('CA progress cleared.');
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
