/* ==========================================================================
   Prelims question presentation — Chinmaya Patro UPSC Study Desk
   The PYQ bank stores every stem as one flat string: statements, table cells
   and the closing "Select the answer using the code given below :" line all
   run together in a single paragraph. This module rebuilds the layout the
   paper actually printed:

     - a lead line ("Consider the following statements :")
     - statements I. / II. / III. or 1. / 2. / 3. as a marker list
     - "Consider the following pairs" as a two-column table
     - "Match List I with List II" as a two-column table plus the code row
     - explicit "|" tables (Sl. No. | Committee | Objective ...) as a table
     - Assertion (A) / Reason (R) and Statement-I / Statement-II on their own
       lines
     - the ask line and the code footer set apart from the statements
     - "3 1 2 4" style answer codes as lettered columns
     - the instruction words that decide the answer ("not", "only", "except",
       "correctly matched", "select the answer") in heavier type

   Three more jobs, all render-time:

     - stored line breaks. "\n\n" is a paragraph break and a single "\n" a
       line break inside one; both become markup here. A record with no
       newlines at all still goes through the pattern reader above, so a
       flattened stem gets its structure back.
     - maths. Exponents, roots, fractions, <= >= != and pi are set the way the
       CSAT paper prints them, but only in text that already looks like maths;
       everything is substituted into escaped HTML, so a "<" in the source can
       never open a tag.
     - passages. PrelimsFormat.passage() turns a stored CSAT passage into
       paragraphs, keeping any "Passage-I" / "Directions for the following"
       markers as their own lines.

   It only reads the text; the data file is untouched.
   ========================================================================== */

(function () {
  'use strict';

  var ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

  /* The Hindi closing prompt uses the same shapes; the danda is the sentence
     stop that a marker can follow. */
  var ASK_WORDS =
    'Which|In which|In how many|How many|Select|Choose|What|Match|Identify|Arrange|' +
    'Based on the above|Now consider|The correct|Consider the following|' +
    'उपर्युक्त|निम्नलिखित में से|कौन-से|कौन से|कौन|इनमें से|सही कथन';

  /* A sentence stop that can open a new block. The danda (।) and the double
     danda (॥) count, so a Hindi statement list is read as a list. */
  var STOP = '.:;?!\u0964\u0965';

  /* A labelled statement: "Statement-I", "Statement–I" (the 2023 paper prints
     an en dash), "Statement 1" and "Statement-1" all name the same thing, and
     the CSAT reasoning stems label their conclusions the same way. */
  var LABEL_NUM = '(?:I{1,3}|IV|V|VI|VII|VIII|\\d)';
  var LABEL_DASH = '[-\\u2010-\\u2015\\u2212]';
  var LABEL_RE = new RegExp(
    '(?:^|\\s)(' +
      'Statement\\s*' + LABEL_DASH + '?\\s*' + LABEL_NUM + '\\s*:' +
      '|Conclusion\\s*' + LABEL_DASH + '?\\s*' + LABEL_NUM + '\\s*:' +
      '|Assertion\\s*\\(A\\)\\s*:' +
      '|Reason\\s*\\(R\\)\\s*:' +
    ')',
    'g'
  );

  /* A list marker only starts a list where a list can start: at the very
     beginning, or after a sentence terminator, a colon or a closing bracket.
     Without this, "statement I. Next sentence" would look like a marker. */
  var ANCHOR_BEFORE = /[.:;?!)\u0964\u0965]$/;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* Instruction words ----------------------------------------------------
     The words that decide the answer are set in heavier type, the way the
     paper bolds its lead-ins: "not", "only", "except", "correctly matched"
     (and its negatives) and "select the answer". Longest alternative first,
     so "not correctly matched" is taken whole; the leading character is
     captured rather than looked behind, which keeps the regex readable by
     every browser the site supports. A hyphen or a letter either side of a
     match means it is part of a longer word, so "cannot", "nothing" and
     "non-notified" stay plain. */
  var EMPH_RE =
    /(^|[^\w-])(select the answer|not correctly matched|incorrectly matched|correctly matched|except|not|only)(?![\w-])/gi;

  function emph(str) {
    return maths(esc(str).replace(EMPH_RE, '$1<strong class="q-em">$2</strong>'));
  }

  /* Maths ----------------------------------------------------------------
     The CSAT paper prints x2 for x squared, 3/4, √x and <, and the extracted
     text keeps those as plain characters. A substitution only runs when the
     line already reads as maths (a root, an exponent, a comparison or pi), so
     prose is never rewritten. Everything below edits already-escaped text:
     "&lt;=" becomes the ≤ character, never a tag. */
  var MATH_HINT =
    /[\u221a\u2264\u2265\u2260\u00b1^]|\bsqrt\s*\(|&lt;|&gt;|(?:^|[^\w])pi(?:[^\w]|$)|(?:^|[^\d.])\d{1,2}\s*\/\s*\d{1,2}(?![\d/.])/;

  function maths(html) {
    if (!MATH_HINT.test(html)) return html;
    return html
      .replace(/&lt;\s*=/g, '\u2264')
      .replace(/&gt;\s*=/g, '\u2265')
      .replace(/&lt;\s*&gt;/g, '\u2260')
      .replace(/!=/g, '\u2260')
      .replace(/\+\/-/g, '\u00b1')
      .replace(/(^|[^\w])pi(?![\w])/g, '$1\u03c0')
      .replace(/([\w)\u03c0])\s*\*\s*(?=[\w(\u03c0])/g, '$1 \u00d7 ')
      .replace(/\bsqrt\s*\(([^()<>]{1,24})\)/g, '\u221a<span class="q-radicand">$1</span>')
      .replace(/\u221a\(([^()<>]{1,24})\)/g, '\u221a<span class="q-radicand">$1</span>')
      .replace(/\^\{([^{}<]{1,12})\}/g, '<sup>$1</sup>')
      .replace(/\^(-?\d{1,2})(?![\d])/g, '<sup>$1</sup>')
      .replace(/(^|[^\w>])([A-Za-z])([2-4])(?![\w])/g, '$1$2<sup>$3</sup>')
      .replace(
        /(^|[^\d/.])(\d{1,2})\s*\/\s*(\d{1,2})(?![\d/.])/g,
        '$1<span class="q-frac"><span class="q-frac-n">$2</span>' +
          '<span class="q-frac-d">$3</span></span>'
      );
  }

  /* One flat line: the source PDF lost its newlines, so collapse runs of
     whitespace before anything else. */
  function flat(str) {
    return String(str == null ? '' : str).replace(/\s+/g, ' ').trim();
  }

  /* Markers -------------------------------------------------------------- */

  function markerValue(marker, style) {
    if (style === 'roman') return ROMAN.indexOf(marker) + 1;
    if (style === 'letter') return marker.charCodeAt(0) - 64;
    return parseInt(marker, 10);
  }

  function findMarkers(text) {
    var out = [];
    /* "I. India", "1) He/She", "(A) Natrajan", "(i) Urban Micro Enterprises" */
    var re = /(^|[\s:;\u0964\u0965])(?:\(([ivx]{1,4})\)|\(?((?:[IVX]{1,4})|(\d{1,2})|([A-H]))([.)]))\s/g;
    var m;

    while ((m = re.exec(text)) !== null) {
      var start = m.index + m[1].length;
      var pre = text.charAt(start) === '(' ? '(' : '';

      var marker = m[2] || m[3];
      var style = m[2] ? 'roman' : m[4] ? 'num' : m[5] ? 'letter' : 'roman';
      var sep = m[2] ? ')' : m[6];
      var before = text.slice(0, start).replace(/\s+$/, '');

      out.push({
        start: start,
        textStart: re.lastIndex,
        pre: pre,
        marker: marker,
        sep: sep,
        style: style,
        value: markerValue(marker.toUpperCase(), style),
        anchor: !before || ANCHOR_BEFORE.test(before)
      });

      /* Resume just after the closing dot/bracket, so "statement II. 2." still
         offers "2." to the scanner. */
      re.lastIndex = start + pre.length + marker.length + 1;
    }
    return out;
  }

  function markerText(it) {
    return (it.pre || '') + it.marker + (it.sep || '.');
  }

  /* A run is a marker sequence that starts at 1/I/A after a real list break
     and counts up without a gap — "I. II. III." or "1. 2. 3.". Anything else
     is prose. Two shapes start without that break: a "pairs" list, which
     begins straight after its column labels ("... pairs : Plant : Description
     I. Cassava : Woody shrub"), and a statement list whose lead sentence runs
     into the first statement ("... a treaty that 1. limits ... 2. ..."). The
     second only counts when at least two markers follow in sequence, so an
     "Article 1. ... Article 2." in prose cannot open one. A gap of one or two
     numbers is kept inside a run that is already open: the source PDF loses
     the odd statement, and the list still reads correctly with the numbers
     the paper printed. */
  function buildRuns(text) {
    var runs = [];
    var cur = null;
    var marks = findMarkers(text);

    marks.forEach(function (c, i) {
      var startsHere = c.anchor && c.value === 1;

      if (!startsHere && c.value === 1 && c.style !== 'letter') {
        var next = i + 1 < marks.length ? marks[i + 1].start : text.length;
        if (/\s[:—–]\s/.test(text.slice(c.textStart, next))) {
          startsHere = true;
        } else {
          /* Look a few markers ahead: a sentence ending in a number
             ("... face 6. 2. ...") also reads as a marker. */
          var seq = 1;
          var misses = 0;
          for (var k = i + 1; k < marks.length && seq < 2 && misses < 4; k++) {
            if (marks[k].style !== c.style) continue;
            if (marks[k].value === seq + 1) {
              seq += 1;
              misses = 0;
            } else {
              misses += 1;
            }
          }
          startsHere = seq >= 2;
        }
      }

      if (startsHere) {
        cur = { style: c.style, items: [c] };
        runs.push(cur);
      } else if (cur && cur.style === c.style) {
        var prev = cur.items[cur.items.length - 1].value;
        var gap = c.value - prev;
        /* A missing number is only tolerated after a finished sentence, so a
           number inside a sentence ("... the face 5. 3. ...") stays text. */
        if (gap === 1) cur.items.push(c);
        else if (gap > 1 && gap <= 3 && /[.?!:;]$/.test(text.slice(0, c.start).replace(/\s+$/, ''))) {
          cur.items.push(c);
        }
      }
    });

    return runs.filter(function (r) {
      return r.items.length >= 2;
    });
  }

  /* The closing instruction. The bank prints four shapes of it — "Select the
     answer…", "Select the correct answer…", "…using the code given below" and
     "…from the codes given below" — and the old pattern only knew the first,
     so 898 stems kept the footer glued to their last statement. */
  var FOOTER_RE =
    /\b(?:Select|Choose)\s+the\s+(?:correct\s+)?answer\s+(?:using|from)\s+the\s+codes?\s+given\s+below[^?]*[:.?]?\s*$/i;

  /* Splits the tail of a statement list into the statement itself, the ask
     line and the code footer. */
  function splitTail(body) {
    var footer = '';
    var fm = body.match(FOOTER_RE);
    if (fm) {
      footer = flat(fm[0]);
      body = body.slice(0, fm.index);
    }

    var ask = '';
    if (/\?\s*$/.test(flat(body))) {
      /* Prefer a boundary after a sentence terminator ... */
      var re = new RegExp('(?:[' + STOP + ']\\s+)(?=(?:' + ASK_WORDS + '))', 'g');
      var last = -1;
      var m;
      while ((m = re.exec(body)) !== null) {
        last = m.index + m[0].length;
      }

      /* ... and fall back to the bare ask phrase when a statement ended
         without any punctuation at all. */
      if (last <= 0) {
        var plain = new RegExp('\\b(?:' + ASK_WORDS + ')\\b', 'g');
        var found = -1;
        while ((m = plain.exec(body)) !== null) found = m.index;
        if (found > 0) last = found;
      }

      if (last > 0) {
        var candidate = flat(body.slice(last));
        if (candidate.length >= 12) {
          ask = candidate;
          body = body.slice(0, last);
        }
      }
    }

    return { head: flat(body), ask: ask, footer: footer };
  }

  /* Blocks --------------------------------------------------------------- */

  function labelledLines(text) {
    var marks = [];
    var m;
    LABEL_RE.lastIndex = 0;
    while ((m = LABEL_RE.exec(text)) !== null) {
      marks.push({ at: m.index + m[0].length - m[1].length, label: flat(m[1]) });
      LABEL_RE.lastIndex = m.index + m[0].length;
    }
    if (marks.length < 2) return null;

    var pieces = [];
    if (marks[0].at > 0) {
      pieces.push({ label: '', text: flat(text.slice(0, marks[0].at)) });
    }
    marks.forEach(function (mark, i) {
      var from = mark.at + mark.label.length;
      var to = i + 1 < marks.length ? marks[i + 1].at : text.length;
      pieces.push({ label: mark.label, text: flat(text.slice(from, to)) });
    });

    return pieces.filter(function (p) {
      return p.text;
    });
  }

  function paragraphsHtml(text) {
    var labelled = labelledLines(text);
    if (labelled) {
      return labelled
        .map(function (p) {
          return (
            '<p class="q-line">' +
            (p.label ? '<span class="q-line-label">' + esc(p.label) + '</span> ' : '') +
            emph(p.text) +
            '</p>'
          );
        })
        .join('');
    }
    return '<p class="q-para">' + emph(text) + '</p>';
  }

  function textBlockHtml(text) {
    var t = splitTail(text);
    var out = '';
    if (t.head) out += paragraphsHtml(t.head);
    if (t.ask) out += '<p class="q-ask">' + emph(t.ask) + '</p>';
    if (t.footer) out += '<p class="q-foot">' + emph(t.footer) + '</p>';
    return out;
  }

  function listHtml(items) {
    return (
      '<ol class="q-list">' +
      items
        .map(function (it) {
          return (
            '<li><span class="q-marker">' + esc(markerText(it)) + '</span>' +
            '<span class="q-item-text">' + emph(it.text) + '</span></li>'
          );
        })
        .join('') +
      '</ol>'
    );
  }

  function tableHtml(headers, rows, opts) {
    opts = opts || {};
    var html =
      '<div class="q-table-wrap"><table class="q-table' +
      (opts.className ? ' ' + opts.className : '') +
      '">';

    if (headers && headers.length) {
      html +=
        '<thead><tr>' +
        headers
          .map(function (h) {
            return '<th scope="col">' + esc(h) + '</th>';
          })
          .join('') +
        '</tr></thead>';
    }

    html +=
      '<tbody>' +
      rows
        .map(function (row) {
          var cells = row.cells
            .map(function (cell, i) {
              var marker = i === 0 && row.marker
                ? '<span class="q-marker">' + esc(row.marker) + '</span> '
                : '';
              /* A pairs table printed without column labels still gets a real
                 header cell per row: the item itself, as th scope="row". */
              if (i === 0 && opts.rowHeaders) {
                return '<th scope="row">' + marker + emph(cell) + '</th>';
              }
              /* A cell that is nothing but a number is set on the right, so a
                 data table's columns line up on their digits. */
              var numeric =
                !marker && /^[\u20b9$]?\s?[-+(]?\d[\d,.]*\s?%?\)?$/.test(flat(cell));
              return (
                '<td' + (numeric ? ' class="q-cell-value"' : '') + '>' + marker + emph(cell) + '</td>'
              );
            })
            .join('');
          if (row.serial) cells = '<td class="q-cell-num">' + esc(row.serial) + '</td>' + cells;
          return '<tr>' + cells + '</tr>';
        })
        .join('') +
      '</tbody></table></div>';

    return html;
  }

  function codeRowHtml(code) {
    return '<p class="q-foot q-code">' + emph(code) + '</p>';
  }

  /* "Consider the following pairs : Plant : Description" + items ---------- */

  /* Pairs are printed either as "Peak : Range" or as "Peak — Range". */
  var PAIR_SEP = /\s+(?::|—|–)\s+/;

  function pairsTableHtml(leadText, items) {
    var rows = items.map(function (it) {
      var parts = it.text.split(PAIR_SEP);
      if (parts.length < 2) return null;
      return {
        marker: markerText(it),
        cells: [parts[0], parts.slice(1).join(' : ')]
      };
    });

    if (rows.some(function (r) { return !r; })) return null;

    var intro = leadText;
    var headers = null;
    var parts = leadText.split(PAIR_SEP);
    if (parts.length >= 3) {
      headers = parts.slice(-2);
      intro = parts.slice(0, -2).join(' : ') + ' :';
    }

    var html = intro ? '<p class="q-para">' + emph(intro) + '</p>' : '';
    html += tableHtml(headers, rows, { className: 'q-table--pairs', rowHeaders: !headers });
    return html;
  }

  /* Match List I with List II -------------------------------------------- */

  /* The list header is the mention followed by its label in brackets; failing
     that, the last plain mention. "List-I" / "List - I" are both printed. */
  function lastIndexMatching(text, roman) {
    /* Prefer a header with a real label — "List I (Persons)" — over one
       followed by a list marker, "(A)". */
    var at = -1;
    var m;
    var label = new RegExp('List\\s*-?\\s*' + roman + '\\s*\\((?!\\s*[A-Z]\\s*\\))', 'g');
    while ((m = label.exec(text)) !== null) at = m.index;
    if (at !== -1) return at;

    var plain = new RegExp('List\\s*-?\\s*' + roman + '\\b', 'g');
    while ((m = plain.exec(text)) !== null) {
      if (m.index > at) at = m.index;
    }
    return at;
  }

  function matchListHtml(text) {
    if (!/\bmatch\b/i.test(text)) return null;

    var hI = lastIndexMatching(text, 'I');
    var hII = lastIndexMatching(text, 'II');
    if (hI === -1 || hII === -1 || hII <= hI) return null;

    var intro = flat(text.slice(0, hI));
    var segI = text.slice(hI, hII);
    var segII = text.slice(hII);

    var code = '';
    var cm = segII.match(/\bCodes?\s*:\s*(.+)$/i);
    if (cm) {
      code = flat('Code : ' + cm[1]);
      segII = segII.slice(0, cm.index);
    }

    function readList(seg) {
      var all = findMarkers(seg);
      var first = null;
      for (var i = 0; i < all.length; i++) {
        if (all[i].value === 1) {
          first = all[i];
          break;
        }
      }
      if (!first) return null;

      /* Only markers of the list's own shape count — same style, same bracket
         — so "(A) B. P. Mishra" keeps the initial and "V. Thulasidas" stays
         inside a list numbered (A), (B), (C). */
      var marks = all.filter(function (mk) {
        return mk.style === first.style && mk.pre === first.pre && mk.sep === first.sep;
      });
      var start = marks.indexOf(first);

      /* Accept only the next number in the sequence; skip anything else, so an
         initial ("John C. Mather") is never mistaken for the next item. */
      var accepted = [first];
      for (var j = start + 1; j < marks.length; j++) {
        if (marks[j].value === accepted[accepted.length - 1].value + 1) accepted.push(marks[j]);
      }

      var header = flat(seg.slice(0, first.start));
      var items = accepted.map(function (mk, i) {
        var end = i + 1 < accepted.length ? accepted[i + 1].start : seg.length;
        return { pre: mk.pre, marker: mk.marker, sep: mk.sep, text: flat(seg.slice(mk.textStart, end)) };
      });
      return { header: header, items: items };
    }

    var a = readList(segI);
    var b = readList(segII);
    if (!a || !b || a.items.length < 2 || b.items.length < 2) return null;

    var rows = [];
    var n = Math.min(a.items.length, b.items.length);
    for (var i = 0; i < n; i++) {
      rows.push({
        marker: markerText(a.items[i]),
        cells: [a.items[i].text, b.items[i].text]
      });
    }

    var html = intro ? '<p class="q-para">' + emph(intro) + '</p>' : '';
    html += tableHtml([a.header, b.header], rows, { className: 'q-table--match' });
    if (code) html += codeRowHtml(code);
    return html;
  }

  /* Explicit "|" tables -------------------------------------------------- */

  var CELL_MARK = '((?:[IVX]{1,4})|\\d{1,2})';

  /* One cell can hold the end of a header row, a row marker and the start of
     the next row ("It works under I. Directorate of Enforcement"), so it is
     split into the pieces a table needs. */
  function splitCell(raw) {
    var cell = raw;
    var after = null;
    var ma = cell.match(new RegExp('\\s+' + CELL_MARK + '\\.$'));
    if (ma) {
      after = ma[1];
      cell = cell.slice(0, ma.index);
    }

    var mb = cell.match(new RegExp('^' + CELL_MARK + '\\.(?:\\s+|$)'));
    if (mb) {
      return [{ text: flat(cell.slice(mb[0].length)), before: mb[1], after: after }];
    }

    var mm = cell.match(new RegExp('(^|\\s)' + CELL_MARK + '\\.\\s'));
    var lead = mm ? cell.slice(0, mm.index) : '';
    var isLeadIn = /following|Consider|Select|Which of|In how many|How many/i.test(lead);
    if (mm && mm.index <= 160 && !isLeadIn) {
      return [
        { text: flat(cell.slice(0, mm.index)) },
        { text: flat(cell.slice(mm.index + mm[0].length)), before: mm[2], after: after }
      ];
    }

    return [{ text: flat(cell), before: null, after: after }];
  }

  /* The intro line of a table is glued to the first header cell ("… details
     given below: Sl. No."). It is a lead sentence, not a column label. */
  function splitHeaderLead(header) {
    var m = header[0].match(/^(.*:)\s+([^:]{1,30})$/);
    if (!m) m = header[0].match(/^(.*\.)\s+([^:]{1,30})$/);
    if (m && m[1].split(/\s+/).length >= 5) {
      header[0] = m[2];
      return m[1];
    }
    return '';
  }

  /* A cell often carries the start of the next row ("50.0 Bela"): the number
     belongs to this row, the label to the next. The split is only made where a
     cell ends in a digit or a bracket and a short capitalised label follows. */
  function splitGlued(cell) {
    var m = cell.match(/^(.*[\d)%])\s+([A-Z][^:]{0,30})$/);
    if (!m) return [cell];
    return [m[1], m[2]];
  }

  function pipeTableHtml(text) {
    var cells = text.split(/\s*\|\s*/);
    if (cells.length < 4) return null;

    var pieces = [];
    cells.forEach(function (c) {
      splitCell(c).forEach(function (p) {
        pieces.push(p);
      });
    });

    var groups = [];
    var cur = null;
    pieces.forEach(function (p) {
      if (p.before) {
        if (cur) groups.push(cur);
        cur = { cells: [] };
      } else if (!cur) {
        cur = { cells: [] };
      }
      if (p.text) cur.cells.push(p.text);
      if (p.after) {
        groups.push(cur);
        cur = null;
      }
    });
    if (cur) groups.push(cur);

    if (groups.length < 2) return null;

    var header = groups[0].cells.slice();
    var data = groups.slice(1).filter(function (g) {
      return g.cells.length;
    });
    if (!data.length || header.length < 2) return null;

    /* The intro line is glued to the first header cell. */
    var intro = '';
    if (/\s:\s/.test(header[0])) {
      var parts = header[0].split(/\s+:\s+/);
      if (parts.length >= 2 && parts[0].split(' ').length >= 4) {
        intro = parts.slice(0, -1).join(' : ') + ' :';
        header[0] = parts[parts.length - 1];
      }
    }
    if (!intro) intro = splitHeaderLead(header);

    /* Every row must agree with the header, or the pipes were not a table. */
    var cols = data[0].cells.length;
    var consistent = data.every(function (g) {
      return g.cells.length === cols;
    });
    if (!consistent || (header.length !== cols && header.length !== cols + 1)) return null;

    var serial = header.length === cols + 1;
    var headers = serial ? header.slice(1) : header.slice(0, cols);
    if (serial) headers = [header[0] || 'No.'].concat(headers);

    var rows = data.map(function (g, i) {
      var rowCells = g.cells.slice(0, cols);
      while (rowCells.length < cols) rowCells.push('');
      return { cells: rowCells, serial: serial ? String(i + 1) : '' };
    });

    /* A trailing question often rides along in the last cell. */
    var lastRow = rows[rows.length - 1];
    var tail = splitTail(lastRow.cells[cols - 1]);
    if (tail.ask || tail.footer) lastRow.cells[cols - 1] = tail.head;

    var html = intro ? '<p class="q-para">' + emph(intro) + '</p>' : '';
    html += tableHtml(headers, rows, { className: 'q-table--rows' });
    if (tail.ask) html += '<p class="q-ask">' + emph(tail.ask) + '</p>';
    if (tail.footer) html += '<p class="q-foot">' + emph(tail.footer) + '</p>';
    return html;
  }

  /* Stored line breaks ---------------------------------------------------
     HTML collapses newlines, so a stored break has to become markup. The bank
     stores every stem as one flat string, but a hand-written or a future
     record may keep real breaks: "\n\n" is a paragraph break, a single "\n" a
     line break inside one. Normalising happens here, at render time, and the
     stored string is never touched. */
  function normalise(text) {
    return String(text == null ? '' : text)
      .replace(/\r\n?/g, '\n')
      .replace(/\u00a0/g, ' ')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  /* "1. ", "(i) ", "III) ", "(a) " at the start of a stored line. */
  var LINE_MARKER = /^\s*(?:\(([ivx]{1,4})\)|\(([a-h])\)|(\d{1,2}|[IVX]{1,4}|[a-h])([.)]))\s*(?=\S)/;

  function lineMarker(line) {
    var m = String(line).match(LINE_MARKER);
    if (!m) return null;
    var pre = m[1] || m[2] ? '(' : '';
    var marker = m[1] || m[2] || m[3];
    var sep = m[4] || ')';
    var style = /^\d+$/.test(marker)
      ? 'num'
      : /^[IVX]+$/.test(marker) || (pre && /^[ivx]+$/.test(marker))
      ? 'roman'
      : 'letter';
    return {
      pre: pre,
      marker: marker,
      sep: sep,
      style: style,
      value: markerValue(marker.toUpperCase(), style),
      rest: line.slice(m[0].length).trim()
    };
  }

  /* Consecutive stored lines that count up — "1. … 2. … 3. …" — are one list.
     Two is the minimum: a lone "1." is a numbered sentence, not a list. */
  function lineRun(lines, start) {
    var first = lineMarker(lines[start]);
    if (!first) return null;
    var items = [first];
    for (var i = start + 1; i < lines.length; i++) {
      var next = lineMarker(lines[i]);
      if (!next || next.style !== first.style) break;
      if (next.value !== items[items.length - 1].value + 1) break;
      items.push(next);
    }
    return items.length >= 2 ? { items: items } : null;
  }

  /* A line that is nothing but the closing question: "Which of the statements
     given above is/are correct?". It sits on its own stored line, so it is the
     ask, not a paragraph. */
  function isAskLine(text) {
    return (
      /\?\s*$/.test(text) &&
      new RegExp('^(?:' + ASK_WORDS + ')', 'i').test(text)
    );
  }

  /* Lines that are not a list: a lead line, the ask, the code footer. A single
     "\n" is a line break, so the lines stay on their own rows. */
  function proseHtml(lines) {
    var ask = '';
    var footer = '';
    var last = lines[lines.length - 1];
    var tail = splitTail(last);
    if (tail.ask || tail.footer) {
      ask = tail.ask;
      footer = tail.footer;
      last = tail.head;
    } else if (isAskLine(last)) {
      ask = last;
      last = '';
    }
    var body = lines.slice(0, -1);
    if (last) body.push(last);

    var html = body.length
      ? '<p class="q-para">' +
        body
          .map(function (l) {
            return emph(l);
          })
          .join('<br>') +
        '</p>'
      : '';
    if (ask) html += '<p class="q-ask">' + emph(ask) + '</p>';
    if (footer) html += '<p class="q-foot">' + emph(footer) + '</p>';
    return html;
  }

  /* A stored line that opens a labelled statement: "Statement-I:",
     "Assertion (A)", "Reason (R)". */
  var LABEL_LINE = new RegExp(
    '^(?:Statement\\s*' + LABEL_DASH + '?\\s*' + LABEL_NUM +
      '|Conclusion\\s*' + LABEL_DASH + '?\\s*' + LABEL_NUM +
      '|Assertion\\s*\\(A\\)|Reason\\s*\\(R\\))\\s*:',
    'i'
  );

  function linesBlockHtml(rawLines) {
    var lines = rawLines
      .map(function (l) {
        return l.trim();
      })
      .filter(Boolean);
    if (!lines.length) return '';
    if (lines.length === 1) return stemFlat(lines[0]);
    /* A "|" table needs its cells on one line — the pipe reader owns it. */
    if (
      lines.some(function (l) {
        return /\s\|\s/.test(l);
      })
    ) {
      return stemFlat(lines.join(' '));
    }
    /* Assertion (A) / Reason (R) and Statement-I / II each on their own line:
       the label reader sets them as q-line blocks with the label in heavier
       type. */
    if (
      lines.filter(function (l) {
        return LABEL_LINE.test(l);
      }).length >= 2
    ) {
      return textBlockHtml(lines.join(' '));
    }

    var out = '';
    var pending = [];
    var i = 0;

    while (i < lines.length) {
      var run = lineRun(lines, i);
      if (run) {
        var items = run.items.map(function (it) {
          return { pre: it.pre, marker: it.marker, sep: it.sep, text: it.rest };
        });
        var lead = pending.join(' ');
        pending = [];

        /* "Consider the following pairs:" + "Name : Place" lines is a table. */
        var asTable =
          /following pairs/i.test(lead) &&
          items.every(function (it) {
            return PAIR_SEP.test(it.text);
          })
            ? pairsTableHtml(lead, items)
            : null;

        if (asTable) out += asTable;
        else {
          if (lead) out += proseHtml([lead]);
          out += listHtml(items);
        }
        i += run.items.length;
      } else {
        pending.push(lines[i]);
        i += 1;
      }
    }
    if (pending.length) out += proseHtml(pending);
    return out;
  }

  /* A table printed without row numbers — "District | Households | Share" —
     has no marker to cut it into rows, so the row width is read from the grid
     itself: the width that makes every row the same shape, with a label in the
     first column and at least one numeric column beside it. If no width fits,
     the text is not a table and is left exactly as stored. */
  function gridTableHtml(text) {
    if (text.indexOf('|') === -1) return null;

    /* The closing question rides in the last cell: take it out first. */
    var tail = splitTail(text);
    var core = tail.head || text;

    var cells = [];
    core.split(/\s*\|\s*/).forEach(function (c) {
      splitGlued(flat(c)).forEach(function (piece) {
        cells.push(piece);
      });
    });
    if (cells.length < 8) return null;

    var header = null;
    var body = null;
    for (var n = 2; n <= 8; n++) {
      if (cells.length % n !== 0) continue;
      var grid = [];
      for (var i = 0; i < cells.length; i += n) grid.push(cells.slice(i, i + n));
      if (grid.length < 3) continue;
      var rows = grid.slice(1);
      var labelFirst = rows.every(function (r) {
        return r[0] && !/^[\d.,%\u20b9$]+$/.test(r[0]);
      });
      var numeric = rows.some(function (r) {
        return r.slice(1).some(function (c) {
          return /^[\d.,%]+$/.test(c);
        });
      });
      if (labelFirst && numeric) {
        header = grid[0];
        body = rows;
        break;
      }
    }
    if (!header || !body) return null;

    var intro = splitHeaderLead(header);

    var html = intro ? '<p class="q-para">' + emph(intro) + '</p>' : '';
    html += tableHtml(
      header,
      body.map(function (r) {
        return { cells: r };
      }),
      { className: 'q-table--rows' }
    );
    if (tail.ask) html += '<p class="q-ask">' + emph(tail.ask) + '</p>';
    if (tail.footer) html += '<p class="q-foot">' + emph(tail.footer) + '</p>';
    return html;
  }

  /* Generic stem: lead + marker lists + ask + footer ---------------------- */

  function genericHtml(text) {
    var runs = buildRuns(text);
    if (!runs.length) return textBlockHtml(text);

    var out = '';
    var cursor = 0;

    for (var r = 0; r < runs.length; r++) {
      var run = runs[r];
      var runEnd = r + 1 < runs.length ? runs[r + 1].items[0].start : text.length;

      /* Text between the previous list and this one: usually the lead line,
         or the ask line sitting between two lists. */
      var before = splitTail(run.items[0].start > cursor ? text.slice(cursor, run.items[0].start) : '');

      var items = [];
      var tail = { head: '', ask: '', footer: '' };

      run.items.forEach(function (it, i) {
        var end = i + 1 < run.items.length ? run.items[i + 1].start : runEnd;
        var body = text.slice(it.textStart, end);
        if (i === run.items.length - 1) {
          tail = splitTail(body);
          body = tail.head;
        }
        body = flat(body);
        if (body) items.push({ pre: it.pre, marker: it.marker, sep: it.sep, text: body });
      });

      /* "Consider the following pairs" is a two-column table, not a list. */
      var asTable = before.head && /following pairs/i.test(before.head)
        ? pairsTableHtml(before.head, items)
        : null;

      if (asTable) {
        out += asTable;
      } else {
        if (before.head) out += paragraphsHtml(before.head);
        out += listHtml(items);
      }

      if (before.ask) out += '<p class="q-ask">' + emph(before.ask) + '</p>';
      if (before.footer) out += '<p class="q-foot">' + emph(before.footer) + '</p>';
      if (tail.ask) out += '<p class="q-ask">' + emph(tail.ask) + '</p>';
      if (tail.footer) out += '<p class="q-foot">' + emph(tail.footer) + '</p>';

      cursor = runEnd;
    }

    if (cursor < text.length) out += textBlockHtml(text.slice(cursor));
    return out;
  }

  /* A stem with no stored newlines: one flat line, read for its patterns. */
  function stemFlat(t) {
    var ml = matchListHtml(t);
    if (ml) return ml;

    var pt = pipeTableHtml(t);
    if (pt) return pt;

    var gt = gridTableHtml(t);
    if (gt) return gt;

    /* A stray pipe with no rows behind it ("(Indian Army Corps) |
       (Headquarters)") reads as two column labels. */
    return genericHtml(t.replace(/\s\|\s/g, ' / '));
  }

  /* Passages -------------------------------------------------------------
     A CSAT passage is stored once, as one flat string, and shared by every
     question in its group. "Directions for the following …" and "Passage-I"
     are printed as their own lines, so each starts a paragraph; a passage
     with no markers at all is set in paragraphs of about three sentences,
     which is how the paper breaks it. No word is added, removed or reordered.
     The instruction emphasis is left off here: a reading passage should not
     have "not" and "only" picked out in bold. */

  var PASSAGE_MARK =
    /\b(?:Directions?\s+for\s+the\s+following|Passage\s*[-\u2013]?\s*(?:I{1,3}|IV|V|VI|\d))\b/gi;

  var ABBREV =
    /(?:\b(?:Mr|Mrs|Ms|Dr|Prof|Rs|No|St|vs|etc|i\.e|e\.g|viz|cf|Jr|Sr|Fig|Ltd|Co|Pvt|art|Art|Sec|sec)\.|(?:\b[A-Z]\.){2,})$/;

  function sentences(text) {
    var parts = text.match(/[^.!?]+(?:[.!?]+["')\]]*|$)\s*/g) || [text];
    var out = [];
    parts.forEach(function (part) {
      var s = part.trim();
      if (!s) return;
      if (out.length && ABBREV.test(out[out.length - 1])) out[out.length - 1] += ' ' + s;
      else out.push(s);
    });
    return out;
  }

  function paragraphise(text) {
    var parts = sentences(text);
    var words = text.split(/\s+/).length;
    if (words <= 110 || parts.length < 4) return [text];

    var paras = [];
    var cur = [];
    var count = 0;
    parts.forEach(function (s) {
      cur.push(s);
      count += s.split(/\s+/).length;
      if (cur.length >= 3 && count >= 45) {
        paras.push(cur.join(' '));
        cur = [];
        count = 0;
      }
    });
    if (cur.length) paras.push(cur.join(' '));
    return paras;
  }

  function passageParagraphs(text) {
    var src = normalise(text);
    if (!src) return [];

    var chunks = [];
    var last = 0;
    var m;
    PASSAGE_MARK.lastIndex = 0;
    while ((m = PASSAGE_MARK.exec(src)) !== null) {
      if (m.index > last) chunks.push(src.slice(last, m.index));
      last = m.index;
    }
    if (last < src.length) chunks.push(src.slice(last));
    if (!chunks.length) chunks = [src];

    var out = [];
    chunks.forEach(function (chunk) {
      var body = chunk.replace(/\s+/g, ' ').trim();
      if (!body) return;
      if (/^Directions?\s+for\s+the\s+following/i.test(body)) {
        out.push({ text: body, kind: 'directions' });
        return;
      }
      paragraphise(body).forEach(function (p) {
        out.push({ text: p, kind: 'passage' });
      });
    });
    return out;
  }

  function passage(text) {
    return passageParagraphs(text)
      .map(function (p) {
        return (
          '<p class="q-passage-para' +
          (p.kind === 'directions' ? ' q-passage-directions' : '') +
          '">' +
          esc(p.text) +
          '</p>'
        );
      })
      .join('');
  }

  /* Public --------------------------------------------------------------- */

  function stem(text) {
    var src = normalise(text);
    if (!src) return '';

    var blocks = src.split(/\n[ \t]*\n+/);
    var out = '';
    for (var i = 0; i < blocks.length; i++) {
      var block = blocks[i].trim();
      if (!block) continue;
      /* A closing question stored as its own block, after the statements: it is
         the ask line. A stem that is nothing but one question keeps the plain
         stem style, exactly as it renders today. */
      if (out && block.indexOf('\n') === -1 && isAskLine(block)) {
        out += '<p class="q-ask">' + emph(block) + '</p>';
        continue;
      }
      out +=
        block.indexOf('\n') === -1
          ? stemFlat(flat(block))
          : linesBlockHtml(block.split('\n'));
    }
    return out;
  }

  function option(text) {
    var t = flat(text);
    var code = t.match(/^\d(\s+\d){2,}$/);
    if (code) {
      var nums = t.split(/\s+/);
      return (
        '<span class="option-code">' +
        nums
          .map(function (n, i) {
            return (
              '<span class="option-code-cell">' +
              '<span class="option-code-head">' + String.fromCharCode(65 + i) + '</span>' +
              '<span class="option-code-num">' + esc(n) + '</span>' +
              '</span>'
            );
          })
          .join('') +
        '</span>'
      );
    }
    return emph(t);
  }

  window.PrelimsFormat = { stem: stem, option: option, passage: passage };
})();
