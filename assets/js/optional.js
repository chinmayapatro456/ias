/* ==========================================================================
   Geography Optional PYQs Logic — Chinmaya Patro UPSC Study Desk
   Reads window.PYQ_DATA (Paper I & II topic order in metadata, Mapping,
   1986–2026). Renders animated SVG topic-frequency chart, topic chips,
   year slider, search, bookmarks, and "unattempted only" filter.
   ========================================================================== */

(function () {
  'use strict';

  var PAGE_SIZE = 100;

  var state = {
    paper: 'Paper I',
    topic: 'all',
    region: 'all',      /* region filter from the interactive India map */
    minYear: 1986,
    maxYear: 2026,
    query: '',
    unattemptedOnly: false,
    bookmarkedOnly: false,
    visibleLimit: PAGE_SIZE
  };

  var allQuestions = [];
  var topicOrderMap = {
    'Paper I': [],
    'Paper II': []
  };
  var datasetMinYear = 1986;
  var datasetMaxYear = 2026;
  var searchTimer = null;

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function highlightText(text, query) {
    var safe = escapeHtml(text);
    if (!query) return safe;
    var esc = escapeHtml(query).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    try {
      return safe.replace(new RegExp('(' + esc + ')', 'gi'), '<mark>$1</mark>');
    } catch (e) {
      return safe;
    }
  }

  /* No model answer is printed against an Optional question either, so the
     quickest check is a web search for the question itself — the same
     "Explain on Google" link the Mains list and the practice quizzes carry. */
  var EXPLAIN_MAX = 1200;

  var SEARCH_ICON =
    '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" ' +
    'stroke-width="1.9" stroke-linecap="round" aria-hidden="true">' +
    '<circle cx="7" cy="7" r="4.6"></circle><path d="M10.6 10.6L14 14"></path></svg>';

  function explainHref(text) {
    var q = String(text || '').replace(/\s+/g, ' ').trim();
    if (!q) return '';
    if (q.length > EXPLAIN_MAX) q = q.slice(0, EXPLAIN_MAX).replace(/\s+\S*$/, '');
    return 'https://www.google.com/search?q=' + encodeURIComponent(q);
  }

  function normalizePaper(rawPaper) {
    var s = String(rawPaper == null ? '' : rawPaper).trim().toLowerCase();
    if (s === '1' || s === 'i' || s === 'p1' || s.indexOf('paper 1') !== -1 || s === 'paper i') {
      return 'Paper I';
    }
    if (s === '2' || s === 'ii' || s === 'p2' || s.indexOf('paper 2') !== -1 || s === 'paper ii') {
      return 'Paper II';
    }
    return rawPaper ? String(rawPaper) : 'Paper I';
  }

  function extractTopicOrder(meta) {
    if (!meta || typeof meta !== 'object') return;
    var p1 = meta.paper1Topics || meta.paper1 || (meta.topics && meta.topics['Paper I']) || (meta.topicOrder && meta.topicOrder['Paper I']);
    var p2 = meta.paper2Topics || meta.paper2 || (meta.topics && meta.topics['Paper II']) || (meta.topicOrder && meta.topicOrder['Paper II']);
    if (Array.isArray(p1)) topicOrderMap['Paper I'] = p1.map(String);
    if (Array.isArray(p2)) topicOrderMap['Paper II'] = p2.map(String);
  }

  function normalizeData() {
    var raw = window.PYQ_DATA;
    if (!raw) return [];

    if (raw.metadata) extractTopicOrder(raw.metadata);
    var list = Array.isArray(raw) ? raw : Array.isArray(raw.questions) ? raw.questions : [];

    return list.map(function (q, idx) {
      var paper = normalizePaper(q.paper || q.paperNumber || q.section);
      var topic = String(q.topic || q.unit || q.category || 'General').trim();
      var year = parseInt(q.year, 10) || 0;
      var text = String(q.question || q.text || q.prompt || '').trim();
      var id = String(q.id || (paper.replace(/\s+/g, '') + '-' + year + '-' + idx));

      /* Mapping rows share one directive and differ only by the place name, so
         the two are split once, here: the card can then set the place as its
         own headline instead of burying it at the end of a sentence. */
      var place = '';
      var directive = '';
      if (topic === 'Mapping') {
        var split = /^(.*?):\s*([^:]+)$/.exec(text);
        if (split) {
          directive = split[1].trim();
          place = split[2].trim();
        }
      }

      return {
        id: id,
        paper: paper,
        topic: topic,
        year: year,
        marks: q.marks || '',
        subtopic: q.subtopic || '',
        text: text,
        place: place,
        directive: directive,
        searchBlob: (paper + ' ' + topic + ' ' + (q.subtopic || '') + ' ' + year + ' ' + text).toLowerCase()
      };
    });
  }

  function getAttemptedSet() {
    return new Set(
      window.StudyStorage ? window.StudyStorage.getSet(window.StudyStorage.KEYS.optionalAttempted) : []
    );
  }

  function getBookmarkSet() {
    return new Set(
      window.StudyStorage ? window.StudyStorage.getSet(window.StudyStorage.KEYS.optionalBookmarks) : []
    );
  }

  function updateHeaderStats() {
    var totalEl = document.getElementById('opt-total-badge');
    var attEl = document.getElementById('opt-attempted-badge');
    var bmEl = document.getElementById('opt-bookmarked-badge');

    /* Same number the Home desk inventory shows: StudyCounts derives it from
       window.PYQ_DATA.questions, the same array rendered below. */
    var sharedTotal =
      window.StudyCounts && typeof window.StudyCounts.optionalQuestions === 'function'
        ? window.StudyCounts.optionalQuestions()
        : allQuestions.length;
    if (totalEl) totalEl.textContent = sharedTotal.toLocaleString('en-IN') + ' questions';
    /* Presentation only: a pill that reads zero goes neutral, so colour stays
       reserved for counts that mean something. */
    var attempted = getAttemptedSet().size;
    var bookmarked = getBookmarkSet().size;
    if (attEl) attEl.textContent = attempted + ' attempted';
    if (bmEl) bmEl.textContent = bookmarked + ' bookmarked';
    if (attEl) attEl.setAttribute('data-zero', String(attempted === 0));
    if (bmEl) bmEl.setAttribute('data-zero', String(bookmarked === 0));
  }

  function getOrderedTopicsForPaper(paper) {
    var present = new Set();
    allQuestions.forEach(function (q) {
      if (paper === 'all' || q.paper === paper) {
        present.add(q.topic);
      }
    });

    var order = [];
    if (paper === 'all') {
      order = topicOrderMap['Paper I'].concat(topicOrderMap['Paper II']);
    } else if (topicOrderMap[paper]) {
      order = topicOrderMap[paper].slice();
    }

    var ordered = [];
    order.forEach(function (t) {
      if (present.has(t) && ordered.indexOf(t) === -1) {
        ordered.push(t);
      }
    });
    Array.from(present)
      .sort()
      .forEach(function (t) {
        if (ordered.indexOf(t) === -1) ordered.push(t);
      });

    return ordered;
  }

  function getPaperAndYearPool() {
    return allQuestions.filter(function (q) {
      if (state.paper !== 'all' && q.paper !== state.paper) return false;
      if (q.year && (q.year < state.minYear || q.year > state.maxYear)) return false;
      return true;
    });
  }

  /* Region filter: a question belongs to a region when its text names one of
     that region's places or physical features (keyword list lives in
     assets/js/india-map.js, generated with the map geometry). */
  function regionZone(id) {
    var map = window.INDIA_MAP;
    if (!map || !Array.isArray(map.zones)) return null;
    for (var i = 0; i < map.zones.length; i++) {
      if (map.zones[i].id === id) return map.zones[i];
    }
    return null;
  }

  function matchesRegion(questionText, zone) {
    if (!zone) return true;
    var text = String(questionText || '').toLowerCase();
    return zone.keywords.some(function (kw) {
      return text.indexOf(kw) !== -1;
    });
  }

  function getFilteredQuestions() {
    var attSet = getAttemptedSet();
    var bmSet = getBookmarkSet();
    var qStr = state.query.trim().toLowerCase();
    var zone = state.region === 'all' ? null : regionZone(state.region);

    return getPaperAndYearPool()
      .filter(function (q) {
        if (state.topic !== 'all' && q.topic !== state.topic) return false;
        if (zone && !matchesRegion(q.text, zone)) return false;
        if (state.unattemptedOnly && attSet.has(q.id)) return false;
        if (state.bookmarkedOnly && !bmSet.has(q.id)) return false;
        if (qStr && q.searchBlob.indexOf(qStr) === -1) return false;
        return true;
      })
      .sort(questionOrder);
  }

  /* Ordering. Year-bearing questions run newest first. The Paper II mapping set
     carries no year by design, so it is ordered alphabetically — and when the
     Mapping topic is selected on its own, alphabetically is the only order. */
  function byText(a, b) {
    return a.text.localeCompare(b.text, 'en', { sensitivity: 'base', numeric: true });
  }

  function questionOrder(a, b) {
    if (state.topic === 'Mapping') return byText(a, b);
    if (!a.year && !b.year) return byText(a, b);
    if (!a.year) return 1;
    if (!b.year) return -1;
    return b.year - a.year;
  }

  /* Ranked horizontal bar chart + per-topic year sparkline.
     Rows are sorted by question count so recurring themes surface at a
     glance; each row keeps data-chart-topic so click-to-filter is unchanged. */
  function renderChart() {
    var wrap = document.getElementById('opt-chart-wrap');
    if (!wrap) return;

    var pool = getPaperAndYearPool();
    var topics = getOrderedTopicsForPaper(state.paper);
    if (!topics.length) {
      wrap.innerHTML = '<p class="muted">No topic data available for this selection.</p>';
      return;
    }

    var counts = {};
    var yearCounts = {};
    topics.forEach(function (t) {
      counts[t] = 0;
      yearCounts[t] = {};
    });
    pool.forEach(function (q) {
      if (typeof counts[q.topic] !== 'number') {
        counts[q.topic] = 0;
        yearCounts[q.topic] = {};
      }
      counts[q.topic] += 1;
      if (q.year) {
        yearCounts[q.topic][q.year] = (yearCounts[q.topic][q.year] || 0) + 1;
      }
    });

    var ranked = topics.slice().sort(function (a, b) {
      return (counts[b] || 0) - (counts[a] || 0) || String(a).localeCompare(String(b));
    });

    var maxCount = Math.max.apply(
      null,
      ranked.map(function (t) { return counts[t] || 0; }).concat([1])
    );

    var yStart = datasetMinYear;
    var yEnd = datasetMaxYear;

    /* Tiny sparkline: one point per year, height = questions that year */
    function sparkline(topic) {
      var w = 56;
      var h = 16;
      var pad = 1.5;
      var vals = [];
      for (var y = yStart; y <= yEnd; y += 1) {
        vals.push(yearCounts[topic][y] || 0);
      }
      var max = Math.max.apply(null, vals.concat([1]));
      var step = vals.length > 1 ? (w - pad * 2) / (vals.length - 1) : 0;
      var pts = vals
        .map(function (v, i) {
          var x = pad + i * step;
          var py = h - pad - (v / max) * (h - pad * 2);
          return x.toFixed(1) + ',' + py.toFixed(1);
        })
        .join(' ');
      return (
        '<svg class="freq-spark" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h +
          '" aria-hidden="true" focusable="false">' +
          '<polyline points="' + pts + '"></polyline>' +
        '</svg>'
      );
    }

    var reduceMotion =
      window.StudyMotion && typeof window.StudyMotion.prefersReducedMotion === 'function'
        ? window.StudyMotion.prefersReducedMotion()
        : false;

    var rowsHtml = ranked
      .map(function (topic, i) {
        var c = counts[topic] || 0;
        var pct = maxCount ? Math.round((c / maxCount) * 100) : 0;
        var isActive = state.topic === topic;

        return (
          '<button type="button" class="freq-row' + (isActive ? ' is-active' : '') + '" ' +
            'data-chart-topic="' + escapeHtml(topic) + '" ' +
            'aria-pressed="' + String(isActive) + '" ' +
            'aria-label="Filter by ' + escapeHtml(topic) + ' (' + c + ' questions)">' +
            '<span class="freq-label"><span class="freq-rank">' + (i + 1) + '</span>' + escapeHtml(topic) + '</span>' +
            '<span class="freq-bar-track" aria-hidden="true">' +
              '<span class="freq-bar-fill" style="transform:scaleX(' + (reduceMotion ? pct / 100 : 0) + ')"></span>' +
            '</span>' +
            '<span class="freq-count">' + c + '</span>' +
            '<span class="freq-spark-wrap" aria-hidden="true">' + sparkline(topic) + '</span>' +
          '</button>'
        );
      })
      .join('');

    wrap.innerHTML =
      /* Column caption: names the year sparkline column, so the chart explains
         itself before the reader reaches the legend at the bottom. */
      '<div class="freq-cols" aria-hidden="true">' +
        '<span>Topic</span>' +
        '<span>' + datasetMinYear + '\u2013' + datasetMaxYear + ' trend</span>' +
      '</div>' +
      '<div class="freq-list" role="group" aria-label="Topic frequency, ranked by question count">' +
        rowsHtml +
      '</div>' +
      '<p class="freq-legend" aria-hidden="true">Ranked by questions asked · sparkline shows the years each topic appeared</p>';

    if (!reduceMotion) {
      requestAnimationFrame(function () {
        wrap.querySelectorAll('.freq-row').forEach(function (row, i) {
          var bar = row.querySelector('.freq-bar-fill');
          var topic = row.getAttribute('data-chart-topic');
          var pct = maxCount ? Math.round(((counts[topic] || 0) / maxCount) * 100) : 0;
          setTimeout(function () {
            bar.style.transform = 'scaleX(' + pct / 100 + ')';
          }, Math.min(i * 14, 200));
        });
      });
    }
  }

  function renderTopicChips() {
    var chipsEl = document.getElementById('opt-topic-chips');
    if (!chipsEl) return;

    var pool = getPaperAndYearPool();
    var counts = {};
    pool.forEach(function (q) {
      counts[q.topic] = (counts[q.topic] || 0) + 1;
    });

    var topics = getOrderedTopicsForPaper(state.paper);
    if (state.topic !== 'all' && topics.indexOf(state.topic) === -1) {
      state.topic = 'all';
    }

    var html =
      '<button type="button" class="chip' + (state.topic === 'all' ? ' is-active' : '') + '" ' +
        'data-topic-chip="all" aria-pressed="' + String(state.topic === 'all') + '">' +
        'All topics (' + pool.length + ')' +
      '</button>' +
      topics
        .map(function (t) {
          var active = state.topic === t;
          return (
            '<button type="button" class="chip' + (active ? ' is-active' : '') + '" ' +
              'data-topic-chip="' + escapeHtml(t) + '" aria-pressed="' + String(active) + '">' +
              escapeHtml(t) + ' (' + (counts[t] || 0) + ')' +
            '</button>'
          );
        })
        .join('');

    chipsEl.innerHTML = html;
  }

  /* The year slider means nothing for a set that carries no year (Mapping), so
     it steps out of the way when the current selection has no dated question. */
  function syncYearControl() {
    var box = document.querySelector('.slider-box');
    if (!box) return;
    var anyYear = allQuestions.some(function (q) {
      if (state.paper !== 'all' && q.paper !== state.paper) return false;
      if (state.topic !== 'all' && q.topic !== state.topic) return false;
      return Boolean(q.year);
    });
    box.style.display = anyYear ? '' : 'none';
  }

  function renderList() {
    var listEl = document.getElementById('opt-list');
    var metaEl = document.getElementById('opt-results-meta');
    if (!listEl) return;

    var filtered = getFilteredQuestions();
    var attSet = getAttemptedSet();
    var bmSet = getBookmarkSet();
    var qTrim = state.query.trim();

    /* Live result count for the sticky filter bar. The year range only makes
       sense when the visible questions carry a year — the mapping set does not. */
    if (metaEl) {
      var anyYear = filtered.some(function (q) { return q.year; });
      metaEl.innerHTML =
        '<strong>' + Math.min(filtered.length, state.visibleLimit).toLocaleString('en-IN') +
        '</strong> of ' + filtered.length.toLocaleString('en-IN') +
        ' shown' +
        (anyYear ? ' · ' + state.minYear + '–' + state.maxYear : ' · alphabetical');
    }

    syncYearControl();

    if (!filtered.length) {
      listEl.innerHTML =
        '<div class="empty-state">' +
          '<h3>No Optional questions match these filters</h3>' +
          '<p>Move the year slider earlier, pick another topic chip, or reset your filters.</p>' +
        '</div>';
      return;
    }

    var sliced = filtered.slice(0, state.visibleLimit);
    var html = sliced
      .map(function (item) {
        var isAtt = attSet.has(item.id);
        var isBm = bmSet.has(item.id);

        /* Mapping rows get their own card: the shared directive reads as a
           muted brief, and the place name is set as a display line with a pin,
           so a place can never be mistaken for the question text. */
        var body = item.place
          ? '<p class="opt-map-task">' + highlightText(item.directive, qTrim) + '</p>' +
            '<p class="opt-place">' +
              '<svg class="opt-place-pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
                'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                '<path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z"></path>' +
                '<circle cx="12" cy="9.6" r="2.5"></circle>' +
              '</svg>' +
              '<span>' + highlightText(item.place, qTrim) + '</span>' +
            '</p>'
          : '<p class="opt-card-text">' + highlightText(item.text, qTrim) + '</p>';

        return (
          '<article class="card opt-card' + (item.place ? ' opt-card--map' : '') +
            (isAtt ? ' is-attempted' : '') + '" tabindex="-1">' +
            '<div class="opt-card-top">' +
              (item.year ? '<span class="tag tag--year">' + item.year + '</span>' : '') +
              '<span class="tag">' + escapeHtml(item.paper) + '</span>' +
              '<span class="tag' + (item.place ? ' tag--map' : '') + '">' + escapeHtml(item.topic) + '</span>' +
              (item.marks ? '<span class="tag">' + escapeHtml(item.marks) + '</span>' : '') +
            '</div>' +
            body +
            '<div class="opt-card-actions">' +
              '<button type="button" class="action-toggle' + (isAtt ? ' is-attempted-on' : '') + '" ' +
                'data-action="attempted" data-id="' + escapeHtml(item.id) + '" aria-pressed="' + String(isAtt) + '">' +
                (isAtt ? '✓ Attempted' : '○ Mark attempted') +
              '</button>' +
              '<button type="button" class="action-toggle' + (isBm ? ' is-bookmark-on' : '') + '" ' +
                'data-action="bookmark" data-id="' + escapeHtml(item.id) + '" aria-pressed="' + String(isBm) + '">' +
                (isBm ? '★ Bookmarked' : '☆ Bookmark') +
              '</button>' +
              (explainHref(item.text)
                ? '<a class="action-toggle opt-explain" href="' + escapeHtml(explainHref(item.text)) + '" ' +
                  'target="_blank" rel="noopener noreferrer" ' +
                  'title="Search this question on Google (opens in a new tab)">' +
                  SEARCH_ICON + '<span>Explain on Google</span></a>'
                : '') +
            '</div>' +
          '</article>'
        );
      })
      .join('');

    if (filtered.length > state.visibleLimit) {
      var remaining = filtered.length - state.visibleLimit;
      html +=
        '<div class="load-more-wrap">' +
          '<button type="button" class="btn btn-secondary" id="opt-load-more">' +
            'Load more (' + remaining + ' remaining)' +
          '</button>' +
        '</div>';
    }

    listEl.innerHTML = html;
    applyDensity();

    var loadBtn = document.getElementById('opt-load-more');
    if (loadBtn) {
      loadBtn.addEventListener('click', function () {
        state.visibleLimit += PAGE_SIZE;
        renderList();
      });
    }
  }

  function renderAll() {
    renderTopicChips();
    renderChart();
    syncMapCard();
    renderList();
    updateFiltersMeta();
  }

  /* ---- Interactive region map -------------------------------------------
     Regions are unions of states. Selecting one filters the list to questions
     whose text names a place or physical feature of that region.
     --------------------------------------------------------------------- */
  var mapBuilt = false;

  function zoneCounts() {
    var pool = getPaperAndYearPool();
    var counts = {};
    var map = window.INDIA_MAP;
    if (!map) return counts;
    map.zones.forEach(function (zone) {
      counts[zone.id] = pool.filter(function (q) {
        return matchesRegion(q.text, zone);
      }).length;
    });
    return counts;
  }

  function syncMapCard() {
    var card = document.getElementById('opt-map-card');
    if (!card) return;

    /* Mapping questions live in Paper II — the map only applies there */
    var applicable = state.paper !== 'Paper I';
    card.hidden = !applicable;

    if (!applicable) {
      if (state.region !== 'all') {
        state.region = 'all';
      }
      return;
    }

    if (!mapBuilt) buildMap();

    var counts = zoneCounts();
    var map = window.INDIA_MAP;

    if (map && Array.isArray(map.zones)) {
      map.zones.forEach(function (zone) {
        var path = card.querySelector('.zone[data-zone="' + zone.id + '"]');
        var label = zone.name + ' — ' + (counts[zone.id] || 0) + ' questions';
        if (path) {
          path.setAttribute('aria-pressed', String(state.region === zone.id));
          path.setAttribute('aria-label', label);
          path.setAttribute('data-label', label);
        }
        var btn = document.getElementById('opt-zone-' + zone.id);
        if (btn) {
          btn.classList.toggle('is-active', state.region === zone.id);
          btn.setAttribute('aria-pressed', String(state.region === zone.id));
          var countEl = btn.querySelector('.legend-btn-count');
          if (countEl) countEl.textContent = counts[zone.id] || 0;
        }
      });
    }

    var resetBtn = document.getElementById('opt-map-reset');
    if (resetBtn) resetBtn.hidden = state.region === 'all';
  }

  function setRegion(id) {
    state.region = state.region === id ? 'all' : id;
    state.visibleLimit = PAGE_SIZE;
    renderAll();
  }

  function buildMap() {
    var svg = document.getElementById('opt-map-svg');
    var legend = document.getElementById('opt-map-legend');
    var map = window.INDIA_MAP;
    if (!svg || !legend || !map) return;

    svg.setAttribute('viewBox', map.viewBox);

    var zonesHtml = map.zones
      .map(function (zone) {
        return (
          '<path class="zone" data-zone="' + zone.id + '" d="' + zone.d + '" ' +
            'role="button" tabindex="0" aria-pressed="false" aria-label="' + escapeHtml(zone.name) + '"></path>'
        );
      })
      .join('');

    var bordersHtml = map.borders
      .map(function (d) {
        return '<path d="' + d + '"></path>';
      })
      .join('');

    svg.innerHTML =
      '<g class="zone-layer">' + zonesHtml + '</g>' +
      '<g class="zone-borders" aria-hidden="true">' + bordersHtml + '</g>';

    legend.innerHTML = map.zones
      .map(function (zone) {
        return (
          '<button type="button" class="legend-btn" id="opt-zone-' + zone.id + '" ' +
            'data-legend-zone="' + zone.id + '" aria-pressed="false">' +
            '<span>' + escapeHtml(zone.name) + '</span>' +
            '<span class="legend-btn-count">0</span>' +
          '</button>'
        );
      })
      .join('');

    /* Region selection: pointer, keyboard and legend buttons */
    svg.addEventListener('click', function (event) {
      var zoneEl = event.target.closest('[data-zone]');
      if (zoneEl) setRegion(zoneEl.getAttribute('data-zone'));
    });

    svg.addEventListener('keydown', function (event) {
      var zoneEl = event.target.closest('[data-zone]');
      if (!zoneEl) return;
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
        event.preventDefault();
        setRegion(zoneEl.getAttribute('data-zone'));
      }
    });

    legend.addEventListener('click', function (event) {
      var btn = event.target.closest('[data-legend-zone]');
      if (btn) setRegion(btn.getAttribute('data-legend-zone'));
    });

    /* Hover tooltip (desktop) and tap tooltip (touch) */
    var tooltip = document.getElementById('opt-map-tooltip');
    var figure = svg.parentElement;

    function showTip(zoneEl, clientX, clientY) {
      if (!tooltip) return;
      var label = zoneEl.getAttribute('data-label') || zoneEl.getAttribute('aria-label');
      tooltip.textContent = label;
      var box = figure.getBoundingClientRect();
      tooltip.style.left = (clientX - box.left) + 'px';
      tooltip.style.top = (clientY - box.top) + 'px';
      tooltip.classList.add('is-visible');
    }

    function hideTip() {
      if (tooltip) tooltip.classList.remove('is-visible');
    }

    svg.addEventListener('pointermove', function (event) {
      var zoneEl = event.target.closest('[data-zone]');
      if (zoneEl) showTip(zoneEl, event.clientX, event.clientY);
      else hideTip();
    });

    svg.addEventListener('pointerleave', hideTip);
    svg.addEventListener('focusin', function (event) {
      var zoneEl = event.target.closest('[data-zone]');
      if (zoneEl) {
        var r = zoneEl.getBoundingClientRect();
        showTip(zoneEl, r.left + r.width / 2, r.top + 12);
      }
    });
    svg.addEventListener('focusout', hideTip);

    var mapReset = document.getElementById('opt-map-reset');
    if (mapReset) {
      mapReset.addEventListener('click', function () {
        state.region = 'all';
        state.visibleLimit = PAGE_SIZE;
        renderAll();
      });
    }

    mapBuilt = true;
  }

  /* Compact summary shown on the collapsed Filters button (Android) */
  function updateFiltersMeta() {
    var meta = document.getElementById('opt-filters-meta');
    if (!meta) return;
    var bits = [];
    bits.push(state.topic === 'all' ? 'all topics' : state.topic);
    if (state.region !== 'all') {
      var zone = regionZone(state.region);
      if (zone) bits.push(zone.name);
    }
    if (state.minYear > datasetMinYear) bits.push('from ' + state.minYear);
    meta.textContent = ' · ' + bits.join(' · ');
  }

  function selectTopic(topicName) {
    state.topic = state.topic === topicName && topicName !== 'all' ? 'all' : topicName;
    state.visibleLimit = PAGE_SIZE;
    renderAll();
  }

  /* --- NEW: density toggle, filter panel toggle and j/k navigation ------ */
  var density = 'comfortable';

  function applyDensity() {
    var listEl = document.getElementById('opt-list');
    if (listEl) listEl.classList.toggle('is-compact', density === 'compact');
  }

  function initPanelToggle() {
    var btn = document.querySelector('[data-panel-toggle]');
    var panel = document.getElementById('opt-filters-panel');
    if (!btn || !panel) return;
    var anchor = 0;

    function sync() {
      var open = btn.getAttribute('aria-expanded') === 'true';
      panel.classList.toggle('is-open', open);
    }

    function close() {
      if (btn.getAttribute('aria-expanded') !== 'true') return;
      btn.setAttribute('aria-expanded', 'false');
      sync();
    }

    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      sync();
      anchor = window.scrollY;
    });

    /* The open panel takes real estate above the list, so it folds away as soon
       as the questions are scrolled — you can never get stuck behind the
       filters. Browsers with scroll anchoring keep the question you were
       reading in place as the panel closes. */
    window.addEventListener('scroll', function () {
      if (btn.getAttribute('aria-expanded') !== 'true') return;
      if (Math.abs(window.scrollY - anchor) > 24) close();
    }, { passive: true });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') close();
    });

    /* "Hide filters" at the bottom of the panel: the obvious way back to the
       questions once the filters are set. */
    Array.prototype.forEach.call(
      panel.querySelectorAll('[data-panel-close]'),
      function (el) {
        el.addEventListener('click', function () {
          close();
          btn.focus();
        });
      }
    );

    /* Start compact on every width: the panel is one tap away behind the
       Filters button, so questions sit above the fold. */
    btn.setAttribute('aria-expanded', 'false');
    sync();
  }

  function initDensity() {
    var buttons = document.querySelectorAll('[data-density]');
    if (!buttons.length) return;
    Array.prototype.forEach.call(buttons, function (btn) {
      btn.addEventListener('click', function () {
        density = btn.getAttribute('data-density') === 'compact' ? 'compact' : 'comfortable';
        Array.prototype.forEach.call(buttons, function (b) {
          var active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        applyDensity();
      });
    });
  }

  function initKeyNav() {
    document.addEventListener('keydown', function (event) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      var tag = (event.target && event.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || event.target.isContentEditable) return;
      if (event.key !== 'j' && event.key !== 'k') return;

      var items = document.querySelectorAll('#opt-list .opt-card');
      if (!items.length) return;

      var idx = Array.prototype.indexOf.call(items, document.activeElement);
      var next = event.key === 'j' ? (idx < 0 ? 0 : idx + 1) : (idx <= 0 ? 0 : idx - 1);
      if (next >= items.length) next = items.length - 1;
      event.preventDefault();
      items[next].focus();
      if (items[next].scrollIntoView) {
        items[next].scrollIntoView({ block: 'center' });
      }
    });
  }

  function initOptional() {
    var listEl = document.getElementById('opt-list');
    allQuestions = normalizeData();

    if (!allQuestions.length) {
      if (listEl) {
        listEl.innerHTML =
          '<div class="empty-state">' +
            '<h3>Geography Optional PYQ data not loaded yet</h3>' +
            '<p>Add <code>data/optional-data.js</code> and reload this page.</p>' +
          '</div>';
      }
      return;
    }

    var years = allQuestions.map(function (q) { return q.year; }).filter(Boolean);
    if (years.length) {
      datasetMinYear = Math.min.apply(null, years);
      datasetMaxYear = Math.max.apply(null, years);
      state.minYear = datasetMinYear;
      state.maxYear = datasetMaxYear;
    }

    var slider = document.getElementById('opt-year-slider');
    var readout = document.getElementById('opt-year-readout');
    if (slider) {
      slider.min = String(datasetMinYear);
      slider.max = String(datasetMaxYear);
      slider.value = String(datasetMinYear);
    }
    if (readout) {
      readout.textContent = state.minYear + ' – ' + state.maxYear;
    }

    updateHeaderStats();
    renderAll();
    initPanelToggle();
    initDensity();
    initKeyNav();

    /* Paper Tabs */
    var paperTabs = document.querySelectorAll('#opt-paper-tabs [data-paper]');
    paperTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var nextPaper = tab.getAttribute('data-paper');
        if (!nextPaper || nextPaper === state.paper) return;
        state.paper = nextPaper;
        state.topic = 'all';
        state.visibleLimit = PAGE_SIZE;
        paperTabs.forEach(function (t) {
          t.setAttribute('aria-selected', String(t === tab));
        });
        renderAll();
      });
    });

    /* Year Slider */
    if (slider) {
      slider.addEventListener('input', function () {
        state.minYear = parseInt(slider.value, 10) || datasetMinYear;
        state.visibleLimit = PAGE_SIZE;
        if (readout) readout.textContent = state.minYear + ' – ' + state.maxYear;
        renderAll();
      });
    }

    /* Search */
    var searchInput = document.getElementById('opt-search');
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(function () {
          state.query = searchInput.value || '';
          state.visibleLimit = PAGE_SIZE;
          renderList();
        }, 150);
      });
    }

    /* Unattempted & Bookmarked Checkboxes */
    var unattBox = document.getElementById('opt-unattempted-only');
    var bmBox = document.getElementById('opt-bookmarked-only');
    if (unattBox) {
      unattBox.addEventListener('change', function () {
        state.unattemptedOnly = unattBox.checked;
        state.visibleLimit = PAGE_SIZE;
        renderList();
      });
    }
    if (bmBox) {
      bmBox.addEventListener('change', function () {
        state.bookmarkedOnly = bmBox.checked;
        state.visibleLimit = PAGE_SIZE;
        renderList();
      });
    }

    /* Topic Chips Delegation */
    var chipsEl = document.getElementById('opt-topic-chips');
    if (chipsEl) {
      chipsEl.addEventListener('click', function (event) {
        var chip = event.target.closest('[data-topic-chip]');
        if (!chip) return;
        selectTopic(chip.getAttribute('data-topic-chip') || 'all');
      });
    }

    /* Chart Bar Click & Keyboard Delegation */
    var chartWrap = document.getElementById('opt-chart-wrap');
    if (chartWrap) {
      chartWrap.addEventListener('click', function (event) {
        var row = event.target.closest('[data-chart-topic]');
        if (!row) return;
        selectTopic(row.getAttribute('data-chart-topic'));
      });
      chartWrap.addEventListener('keydown', function (event) {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        var row = event.target.closest('[data-chart-topic]');
        if (!row) return;
        event.preventDefault();
        selectTopic(row.getAttribute('data-chart-topic'));
      });
    }

    /* Chart Collapse Toggle */
    var chartToggle = document.getElementById('opt-chart-toggle');
    if (chartToggle && chartWrap) {
      chartToggle.addEventListener('click', function () {
        var collapsed = chartWrap.classList.toggle('is-collapsed');
        chartToggle.setAttribute('aria-expanded', String(!collapsed));
        chartToggle.textContent = collapsed ? 'Show chart' : 'Hide chart';
      });
    }

    /* Re-render the chart when its container changes width (window resize,
       phone rotation) so the labels keep their real pixel size */
    if (chartWrap) {
      var lastChartWidth = chartWrap.clientWidth;
      var chartResizeTimer = null;
      window.addEventListener('resize', function () {
        if (chartResizeTimer) clearTimeout(chartResizeTimer);
        chartResizeTimer = setTimeout(function () {
          var nextWidth = chartWrap.clientWidth;
          if (!nextWidth || Math.abs(nextWidth - lastChartWidth) < 24) return;
          lastChartWidth = nextWidth;
          renderChart();
        }, 150);
      });
    }

    /* Reset Filters */
    var resetBtn = document.getElementById('opt-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        state.topic = 'all';
        state.minYear = datasetMinYear;
        state.query = '';
        state.unattemptedOnly = false;
        state.bookmarkedOnly = false;
        state.region = 'all';
        state.visibleLimit = PAGE_SIZE;
        if (slider) slider.value = String(datasetMinYear);
        if (readout) readout.textContent = state.minYear + ' – ' + state.maxYear;
        if (searchInput) searchInput.value = '';
        if (unattBox) unattBox.checked = false;
        if (bmBox) bmBox.checked = false;
        renderAll();
      });
    }

    /* Question Card Action Delegation */
    if (listEl) {
      listEl.addEventListener('click', function (event) {
        var btn = event.target.closest('[data-action]');
        if (!btn || !window.StudyStorage) return;
        var action = btn.getAttribute('data-action');
        var id = btn.getAttribute('data-id');
        if (!id) return;

        if (action === 'attempted') {
          var on = window.StudyStorage.toggleInSet(window.StudyStorage.KEYS.optionalAttempted, id);
          btn.classList.toggle('is-attempted-on', on);
          btn.setAttribute('aria-pressed', String(on));
          btn.textContent = on ? '✓ Attempted' : '○ Mark attempted';
          var card = btn.closest('.opt-card');
          if (card) card.classList.toggle('is-attempted', on);
          updateHeaderStats();
          if (state.unattemptedOnly) renderList();
        } else if (action === 'bookmark') {
          var bmOn = window.StudyStorage.toggleInSet(window.StudyStorage.KEYS.optionalBookmarks, id);
          btn.classList.toggle('is-bookmark-on', bmOn);
          btn.setAttribute('aria-pressed', String(bmOn));
          btn.textContent = bmOn ? '★ Bookmarked' : '☆ Bookmark';
          updateHeaderStats();
          if (state.bookmarkedOnly) renderList();
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initOptional);
  } else {
    initOptional();
  }
})();