/* ==========================================================================
   Math — renders the CSAT formula reference from window.MATH_DATA
   No dependencies beyond the data file. No storage, no scoring, no network:
   the page is a sheet of paper with a search box on it.

   Sections
     1. Small helpers
     2. Rendering the sheet
     3. Filters (topic chips, search, example toggle)
     4. Boot
   ========================================================================== */

(function () {
  'use strict';

  var DATA = window.MATH_DATA;
  if (!DATA || !DATA.topics) return;

  /* ---------------------------------------------------------------------- */
  /* 1. Helpers                                                             */
  /* ---------------------------------------------------------------------- */

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  /* Every authored string is HTML (sup/sub are needed for exponents), so it
     goes in through innerHTML. The data file is ours; nothing from the URL,
     the DOM or storage ever reaches this path. */
  function html(node, markup) {
    node.innerHTML = markup;
    return node;
  }

  /* Plain-text version of an HTML fragment, for the search index only. */
  function plain(markup) {
    var probe = document.createElement('div');
    probe.innerHTML = markup;
    return (probe.textContent || '').replace(/\s+/g, ' ').toLowerCase();
  }

  function normalise(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  /* ---------------------------------------------------------------------- */
  /* 2. Rendering                                                           */
  /* ---------------------------------------------------------------------- */

  var page = document.querySelector('[data-math-page]');
  var sheet = document.querySelector('[data-math-sheet]');
  var empty = document.querySelector('[data-math-empty]');
  var countOut = document.querySelector('[data-math-count]');
  var chipList = document.querySelector('[data-math-chips]');
  var searchInput = document.querySelector('[data-math-search]');
  var exampleToggle = document.querySelector('[data-math-examples]');
  var printButton = document.querySelector('[data-math-print]');

  /* Index of every rendered card, so filtering never touches the DOM's
     structure again — it only flips a hidden flag. */
  var cards = [];

  function buildExample(example) {
    var wrap = el('div', 'math-example');
    wrap.appendChild(el('span', 'math-example-label', 'Worked example'));
    wrap.appendChild(html(el('p', 'math-example-q'), example.q));

    var steps = el('ol', 'math-steps');
    (example.steps || []).forEach(function (step) {
      steps.appendChild(html(el('li'), step));
    });
    wrap.appendChild(steps);

    var answer = el('p', 'math-answer');
    answer.appendChild(el('span', '', 'Answer'));
    answer.appendChild(html(el('b'), example.answer));
    wrap.appendChild(answer);

    return wrap;
  }

  function buildCard(item, topic) {
    var card = el('article', 'math-card');
    card.appendChild(el('h3', '', item.name));
    card.appendChild(html(el('p', 'math-formula'), item.formula));
    if (item.note) card.appendChild(el('p', 'math-note', item.note));
    if (item.example) card.appendChild(buildExample(item.example));

    var haystack = normalise(
      [
        topic.title,
        item.name,
        plain(item.formula),
        item.note || '',
        item.example ? plain(item.example.q) : '',
        item.example ? plain((item.example.steps || []).join(' ')) : '',
        item.example ? plain(item.example.answer) : ''
      ].join(' ')
    );

    cards.push({ node: card, topic: topic.id, text: haystack });
    return card;
  }

  function buildTopic(topic) {
    var section = el('section', 'math-topic');
    section.id = topic.id;
    section.setAttribute('aria-labelledby', topic.id + '-heading');

    var head = el('div', 'math-topic-head');
    head.appendChild(el('span', 'eyebrow', topic.eyebrow));
    var heading = el('h2', '', topic.title);
    heading.id = topic.id + '-heading';
    head.appendChild(heading);
    head.appendChild(el('p', '', topic.blurb));
    section.appendChild(head);

    var grid = el('div', 'math-grid');
    topic.formulas.forEach(function (item) {
      grid.appendChild(buildCard(item, topic));
    });
    section.appendChild(grid);

    return section;
  }

  function renderSheet() {
    var fragment = document.createDocumentFragment();
    DATA.topics.forEach(function (topic) {
      fragment.appendChild(buildTopic(topic));
    });
    sheet.appendChild(fragment);
  }

  function renderChips() {
    var all = el('li');
    all.appendChild(makeChip('All topics', 'all'));
    chipList.appendChild(all);

    DATA.topics.forEach(function (topic) {
      var li = el('li');
      li.appendChild(makeChip(topic.title, topic.id));
      chipList.appendChild(li);
    });
  }

  function makeChip(label, id) {
    var button = el('button', 'math-chip', label);
    button.type = 'button';
    button.setAttribute('data-topic-chip', id);
    button.setAttribute('aria-pressed', id === 'all' ? 'true' : 'false');
    button.addEventListener('click', function () {
      activeTopic = id;
      syncChips();
      applyFilters();
    });
    return button;
  }

  /* ---------------------------------------------------------------------- */
  /* 3. Filters                                                             */
  /* ---------------------------------------------------------------------- */

  var activeTopic = 'all';
  var query = '';

  function syncChips() {
    var buttons = chipList.querySelectorAll('[data-topic-chip]');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute(
        'aria-pressed',
        buttons[i].getAttribute('data-topic-chip') === activeTopic ? 'true' : 'false'
      );
    }
  }

  function applyFilters() {
    var shown = 0;

    cards.forEach(function (card) {
      var topicOk = activeTopic === 'all' || card.topic === activeTopic;
      var textOk = !query || card.text.indexOf(query) !== -1;
      var visible = topicOk && textOk;
      card.node.hidden = !visible;
      if (visible) shown++;
    });

    /* A topic heading is only worth showing if something under it survived. */
    DATA.topics.forEach(function (topic) {
      var section = document.getElementById(topic.id);
      if (!section) return;
      var any = cards.some(function (card) {
        return card.topic === topic.id && !card.node.hidden;
      });
      section.hidden = !any;
    });

    if (countOut) {
      countOut.textContent =
        shown === 0
          ? 'No formula matches'
          : shown + (shown === 1 ? ' formula' : ' formulas') + ' shown';
    }
    if (empty) empty.hidden = shown !== 0;
  }

  function setExamples(show) {
    page.classList.toggle('is-examples-hidden', !show);
    if (exampleToggle) {
      exampleToggle.setAttribute('aria-pressed', show ? 'true' : 'false');
      exampleToggle.textContent = show ? 'Hide worked examples' : 'Show worked examples';
    }
  }

  /* ---------------------------------------------------------------------- */
  /* 4. Boot                                                                */
  /* ---------------------------------------------------------------------- */

  function boot() {
    if (!page || !sheet) return;

    renderSheet();
    renderChips();
    applyFilters();

    /* Live counts in the header: formulas, worked examples, topics. */
    var totalFormulas = cards.length;
    var totalExamples = 0;
    DATA.topics.forEach(function (topic) {
      topic.formulas.forEach(function (item) {
        if (item.example) totalExamples++;
      });
    });
    var formulaOut = document.querySelector('[data-math-total-formulas]');
    var exampleOut = document.querySelector('[data-math-total-examples]');
    var topicOut = document.querySelector('[data-math-total-topics]');
    if (formulaOut) formulaOut.textContent = totalFormulas;
    if (exampleOut) exampleOut.textContent = totalExamples;
    if (topicOut) topicOut.textContent = DATA.topics.length;

    if (searchInput) {
      var timer = null;
      searchInput.addEventListener('input', function () {
        window.clearTimeout(timer);
        timer = window.setTimeout(function () {
          query = normalise(searchInput.value);
          applyFilters();
        }, 90);
      });

      /* Escape clears the box without reaching for the mouse. */
      searchInput.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
          searchInput.value = '';
          query = '';
          applyFilters();
        }
      });

      /* "/" jumps to the search box, the way a reference sheet should. */
      document.addEventListener('keydown', function (event) {
        if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
        var tag = (document.activeElement && document.activeElement.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        event.preventDefault();
        searchInput.focus();
      });
    }

    if (exampleToggle) {
      setExamples(true);
      exampleToggle.addEventListener('click', function () {
        setExamples(page.classList.contains('is-examples-hidden'));
      });
    }

    if (printButton) {
      printButton.addEventListener('click', function () {
        window.print();
      });
    }

    /* A deep link such as /math/#geometry lands with the sticky bar over the
       heading, so re-align once the sections exist. */
    if (location.hash.length > 1) {
      var target = document.getElementById(location.hash.slice(1));
      if (target) {
        window.requestAnimationFrame(function () {
          target.scrollIntoView({ block: 'start' });
        });
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
