# Question text: audit, fix, fixtures and lint

**Date:** 19 December 2026
**Scope:** how a question is rendered on `/prelims-practice/`, `/csat-practice/`
and `/ca-quiz/`. Presentation and tooling only — no question text, option,
answer key, topic or scoring rule was changed in any data file.

---

## 1. Audit

### 1.1 Data files and their schema

| File | Global | Records | Fields |
| --- | --- | --- | --- |
| `data/prelims-data.js` | `window.PRELIMS_DATA` | 3,976 | `id`, `year`, `qno`, `subject`, `topic`, `answer`, `flags[]`, `page`, `question`, `options[{key,text}]` |
| `data/csat-data.js` | `window.CSAT_DATA` | 1,270 | `id`, `year`, `topic`, `n`, `stem`, `options[string]`, `answer`, `passage`, `explanation`, `images[]`, `optionImages[]` |
| `data/ca-quiz-data.js` | `window.CA_QUIZ_DATA` | 4,720 | `id`, `paper`, `month`, `qno`, `topic`, `stem`, `options[string]`, `answer`, `explanation` |

One Prelims record:

```js
{
  id: "upsc-2026-001", year: 2026, qno: 1,
  subject: "Ancient History", topic: "Vedic Period",
  answer: "D", flags: [], page: 1,
  question: "Consider the following assertion : … 1. The Nadi-Sukta of the Rigveda 2. The explorations … 3. The presence … Select the answer using the code given below :",
  options: [{ key: "A", text: "1 only" }, …]
}
```

One CSAT record:

```js
{
  id: "c2011-comprehension-407", year: 2011, topic: "Comprehension", n: 407,
  stem: "According to passage: 1. The objective of inclusive growth … Which of the statements given above are correct?",
  options: ["1 and 2 only", …], answer: "a",
  passage: "Directions for the following 8 (eight) items: … Passage-I For achieving inclusive growth …",
  explanation: "…", images: null, optionImages: null
}
```

**How structure is stored: it is not.** There are **zero newlines** in any of the
9,966 stems (verified: `/\n/` matches 0 records) and zero in any of the 744 CSAT
passages. Statements, pairs tables, "Passage-I" markers and the closing
instruction are all run together on one line, separated by nothing but spaces.
The `|` character survives in 12 stems and is the only structural separator the
extraction kept. Nothing in the data distinguishes a statement list from prose.

Counts that matter:

| Pattern | Records |
| --- | --- |
| `Consider the following statements` | 4,042 |
| `Select the correct answer using the code given below` | 898 |
| `Select the answer using the code given below` | 295 |
| `Which of the statements given above …` | 2,611 |
| `Consider the following pairs` | 168 |
| `Match List …` | 194 |
| `Statement-I` / `Statement I` | 349 / 159 |
| `Assertion (A)` + `Reason (R)` | 140 |
| CSAT questions carrying a `passage` | 744 (124 passages shared by 2+ questions) |

### 1.2 Render code

| Page | Stem | Passage | Options | Verdict |
| --- | --- | --- | --- | --- |
| `/prelims-practice/` | `prelims.js` → `PrelimsFormat.stem()` → `innerHTML` | — | `PrelimsFormat.option()` | structured |
| `/ca-quiz/` | `ca-quiz.js` → `PrelimsFormat.stem()` → `innerHTML` | — | `PrelimsFormat.option()` | structured |
| `/csat-practice/` | `csat.js` → **`stemEl.textContent = q.stem`** | **`passageEl.textContent = q.passage`** | `escapeHtml()` | **flat** |

`assets/js/prelims-format.js` (656 lines) is the real renderer: it reads one flat
string and rebuilds a lead line, a marker list, pairs / match-list / `|` tables,
Statement-I/II lines, the ask line and the code footer, then escapes everything
(`esc()`) before it reaches `innerHTML`. So:

- **Prelims and CA Quiz already use `innerHTML` with escaped text** — no XSS
  hole, and newlines are converted nowhere (there are none to convert).
- **`/csat-practice/` never loaded `prelims-format.js` at all** and writes the
  stem and the passage with `textContent`. That is why a CSAT passage arrives as
  one 448-word block: `white-space: pre-line` on `.q-passage` (csat.css) has
  nothing to act on.

Two concrete renderer bugs found by reading the output, not the code:

1. **The code footer stays glued to the last statement.** `splitTail()` matched
   only `Select the answer using the code given below`. The bank prints
   `Select the correct answer using the code given below` in **898** stems, so
   statement III ended with the instruction inside it. Same for
   `… from the codes given below`.
2. **Statement lists in Hindi are not seen at all.** The marker scanner accepts
   a marker after `[.:;?!)]`; a Devanagari statement ends in a danda (।), so
   `… है। 2. …` never opens a list.

### 1.3 CSS that controls question text

Loaded in this order on every quiz page: `fonts.css` → `tokens.css` →
`base.css` → `prelims.css` → (`csat.css`) → `refresh.css` → `smooth.css` →
`quiz-ui.css`. The last rule wins on equal specificity, and `quiz-ui.css` wins
over `prelims.css` on `.q-stem`:

| Rule | `prelims.css` | `quiz-ui.css` (wins) |
| --- | --- | --- |
| `.q-stem` font | `var(--font-serif)` (Newsreader) | `var(--font-ui)` (Inter) |
| `.q-stem` size | `var(--text-lead)` | `clamp(1.1rem, 1rem + 0.6vw, 1.3rem)`, floor `1.125rem` under 640px |
| `.q-stem` line-height | 1.6 | 1.6 |
| `.q-stem` max-width | `var(--measure)` = 64ch | **100%** |
| `.q-stem` white-space | `pre-line` | `normal` |
| `.q-list li` | grid `2.1rem minmax(0,1fr)` | flex, badge `1.7rem` fixed |
| `.q-para` gap | 0.85rem | 0.8rem |
| `.q-list` gap | 0.5rem | 0.75rem |
| `overflow-wrap` | none anywhere | none anywhere |
| `text-wrap` | none | none |

`csat.css` owns `.q-passage` (serif, 1.02rem, `line-height: 1.6`,
`white-space: pre-line`, `max-height: 34vh`, scroll) and `.review-passage`.
Nothing in the whole stylesheet set sets `overflow-wrap`, `word-break` or a
Devanagari font, and `Inter`/`Newsreader` are Latin-subset files, so Hindi falls
to whatever the OS substitutes.

### 1.4 Root cause of the "flat paragraph"

- **HTML collapses whitespace.** Every newline the source PDF had was already
  destroyed at extraction, so there is nothing for the browser to collapse — the
  data is one long line and the renderer prints one long paragraph.
- **`/csat-practice/` had no formatter on the page.** The stem and the passage
  went in with `textContent`; `white-space: pre-line` cannot help text that has
  no newlines.
- **Passages are stored as a single string** with "Directions…" and "Passage-I"
  markers inline, and were rendered as one block, so a 448-word passage became a
  wall of text with no paragraph to rest on.
- **The code footer was only half recognised.** 898 stems printed the closing
  instruction as part of the last statement, which flattens the visual "ask".
- **The measure was unset.** `.q-stem` inherited `max-width: 100%` of a 720px
  card, so long statements ran to the full width with `line-height: 1.6` and no
  paragraph or statement gap that read as structure.
- **The statement badge had a fixed 1.7rem width**, so `VIII.` overflowed it,
  and the two CSS layers disagreed about list layout (grid vs flex).

### 1.5 Plan that was implemented

1. Keep the stored data untouched; do all structure work at render time.
2. Teach `prelims-format.js` real newlines (`\n\n` = paragraph, `\n` = line
   break) without disturbing its flat-text path.
3. Fix the footer pattern (four shapes) and the danda anchor.
4. Load the formatter on `/csat-practice/` and switch the stem, options and
   passage to it.
5. Add a passage renderer: paragraph markup, "Directions"/"Passage-I" as their
   own lines, unmarked passages set in paragraphs of about three sentences.
6. Show a shared passage once per group, in a `<details>` block that collapses.
7. Add `assets/css/question-text.css` as the last layer: measure, leading,
   gaps, the number column, tables, maths, Devanagari, wrapping.
8. Add `/qa/` (fixtures + a page that renders them with the production renderer
   and CSS at three widths) and `/tools/lint-questions.mjs`.

---

## 2. What changed

### 2.1 Files

| File | Change |
| --- | --- |
| `assets/js/prelims-format.js` | newline handling, footer pattern, danda anchor, Hindi ask words, maths, marker-less tables, `PrelimsFormat.passage()`, `th scope="row"` pairs, numeric cells. Public API kept: `stem`, `option`, plus `passage`. |
| `assets/js/csat.js` | `stemHtml` / `optionHtml` / `passageHtml` helpers; passage block built once per group in a `<details>`; review list shows a passage once per group; stem/options no longer `textContent`. |
| `assets/css/question-text.css` | **new**, loaded last on the three quiz pages and on `/qa/`. |
| `prelims-practice/index.html`, `csat-practice/index.html`, `ca-quiz/index.html` | one `<link>` for the new stylesheet; `csat-practice` also loads `prelims-format.js`; `?v=` bumped. |
| `qa/index.html`, `qa/fixtures.json` | **new**. |
| `tools/lint-questions.mjs`, `tools/sample-messy.json`, `tools/README.md` | **new**. |
| `.gitignore` | **new** — keeps local datasets and lint output untracked. |
| `CHANGELOG.md` | entry for this change. |

No class name, id, data field or event handler was renamed. `#q-stem`,
`#csat-q-stem`, `#csat-q-passage`, `#ca-q-stem`, `.q-stem`, `.q-list`,
`.q-marker`, `.q-item-text`, `.q-ask`, `.q-foot`, `.q-table*`, `.option-btn`,
`.option-key`, `.option-text`, `.q-feedback`, `.palette-btn` and every
`data-*` hook are exactly as they were. `PrelimsFormat.stem` and
`.option` keep their signatures; `.passage` is additive.

### 2.2 Before / after

| Property | Before | After | Where |
| --- | --- | --- | --- |
| Stem font family | Inter (quiz-ui.css, wins over prelims.css) | **Inter — unchanged** | — |
| Stem size | `clamp(1.1rem, 1rem + .6vw, 1.3rem)`, ≥1.125rem under 640px | **unchanged** | — |
| Stem line-height | 1.6 | **1.66** desktop, **1.62** ≤640px | question-text.css |
| Stem max-width | 100% of the card (64ch from prelims.css was overridden) | **`min(100%, 70ch)`** (939.7px measured at 1280) | question-text.css |
| Paragraph gap | 0.8rem | **0.9rem** | question-text.css |
| Statement gap | 0.75rem | **0.62rem** | question-text.css |
| Statement layout | flex; badge `width: 1.7rem` fixed → `VIII.` clipped | **grid, `max-content` number column, badge `min-width: 1.95rem` and grows** | question-text.css |
| `.q-line` gap (Statement-I/II) | 0.55rem | **0.62rem** | question-text.css |
| Ask line margin-top | 1.5rem (1.25rem ≤640px) | **1.25rem** (1rem ≤640px) | question-text.css |
| `overflow-wrap` | not set | **`anywhere`** on every question text container | question-text.css |
| `text-wrap` | not set | **`pretty`** on paragraphs, statements, ask | question-text.css |
| Tables | no sticky header, numbers left-aligned, no row headers | **sticky `thead`, `tabular-nums`, right-aligned numeric cells, `th scope="row"`** | question-text.css + formatter |
| Passage | `textContent`, one block, `white-space: pre-line` | **paragraph markup, "Passage" label, `<details>` collapse, serif 1.72, 68ch** | csat.js + question-text.css |
| Maths | `x2`, `<=`, `1/2`, `pi` printed literally | **`x²`, `≤`, stacked fraction, `√` with overline, `π`, `×`** | formatter + question-text.css |
| Devanagari | Inter → OS substitute, `line-height: 1.6` | **Noto Sans Devanagari / Mukta named first, `line-height: 1.8` for `:lang(hi)`** | question-text.css |
| Trap-word mark | `<mark>` kept its browser default yellow block; cream text on yellow was unreadable | **`background-color: transparent` — the soft underline it was designed to be** | question-text.css |

Measured in headless Chromium on the QA page: stem computed `20.8px / 34.53px`
at 1280 (1.66) and `18.16px / 29.42px` at 360 (1.62).

### 2.3 Renderer behaviour on the real bank

Rendering all 9,966 stems before and after the change:

| | Count |
| --- | --- |
| identical output | 9,101 |
| code footer split off the last statement | 761 |
| pairs table given a real `th scope="row"` | 86 |
| maths set (superscript / fraction / ≤) | 15 |
| numeric table cells right-aligned | 3 |
| anything else | **0** |

No stem throws, no unbalanced tag, no unescaped `<`, no empty output.

---

## 3. The QA page

`/qa/index.html` — hidden (`noindex`, not linked from the nav or any page).

- Renders all 19 fixtures with the production renderer
  (`assets/js/prelims-format.js`) and the production stylesheets.
- Theme switch (light/dark) and a **width switcher: 360 / 768 / 1280 px**. The
  switcher drives an `<iframe>`, because the production layout responds to
  *viewport* media queries — a narrowed `<div>` would not test them.
- Each card carries its `case` label above it, a `checking… / ok / overflow`
  flag, and a `<details>` with the **stored text before rendering**, so the
  before/after is visible on one screen.
- The page measures itself: every card is compared with its own box, and the
  document with the viewport. The header reads e.g.
  `0 of 19 cards overflow · page does not scroll sideways`.

`/qa/fixtures.json` — 19 original questions (written for this page; nothing is
copied from a coaching site or a dataset). Required cases:
`statements-basic`, `statements-wrapping`, `pairs-table`, `assertion-reason`,
`passage-with-3-questions` (3 questions, one 3-paragraph passage stored **once**
under `passages`, referenced by `passageRef`), `data-interpretation-table`
(5 rows × 4 columns), `maths-symbols`, `hindi-only`, `bilingual`. Extras:
`passage-flat-paragraphise`, `maths-roots-and-powers`, `newlines-paragraphs`,
`long-options`, `long-unbroken-string`, `figure-missing-image`,
`straight-quotes`, `single-line-stem`.

Run it locally (fetch is blocked on `file://`):

```bash
python3 -m http.server 8000        # in the repository root
# http://localhost:8000/qa/index.html
```

---

## 4. The lint script

```bash
node tools/lint-questions.mjs data/prelims-data.js
node tools/lint-questions.mjs data/csat-data.js --json /tmp/csat-report.json
node tools/lint-questions.mjs tools/sample-messy.json     # expect exit 1
```

See `tools/README.md` for every code, the severity table, and how to run it on a
third-party dataset kept outside the repository. It is read-only and exits
non-zero only on errors.

Current state of the bank (no data was changed):

| File | Errors | Warnings | Notes |
| --- | --- | --- | --- |
| `prelims-data.js` | 23 — 13 missing keys, 10 duplicate options | 1,773 | 0 |
| `csat-data.js` | 106 — 41 missing keys, 18 broken spacing, 14 no options, 14 unknown keys, 12 duplicate options, 7 empty options | 413 | 713 |
| `ca-quiz-data.js` | 7 — 3 broken spacing, 2 duplicate options, 2 missing keys | 3,850 | 0 |
| `qa/fixtures.json` | **0** | 7 — 6 flat lists and 1 straight quote, both deliberate in a fixture | 0 |

Every warning is presentation debt, not broken data: 5,548 of them are the
"statement list stored flat on one line" note, which is simply what this bank
looks like after PDF extraction. Fixing those is a data project, not a rendering
one — the renderer rebuilds the list either way.

---

## 5. Manual checklist

Run `python3 -m http.server 8000` in the repository root first.

**Desktop (Chrome, Firefox, Safari — 1280px and 1440px)**

- [ ] `/qa/index.html`: header reads `0 of 19 cards overflow · page does not
      scroll sideways`; click 360, 768, 1280 and watch the same line stay true.
- [ ] `statements-basic`: three statements, numbers in pills, wrapped lines sit
      under the text and never under the number.
- [ ] `statements-wrapping`: statement 1 runs 3+ lines and stays aligned.
- [ ] `pairs-table` and `data-interpretation-table`: real tables, header row,
      numbers right-aligned and on a fixed pitch; the table scrolls inside its
      own box, never the page.
- [ ] `assertion-reason`: Statement-I and Statement-II on separate lines with
      the label in bold.
- [ ] `passage-with-3-questions`: one passage, three paragraphs, "Passage" label,
      shown once for the group; collapse it and confirm the next two questions
      keep it collapsed.
- [ ] `maths-symbols` / `maths-roots-and-powers`: `≤ ≥ √ x² π ×` and the stacked
      fraction; no broken layout around them.
- [ ] `hindi-only`: Devanagari in a system Devanagari face, matras not clipped,
      statements numbered.
- [ ] `bilingual`: English block, then the Hindi block, both structured.
- [ ] `long-unbroken-string`: the URL breaks inside the card; no sideways scroll.
- [ ] `figure-missing-image`: the broken figure shows its alt text and does not
      widen the card.
- [ ] Theme toggle: switch to light and back; nothing unreadable, contrast holds.

**Phone (a real device, 360–430px, portrait and landscape)**

- [ ] `/csat-practice/`: start a paper, reach a comprehension question — the
      passage is a labelled, collapsible block with paragraphs, and the stem
      below it keeps its own structure.
- [ ] Move through 3–4 questions of one passage: the block stays, the collapse
      choice survives, the stem starts at the same place each time.
- [ ] Statement lists: tap targets ≥ 44px, no statement number clipped, no
      horizontal scroll anywhere on the page.
- [ ] A question with a pairs table: the table scrolls sideways inside its
      border while the page does not.
- [ ] `/prelims-practice/`: a 2025 statement question — the code footer sits
      below the statements, not inside the last one.
- [ ] `/ca-quiz/`: any paper, first question — same checks.
- [ ] A− / A+ at 130%: text grows, nothing overflows, tables still scroll.
- [ ] Rotate to landscape and back; no clipped matra in the Hindi fixture.
- [ ] Print preview of a question (Ctrl/Cmd+P): the passage prints in full, not
      scrolled, and the table stays inside the page.

---

## 6. Assumptions and what could not be verified

- **Paragraph structure inside a passage is inferred, never stored.** "Directions
  for the following…" and "Passage-I/II" start a paragraph; a passage with no
  markers is cut into paragraphs of about three sentences, at sentence ends
  only, with abbreviations (`Mr.`, `Rs.`, `K.S.`) protected. No word is added,
  removed or reordered, but the paragraph breaks are the renderer's reading of
  the paper, not the data's. The same rule sets the "1/2" → fraction and `x2` →
  `x²` substitutions: they only run in text that already looks like maths, and
  anything uncertain is left exactly as stored.
- **Inter stays the stem face**, because `quiz-ui.css` already wins over
  `prelims.css` today; changing it to Newsreader would be a redesign, not a fix.
  Passages stay serif, as `csat.css` sets them.
- **A pairs table printed without column labels gets no invented header row** —
  it gets `th scope="row"` on the item instead, so it is a real table without
  words that are not in the source.
- **Hindi statement lists now parse**, but Hindi *emphasis* (केवल, नहीं) is not
  bolded: the emphasis list in `prelims-format.js` is English. Left alone
  rather than guessed.
- **The two CSAT data quirks are reported, not fixed**: 41 questions carry no
  key and 713 have no explanation. The lint lists them; the pages already handle
  them (`unscored`).
- **Browser testing.** Verified in headless Chromium 158 (Google Chrome for
  Testing) at 360, 768 and 1280 px: 0 of 19 fixture cards overflow, the document
  never scrolls sideways at any of the three widths, and on the real
  `/csat-practice/` page all 80 questions of the 2011 paper were walked — 32
  carry a passage, 31 render a statement list, and no question widened the page.
  **Not tested:** Safari and Firefox (no build in the sandbox), a real iOS or
  Android device, VoiceOver/NVDA, the print dialog, and 200% browser zoom. Those
  are the items in the checklist above that I could not close myself.
- **`text-wrap: pretty`** is progressive: browsers without it wrap normally.
- The QA page needs a local server (`fetch` on `file://` is blocked); on GitHub
  Pages it works as served.
