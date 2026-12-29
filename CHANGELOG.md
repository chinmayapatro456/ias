## Next question opens at its first line (29 Dec 2026)

Moving on left the page where the last answer was, so the new question opened
part-way down its stem and the reader had to scroll up to find its first line.
Prelims practice had no scroll at all; CSAT and CA quiz scrolled only when a
paper started.

`renderQuestion()` in `assets/js/prelims.js`, `assets/js/csat.js` and
`assets/js/ca-quiz.js` now remembers the index it last drew and, when the index
changes (Next / Previous, the N and P keys, ArrowRight, or a palette jump),
calls `scrollToQuestionTop()` — the top of `.question-stage` back just under
the sticky nav (nav height + 12px), so the year/topic tags and the stem are the
first thing on screen (the topbar with the timer scrolls off above). Answering,
clearing, flagging or bookmarking keeps the same index and never moves the
page. Starting a paper resets the memory so its first question opens at the
top too.

- `prelims.js` → `?v=20261229c` on Prelims practice, `csat.js` → `?v=20261229c`
  on CSAT practice, `ca-quiz.js` → `?v=20261229c` on CA quiz.
- Checked headless at 1280×900 and 390×844 on all three pages: after Next,
  Previous and the N key the question card's top edge sits at 80px from the
  viewport top (68px nav + 12px); selecting an option does not scroll.

## Statement labels: the en dash and digit forms now split into their own lines (29 Dec 2026)

`PrelimsFormat.stem()` read a statement label only as `Statement-I :` with a
hyphen. The 2023 paper prints an en dash — `Statement–I :` — so 15 Prelims
records (2023 Q11, 12, 21, 22, 63, 64, 75, 76, 83–88, 94) came out as one
paragraph with both statements run together. Two other shapes missed the same
reader:

- digit labels — `Statement 1 :` (upsc-2021-097) and `Statement-1:` /
  `Statement 2:` (21 CSAT reasoning records);
- `Conclusion-I:` / `Conclusion-1:` / `Conclusion II:` (9 CSAT records whose
  statements and conclusions all sat in one paragraph).

`LABEL_RE` and `LABEL_LINE` in `assets/js/prelims-format.js` now take a hyphen,
en dash, em dash or minus, and a roman or a digit numeral, and recognise a
Conclusion label beside Statement-I / Assertion (A) / Reason (R). 41 stems
render differently (16 Prelims, 25 CSAT); every other stem is byte-identical.
`ins-2026-10-159` also had `1.Virtual` with no space, so its list never opened —
the space is restored in `data/ca-quiz-data.js`.

- `assets/js/prelims-format.js` → `?v=20261229a` on Prelims practice, CSAT
  practice, CA quiz and `/qa/`; `data/ca-quiz-data.js` → `?v=20261229a` on CA quiz.
- `qa/fixtures.json` gains `fx-20` (`statement-labels-dash`), an en-dash case.

## Prelims 2024 Q62: the dropped statements restored (29 Dec 2026)

`upsc-2024-062` (Government of India Act, 1935) had lost both statements in the
bank: the question read "1. Indian Provinces and Princely States. 2. Which of
the statements given above is/are correct ?" — the second statement was the ask
line and the first was a fragment of statement 1. The printed text is now in
the record:

1. It provided for the establishment of an All India Federation based on the
   union of the British Indian Provinces and Princely States.
2. Defence and Foreign Affairs were kept under the control of the federal
   legislature.

The key stays **A (1 only)**, which matches the printed answer and the
statement analysis. Checked against several PYQ sources that agree word for
word, and rendered through `PrelimsFormat.stem` — lead line, two numbered
statements, ask line. `data/prelims-data.js` bumped to `?v=20261229a` on the
Prelims practice page.

## Explain on Google: accent pill so it reads apart (29 Dec 2026)

The Explain link now wears the terracotta accent instead of the neutral pill
the other actions use, so it is the first thing the eye finds in a row of
Clear / Flag / Bookmark (quiz and review) and Written / Bookmark (Mains) or
Attempted / Bookmark (Optional):

- quiz + review: `color: var(--q-accent)`, `background: var(--q-selected)`,
  border in the accent, weight 700; the dark-theme border rule on
  `.btn-secondary` is more specific than one class, so the dark values are
  restated for `.quiz-explain-btn` (`assets/css/quiz-ui.css`).
- Mains and Optional: the same treatment on `.pyq-explain` / `.opt-explain`
  (`--accent-ink` label, `--accent-soft` fill, `--accent-ink` border).
- Versions bumped to `?v=20261229b` for `quiz-ui.css` (three quiz pages),
  `mains.css` and `optional.css`.

Re-audited at 320, 360 and 390px: the pill is 177×48 in the quiz stage,
175×48 on review cards, 157×44 on Mains and 159×44 on Optional; no overflow,
no clipped text, no undersized targets.

## Mobile audit after the Explain-on-Google links (29 Dec 2026)

Audited the new states at 320, 360 and 390px (touch emulation): the answered
question stage with the Explain link on Prelims, CSAT and CA quiz, the review
list after submitting, and the Mains and Optional lists.

- **Explain links.** 175×48 in the quiz stage and on review cards, 157×44 on
  Mains, 159×44 on Optional — all at or above the 44px target. No sideways
  scroll, no element past the viewport, no clipped text, no page errors at any
  of the three widths.
- **Fixed: 320px palette cells were 43px wide.** The 20-cell question palette
  is five `1fr` columns with an 8px gap, which at 320px left every cell 1px
  under the touch target (pre-existing; identical on the previous commit). The
  gap now tightens to 6px under 340px, so the cells keep their full 44px.
  `assets/css/prelims.css`, bumped to `?v=20261229a` on the four pages that
  load it.
- **Site-wide script (`scripts/audit.js`, 54 page/width rows) unchanged.** The
  two findings it reports are pre-existing and not from these changes: the
  home hero "Mains" link is 41px wide at 360–412px, and three cube faces sit
  left of the viewport at 360–412px.

## Optional PYQs: Explain on Google on every question (29 Dec 2026)

Same link as the Mains list and the practice quizzes. Each `opt-card`'s action
row now ends with an **Explain on Google** pill (`a.action-toggle.opt-explain`)
that opens a Google search for the question text in a new tab. Mapping cards
search the full original line (directive plus place), since that is what the
item's text holds. `assets/js/optional.js`, `assets/css/optional.css`; both
move to `?v=20261229a` on the Optional page.

## Mains PYQs: Explain on Google on every question (29 Dec 2026)

The same search link the practice quiz pages carry, added to the Mains question
list. Each `pyq-item`'s action row now ends with an **Explain on Google** pill
(`a.action-toggle.pyq-explain`) that opens a Google search for the question
text in a new tab. Mains questions have no key, so the link is always visible
rather than waiting for an answer. Query is the item's plain text, whitespace
collapsed and capped at 1,200 characters. `assets/js/mains.js`,
`assets/css/mains.css`; both move to `?v=20261229a` on the Mains page.

## Explain on Google: a search link once a question is answered (29 Dec 2026)

The three practice banks carry answer keys but no explanations, so the quickest
way to check a question is to search it. `assets/js/quiz-ui.js` (shared by the
Prelims, CSAT and CA quiz pages) now adds a small **Explain on Google** link.

- **In the quiz.** The link sits first in the tools row of the question stage
  and stays hidden until an option is picked; clearing the answer hides it
  again. It opens Google in a new tab with the whole question as the query —
  passage, stem and options, whitespace collapsed, capped at 1,200 characters
  (the passage is dropped first, then the options, then the tail of the stem).
- **In the review.** Every review card gets the same link under its options. A
  CSAT card that shares the passage printed on the card above it borrows that
  passage for its query.
- Presentation only: the link reads the rendered question text, so keys,
  scoring and quiz state are untouched. Styling in `assets/css/quiz-ui.css`
  (hidden in print); `quiz-ui.css` and `quiz-ui.js` move to `?v=20261229a` on
  all three pages.

## Mobile audit across the site: small-screen clipping fixed (27 Dec 2026)

Every page was rendered at 320, 360 and 390px (touch emulation, dark theme) and
checked for sideways scroll, elements past the viewport, text clipped by an
overflow-hidden ancestor, undersized tap targets and tab-pill alignment.

- **Home, 320px band facts.** The three-column `.band-facts` grid is narrower
  than the mono coordinate ranges ("8°4′–37°6′ N" is 98px), so the nowrap values
  ran into the next column — "97°25′ E3,214 km". Under 380px the three facts now
  stack into one column. `assets/css/home.css`.
- **Home, 320px exam timeline.** "Interview" clipped at the right edge at
  1.12rem in its 60px column; below 360px the stage names step down to 0.9rem.
  `assets/css/home.css`.
- **About, phones.** The "The numbers as a table" `<summary>` was a 30px tap
  line; it now carries a 44px target below 768px. `assets/css/about.css`.
- **Cache busting.** `base.css`, `nav.js`, `home.css` and `about.css` move to
  `?v=20261227a` in every page that loads them.

Clean at all three widths: no page scrolls sideways, no element crosses the
viewport, no clipped text; the tab pill stays on its active tab on every tab
strip (prelims, csat, ca-quiz, syllabus, optional, about) at 360 and 1280.
Left as is: the cube page's 10px mono chip labels (its own design), the 24px
checkbox inside its 44px syllabus label, and a missing sample image on the
hidden `/qa/` dev page.

## Mobile tab strip: the active pill stays on its tab (27 Dec 2026)

Scope: `assets/js/nav.js` and `assets/css/base.css` only.

On a phone the practice-mode tab strip (Topic Quiz / Year-Wise Paper / Custom
Quiz / Revision) scrolls sideways. The sliding pill was placed with
`getBoundingClientRect()` coordinates inside a scrolled container, so once the
strip had scrolled the pill sat one tab to the left of the selected tab — behind
"Custom Quiz" while "Revision" was active. The pill now adds the strip's
`scrollLeft` / `scrollTop` to its offset, and the edge fade follows both sides:
a left fade when the strip is scrolled away from its start, a right fade while
more tabs remain, neither when the strip fits. Applies to every `.tabs` group in
the site.

## Question text renders with its structure again — statements, pairs, passages, maths (19 Dec 2026)

Scope: `assets/js/prelims-format.js`, `assets/js/csat.js`,
`assets/css/question-text.css` (new), one `<link>` in the three quiz pages,
`qa/` (new), `tools/` (new) and `.gitignore` (new). No data file touched: every
stem, option, answer key, topic and score is exactly as it was.

**What was wrong.** The bank stores every stem as one flat string — 9,966 stems,
zero newlines — so the renderer has to rebuild the structure. `/csat-practice/`
never loaded that renderer at all: it wrote the stem and the passage with
`textContent`, which is why a 448-word CSAT passage arrived as one block. The
code footer pattern only knew `Select the answer using the code given below`, so
the 898 stems that print `Select the correct answer…` kept the instruction glued
to their last statement, and a Hindi list (danda-separated) was never seen as a
list. `.q-stem` also inherited `max-width: 100%` of the card, with no paragraph
or statement rhythm to separate blocks.

- **Newlines.** `\n\n` is a paragraph, `\n` a line break, both at render time
  only. A stem with no newlines takes the old path unchanged: of 9,966 stems,
  9,101 render byte-identical to before. The 865 that differ are 761 footer
  splits, 86 pairs tables that gained `th scope="row"`, 15 maths substitutions
  and 3 numeric cells.
- **Passages.** `PrelimsFormat.passage()` sets "Directions…" and "Passage-I" as
  their own lines and, where a passage carries no markers at all, breaks it into
  paragraphs of about three sentences at sentence ends. `/csat-practice/` shows
  the passage once per group in a `<details>` block, so the reader's collapse
  choice survives the move to the next question of that group.
- **Maths.** Exponents, `sqrt()`, `<=`/`>=`, `!=`, `pi`, `×` and simple fractions
  are set the way the paper prints them — but only inside text that already
  looks like maths, and only into already-escaped HTML, so a `<` in the source
  can never open a tag.
- **`assets/css/question-text.css`** is the last layer on the quiz pages: stem
  `line-height` 1.66 (1.62 on a phone), `min(100%, 70ch)` measure, 0.9rem
  paragraph gap, 0.62rem statement gap, a `max-content` number column so wrapped
  lines hang under the text, sticky table headers with `tabular-nums` and
  right-aligned numbers, `overflow-wrap: anywhere` on every text container,
  `text-wrap: pretty`, a Devanagari font stack with `line-height: 1.8` for
  `:lang(hi)`, and `background-color: transparent` on `.q-trap` — `<mark>` was
  keeping its browser-default yellow block, which put cream text on yellow.
- **`/qa/`** is a hidden page (`noindex`, not in the nav) that renders 19
  original fixtures with the production renderer and CSS, with a light/dark
  switch, a 360/768/1280 px width switcher driven through an iframe (so the real
  media queries fire) and a per-card overflow check.
- **`/tools/lint-questions.mjs`** is a dependency-free, read-only checker for
  missing or duplicate data, unknown keys, placeholder explanations, broken
  spacing, flattened statement lists and answer text leaking into an option.
  `node tools/lint-questions.mjs <file>`, exit 1 on errors.

Verified in headless Chromium at 360, 768 and 1280 px: 0 of 19 fixture cards
overflow, the document never scrolls sideways, and all 80 questions of the 2011
CSAT paper render with no page overflow. Full audit, before/after table and a
manual checklist: `QA-QUESTION-TEXT.md`.

## Fraunces italic takes over the display-italic tier (19 Dec 2026)

Scope: `assets/fonts/` (one new file), `assets/css/fonts.css`,
`assets/css/tokens.css`, `assets/css/base.css`, `assets/css/home.css`,
`cube/index.html`, the font `preload` hints and the `?v=` queries in every page.
No markup, copy, palette value, script or data file touched.

**What changed.** Every italic serif on the site — the `.accent` word in each
`h1`, the standfirsts, the cube face lines, the faint `prep-num` numeral and the
logo mark — now sets in Fraunces instead of Newsreader. Roman headings do not
move: Newsreader still owns them.

- **One new file** — `fraunces-italic-latin.woff2` (80 KB, variable 300–700,
  Latin subset, OFL 1.1). Smaller than the Newsreader italic it displaces.
- **Italic face only, deliberately.** `--font-italic` is the new token:
  `"Fraunces", "Newsreader", "Iowan Old Style", Georgia, serif`. Fraunces is
  registered with `font-style: italic` and nothing else, so a *roman* request
  for the family finds no matching face and falls through to Newsreader. That
  is what keeps `--font-serif` untouched — do not add Fraunces to it, or roman
  headings will render in the italic face.
- **Seven rules repointed** from `var(--font-serif)` to `var(--font-italic)`:
  `.accent` and `.nav-brand-mark .mark-text` in `base.css`; `.cube-face-line`,
  `.band .lead`, `.section-head .lead` and `.prep-num` in `home.css`; and
  `.face__thought` on the cube page, which gets a local `--font-italic` because
  its `--font-display` is roman and must stay so.
- **Preloads** — the Fraunces italic file is preloaded on the nine pages that
  preload fonts. On `index.html` it replaces the `newsreader-italic` hint, which
  is no longer on the critical path; the file stays registered as the fallback.
- **Cache** — `base.css`, `home.css`, `tokens.css` and `fonts.css` all bumped to
  `?v=20261219d` across the twelve pages, so no returning reader keeps the old
  stylesheet.

## The motto band dissolves into the page — no seam above the name (19 Dec 2026)

Scope: `.hero-band` and its plate in `assets/css/home.css`, and the
`home.css?v=` query in `index.html`. No markup, image, palette value, script or
data file touched.

**What changed.** The foot of the banner was faded by an overlay of page
colour (`--bg-page`). An overlay can only ever land on one flat tone, and the
hero paints a warm radial wash behind the band, so the band's last row was
page-white while the row under it was warm: a hairline rule straight across the
page where the banner met the aspirant section. The overlay is gone; the plate
is dissolved by a mask instead, so the foot of the banner is genuinely
transparent and there is nothing to see an edge against, in either theme.

- **`home.css`** — `.hero-band::after` is deleted in both variants (phone and
  `min-width: 768px`). `--hero-band-fade` now holds the stops: opaque through
  the motto, then a long ease-out dissolve over the last half of the band, with
  a later, longer set for the taller `>=768px` banner so the motto stays whole.
  `-webkit-` and standard `mask-image` are both set.
- **No ground under it** — `.hero-band` gives up `background:
  var(--bg-sand-deep)`. The plate always covers the band, and a sand ground
  left at full strength beneath a masked plate would draw the edge back.
- **The mask is on `.hero-band picture`, not on the band** — the "LBSNAA ·
  Mussoorie" pill is a child of the band and sits low in a phone-sized band, so
  masking the band faded the pill out along with the artwork.
- **`index.html`** — `home.css?v=20261219c`, so a cached copy picks up the new
  rule.

**Measured after the pass** in headless Chrome at 390x900 (light) and
1280x800: a pixel column through the band foot shows, before the change, a
single 21/765 step on the band's last row; after, no step above 4 per 4 px from
the motto down into the copy. The same column in the dark theme shows no step
either. The pill keeps its card fill at both widths.

## The theme switch is a button, not a menu (19 Dec 2026)

Scope: the nav markup on the eight pages that carry it, `assets/js/theme.js`,
the theme block in `assets/css/base.css`, and the `theme.js?v=` /
`base.css?v=` queries. No palette value, data file, storage key, question text
or scoring logic touched.

**What changed.** The switch opened a popover with Dark and Light in it, which
meant two taps to change the theme and a menu to read and dismiss on a phone.
The menu is deleted. The button in the nav actions now flips straight to the
other theme on a tap or click and saves it, so one tap is the whole
interaction.

- **Markup** — the `theme-menu` popover and its two options are gone. The
  button loses `aria-haspopup`, `aria-expanded` and `aria-controls`, and its
  label states the action: "Switch to the light theme" on dark, "Switch to the
  dark theme" on light.
- **`theme.js`** — `initMenu()` is replaced by `initToggle()`: one click
  handler that reads the stored theme and applies the other one. The
  outside-click, focus-out, Escape, arrow-key and Home/End handling all go with
  the menu; the button is a button, so Enter and Space come for free.
- **`base.css`** — `.theme-menu`, `.theme-menu[hidden]`, the `theme-menu-in`
  keyframes, every `.theme-option*` rule, `.theme-toggle[aria-expanded="true"]`
  and the reduced-motion menu exception are removed. `.theme-switch` is now
  just the inline-flex wrapper. The glyph still says what a tap gives you: the
  sun on dark, the moon on light.
- **Cached pages** — `theme.js` deletes any `[data-theme-menu]` it finds and
  clears the three popup attributes off the button, so a copy of the page held
  from before this change shows no menu and toggles correctly.

**Measured after the pass** in headless Chrome, `prefers-color-scheme`
emulated to light, on `index` and `csat-practice`: nothing saved → dark, sun
glyph, label "Switch to the light theme", no menu in the DOM, one
`theme-color` meta reading `#16130F`. One tap → `data-theme="light"`,
`cp_theme="light"`, canvas `rgb(250, 248, 245)`, moon glyph, meta `#FAF8F5`.
Second tap → back to dark and `cp_theme="dark"`. Reload keeps whichever was
last set. The same run against the pre-menu `index.html` from commit `473fca2`
shows the old popover removed on load and the button toggling normally.

## Two themes, dark by default — the system option is gone (19 Dec 2026)

Scope: the inline theme script in all twelve pages, the `<html>` element of each,
their `theme-color` metas, the theme menu markup on the eight pages that carry a
nav, `assets/js/theme.js`, one block of dead CSS in `assets/css/base.css`, and
`manifest.json`. No palette value, data file, storage key, question text or
scoring logic touched; the `cp_theme` key is read exactly as before.

**What changed.** The switch had three states — system, light, dark — with no
saved value meaning "follow the device". That third state is deleted. There are
now two themes and dark is the default: a visitor with nothing saved opens the
warm near-black whatever their phone or laptop is set to, and only an explicit
pick of Light moves them to ivory.

- **The inline head script** no longer calls `matchMedia`. It reads `cp_theme`,
  resolves anything that is not `'light'` to dark, writes `data-theme` on the
  `<html>` element and sets `color-scheme` to match. Dark is now also static in
  the markup — every page ships `<html lang="en" data-theme="dark">` — so the
  first frame is dark even before the script runs, and with JavaScript off.
- **`theme.js`** keeps two modes, `['dark', 'light']`, with `DEFAULT = 'dark'`.
  `resolve()`, the `matchMedia` handle, the `prefers-color-scheme` change
  listener and the `data-theme-mode` attribute are all removed: the trigger now
  wears the moon on light and the sun on dark, straight off `data-theme`, and
  there is no third glyph to account for.
- **The menu** lost its System row. It is two options now, Dark first (checked
  by default) then Light.
- **`theme-color`** is one plain meta per page, `#16130F` to start, rewritten by
  the script to the canvas of whichever theme is showing. The second meta,
  scoped to `media="(prefers-color-scheme: dark)"`, is deleted — that was the
  last place the device preference could reach the page, and it is also why an
  OS in dark mode painted dark browser chrome above a light page.
- **`base.css`** drops the `.theme-icon-auto` rules and the two
  `[data-theme-mode="system"]` selectors that drove them.
- **`manifest.json`** `theme_color` goes from `#FAF8F5` to `#16130F`, matching
  the default canvas for the installed-app splash.

**One guard for cached pages.** GitHub Pages holds HTML for ten minutes, so a
tab opened around the deploy keeps the old menu markup — System row and all —
until it is reloaded. `theme.js` now removes any `[data-theme-set="system"]`
option it finds at init, so a stale copy of the page loses that row as soon as
the new script loads. Checked by serving the pre-change `index.html` (commit
`473fca2`) with the new `theme.js`: the menu renders `light, dark` with no
System row, and the page still opens dark.

**Measured after the pass** in headless Chrome, `prefers-color-scheme` emulated
to **light** and to **dark**, on `index`, `csat-practice`, `prelims-practice`
and `cube`:

- Nothing saved, OS light → `data-theme="dark"`, canvas `rgb(22, 19, 15)`, text
  `rgb(246, 241, 233)`, `color-scheme` dark, one meta reading `#16130F`, menu
  `dark:true, light:false`.
- Nothing saved, OS dark → identical. The device preference changes nothing.
- Click Light → `data-theme="light"`, `cp_theme="light"`, meta `#FAF8F5`, menu
  `light:true`; reload keeps light with canvas `rgb(250, 248, 245)`.
- Click Dark → back to dark and `cp_theme="dark"`; reload keeps dark.
- No page carries a `theme-color` meta with a `media` attribute, no
  `data-theme-mode` attribute, no `.theme-icon-auto` element, and no option
  with `data-theme-set="system"`.

## CSAT's maths hand-off takes the highlighted companion strip (19 Dec 2026)

Scope: `csat-practice/index.html` (one class on the `<aside>`, one class on its
action), one scoped rule in `assets/css/csat.css`, and the `csat.css?v=` query
on the two pages that link it. No copy, link target, data file, storage key,
question text or scoring logic touched; the CA bank and the Optional hand-off
are unchanged.

**What changed.** The maths hand-off in the CSAT page header was the plain
companion strip — sand footnote, `--accent-border` hairline on the left, a
secondary outline button — while the Current Affairs hand-off at the top of the
CA bank used `companion-strip--highlight`. Side by side in the dark theme the
two read as different components. The CSAT strip now carries the same
`companion-strip--highlight` modifier and the same `btn-primary btn-sm
btn-arrow` action, so both hand-offs are one component: accent-soft wash, full
accent frame with the 4px left edge, 12px corners, the dotted accent-ink
eyebrow, and the filled accent button.

**The one difference kept.** `--highlight` zeroes its top margin for its
original slot as the first element of a view. On CSAT the strip follows the
marking notice, so `csat.css` restores the `--space-5` gap above it, scoped to
`.page-header .companion-strip--highlight` — only this page puts a companion
strip inside the page header, so the CA bank is untouched.

**Measured after the pass** in headless Chrome at 1400x1000 and 390x844, both
themes, on `csat-practice`: `background-color` `rgb(251, 240, 236)` light /
`rgb(44, 34, 28)` dark, `border-left` 4px `rgb(217, 119, 87)` /
`rgb(224, 139, 106)`, `border-radius` 12px, button fill `rgb(184, 86, 58)` with
white text, eyebrow dot present, 20px gap above the notice, and no horizontal
scroll at 390px.

## Selects: one chevron again, in both themes (19 Dec 2026)

Scope: one rule in `assets/css/refresh.css` and the `refresh.css?v=` query on
all twelve pages. No markup, no colour, type or spacing token, no data file, no
scoring or storage code.

**The bug.** Every dropdown on the site — Exam Year, Subject, Topic, Question
Count, Revision Set, and the paper pickers on CA Quiz, Mains PYQs and CSAT —
drew its chevron as a background image on the `<select>`. In the dark theme the
chevron appeared dozens of times, tiled edge to edge across the control, so the
field read as a box of small v's instead of a dropdown.

**The cause.** `base.css` draws the arrow with three longhands on `.select`:
`background-repeat: no-repeat`, `background-position: right 0.85rem center`,
`background-size: 16px 16px`. `refresh.css` then set the field's colour with the
`background` *shorthand*, and a shorthand resets every one of those longhands
along with the image. In the light theme that silently removed the arrow
altogether; in the dark theme `:root[data-theme="dark"] .select` re-applied the
image — its specificity beats a plain `.select` — but the repeat, position and
size it landed on were the shorthand's defaults, so the single 16px chevron
tiled across the whole field.

**The fix.** `background: var(--bg-card)` becomes `background-color:
var(--bg-card)`, so the longhands in `base.css` survive. Both themes now show
one chevron, 14px in from the right edge, and light theme has the arrow back.

Checked in headless Chrome at 1400x1000, light and dark, on all four pages that
carry a `<select>`: `prelims-practice` (5), `ca-quiz` (3), `mains-pyqs` (4, in
the filters panel) and `csat-practice` (3). Every one reports
`background-repeat: no-repeat`, `background-size: 16px 16px`, height 45px, and
no page errors. The Year-Wise Paper tab, the reported case, was screenshotted
before and after.

## Smoothness pass — app-like navigation, and Home stops loading 3.5 MB (18 Dec 2026)

Scope: two new files (`assets/css/smooth.css`, `assets/js/smooth.js`), one new
data file (`data/desk-counts.js`), one new build script
(`scripts/build-desk-counts.js`), `index.html` (scripts only), `assets/js/home.js`
(count lookup only) and one `<link>` / `<script>` / speculation-rules block per
page. No markup was restructured, no colour, type or spacing token changed, and
no question text, storage key or scoring logic was touched. The desk looks the
same; it moves differently.

**The landing page was the slowest page on the site.** Home printed four
numbers — 227 topics, 1,170 Mains, 1,510 Optional, 3,975 Prelims — and to get
them it loaded `prelims-data.js` (2.2 MB), `mains-data.js` (670 KB) and
`optional-data.js` (350 KB). The totals are now precomputed into
`data/desk-counts.js` (~1 KB) by `scripts/build-desk-counts.js`, which derives
them from the same `/data/*.js` rows with the same rules as
`assets/js/data-counts.js`. `home.js` reads the baked totals first and keeps
`StudyCounts` as the fallback, so the two can never disagree. Every other page
still loads its real data file, unchanged.

Measured on headless Chrome 158, 412x915, CPU throttled 4x, cold profile:

| Home | Before | After |
| --- | --- | --- |
| Bytes over the wire | 4,030 KB | 704 KB |
| DOMContentLoaded | 910 ms | 434 ms |
| Load | 913 ms | 496 ms |
| Desk counts rendered | 227 / 1,170 / 1,510 / 3,975 | identical |

**What changed**

- **Cross-document View Transitions** (`@view-transition { navigation: auto }`).
  Chrome/Edge 126+ and Safari 18.2+ now cross-fade the page body while the
  header is snapshotted on its own (`view-transition-name: site-nav`) and holds
  perfectly still — the app-shell read: same chrome, new content. No white
  flash between pages, and the active-link underline swaps in place like a tab.
- **Speculation Rules prefetch** on all nine content pages: the page under the
  pointer or finger is fetched on `moderate` eagerness, so a click lands on an
  already-warm document. External links, `target="_blank"`, `mailto:`/`tel:` and
  anything marked `data-no-prefetch` are excluded; the two redirect stubs
  (`map/`, `policy-blog/`) and `404.html` carry no rules at all.
- **Prefetch fallback** in `smooth.js` for browsers without the Speculation
  Rules API: `pointerover` / `touchstart` / `focusin` append one
  `<link rel="prefetch">` per destination, capped at 16, skipped entirely when
  the browser reports Save-Data.
- **Navigation progress bar**: a 2 px line at the top edge the same tick a link
  is tapped, creeping to 0.9 and finishing on the next page's `pageshow`. It
  never reaches 100% on its own, so a slow network cannot fake a completed load.
  The existing scroll hairline (`refresh.css` + `motion.js`) is stood down while
  it runs, so the two never paint over each other.
- **The scroll hairline was invisible**: it sat at `z-index: 60`, under the
  sticky header (`--z-nav: 100`). It now shares the navigation layer, so the
  hairline that was built in the last pass finally shows on a scrolled page.
- **Mobile drawer**: drag-to-close (horizontal intent is detected before the
  panel moves, so vertical scrolling inside the menu still works), the panel
  follows the finger, and a flick past 30% of its width or 0.5 px/ms dismisses
  it. Rows now arrive on a 24 ms cascade when the menu opens.
- **Touch press states** extended from `.btn` / `.pressable` to nav links,
  chips, tabs, TOC links, footer links and the question palette, so every tap
  answers inside ~120 ms.
- **Sticky header condensation**: a hairline shadow appears once the page has
  scrolled, driven by one IntersectionObserver on a sentinel — no scroll
  listener, nothing runs per frame.
- **Layout-shift guards**: `scrollbar-gutter: stable` (a short page and a long
  page no longer shift the centred column 15 px sideways when you move between
  them), `scroll-margin-top` on `:target` so anchors land below the nav, and
  `overscroll-behavior: contain` on the drawer, filter bar, tab strips and the
  question palette so a panel at its end does not drag the page.

**Verified**
- All 11 content pages plus `404.html`, `cube/`, `map/` and `policy-blog/`
  loaded in headless Chrome at 412x915 with 4x CPU throttling: **0 console
  errors, 0 exceptions** on every page.
- View Transitions CSS supported, `view-transition-name: site-nav` resolved,
  one speculation-rules block per page, `scrollbar-gutter: stable` applied.
- Clicking Syllabus from Home: progress bar exists and is active in the same
  tick (`scaleX(0.7)`), navigation lands on `/syllabus/index.html`, bar cleared.
- Drawer opens with `aria-hidden="false"`, 10 rows, cascade animation running.
- CLS after the pass: Home 0, About 0, Syllabus 0, CA 0.005, Prelims 0.014,
  Mains 0.029, Optional 0.065 (font swap plus the filter bar filling in). The
  remaining Optional shift is JS-populated filter chrome that settles inside
  1.2 s; it is not affected by this pass and is left as a follow-up.
- Reduced motion: every new animation — view transitions, progress bar, press
  states, drawer cascade — is off under `prefers-reduced-motion: reduce`.

**Follow-ups worth their own pass**
- Split `ca-quiz-data.js` (3.2 MB) and `prelims-data.js` (2.2 MB) per paper and
  fetch them on demand; that is the last real weight on the practice pages.
- Reserve the Optional filter bar's badge row so the last 0.065 CLS goes to zero.

## Companion strip moved atop Current Affairs and highlighted (18 Dec 2026)

Scope: `ca-quiz/index.html` and one new rule block in `assets/css/base.css`
(cache stamp `20261218d` on that page only). No data, storage key, question text
or scoring logic touched; Optional and CSAT keep the plain strip exactly as it
was.

**What changed**
- `ca-quiz/index.html` — the companion-site hand-off moved out of the lobby
  footer and now opens the lobby view, above the Full paper / Subject drill /
  Random drill tabs, so it is read before any practice control. It carries the
  new `companion-strip--highlight` modifier, and its action is the primary
  button instead of the secondary one.
- `assets/css/base.css` — new `.companion-strip--highlight`: accent-soft wash
  instead of the sand footnote, a full `--accent-border` frame with a 4px
  `--accent` left edge, `--radius-md` corners, a soft cast shadow, an
  accent-ink eyebrow with a leading accent dot, body copy in `--ink-primary` at
  `--text-ui`, and a full-width button under 600px. Dark theme keeps its own
  shadow and inherits `--accent-soft` / `--accent-ink`.

**Measured after the pass:** 1440x1000 and 390x844, both themes. Strip is the
first element of `#view-lobby`, above the tabs; 0 horizontal scroll at 390px;
no page errors (only the `file://` font-CORS notices from a local render).

## Visual pass 3 — one shared layer, borrowed from the maths and policy desks (18 Dec 2026)

Scope: one new file, `assets/css/refresh.css`, linked on every page, and a
scroll-progress hairline added to `assets/js/motion.js`. No markup was
restructured, no data file, storage key, question text or scoring logic touched,
and the cube, the hero plate and the nav order are exactly as they were. Cache
stamp for the new sheet: `20261218c`.

The brief was to bring the finish of the maths desk (the refreshed practice site)
and the policy corner into this one. What those two have in common, and this desk
did not, was depth: a warm wash behind the page instead of one flat ivory, cards
that sit above it, and a hairline that says how far down a long page you are.

**What changed**
- `assets/css/refresh.css` — a single override layer, loaded last, so a page still
  works without it. It adds: a two-stop radial wash on `body` (terracotta top
  left, slate top right, both at 7–9% so the ivory still reads as ivory); a
  marker underline instead of the highlighter block behind the italic word in
  every `h1`; 18px card radii with a two-layer cast shadow and a 3px lift on
  hover; 12px controls with an accent focus ring; a translucent, blurred nav with
  a pill for the current page; a segmented look for every tab strip; the same
  warm wash on inner page headers, so Prelims and Syllabus no longer open on a
  flat band; glassy panels for the Today strip, the cube panel and the sticky
  quiz/syllabus bars; and light hairlines in the dark theme, where a 12%-ink
  border was invisible.
- `assets/js/motion.js` — `initScrollProgress()` appends a 2px hairline that
  scales with scroll position and only appears after the first 8px. It creates
  its own element, so no page carries new markup; it is `aria-hidden`, sits under
  the nav, and does nothing if it fails.
- The primary button stays **flat**. The previous pass removed the glossy
  terracotta gradient on purpose; this one gives it a cast shadow and a 1px hover
  lift instead of putting the gradient back.

**Measured after the pass:** 12 pages at 1440×1000 and 390×844, both themes.
`refresh.css` present and applied on 10 of 12 — `map/` and `policy-blog/` are
redirect stubs that navigate away before a stylesheet matters. Scroll progress
live and tracking on the 8 pages that load `motion.js`; `cube/` and `404.html` do
not load it and are single screens, so they get none. **0 console errors**, **no
horizontal scroll at 390px** on any page.

## Visual pass 2 — one button, one badge, no clipped corners (18 Dec 2026)

Scope: `assets/css/{tokens,base,home,about,syllabus,mains,optional,prelims}.css`,
`assets/js/{motion,home,prelims,csat,ca-quiz,optional}.js`, and the markup of
every page (nav markers, companion strips, quiz controls, tab labels). No data
file, no storage key, no question text and no scoring logic changed; the cube's
content and the hero plate are untouched, as before. Cache stamp `20261218b`.

Worked from the second brief (`code.md`). Measured after the pass: **0 contrast
failures** over 11 pages × 3 widths × 2 themes, **no horizontal scroll** at 390px
on any page, **no console errors**, and every flow below exercised end to end.

**Global**
- Reveals are 240ms (was 320) and fire at `-10%` bottom margin, so a section is
  never caught half-faded at the fold. Stagger is capped at 120ms in CSS
  (`min(var(--rd), 120ms)`), so no child waits behind a long chain of delays.
- Count-ups are capped at 300ms (was 700): a factual statistic never shows a
  wrong intermediate number long enough to read.
- One primary button everywhere: the terracotta gradient, inset highlight and
  deep shadow are gone, leaving a flat fill, crisp border and a 1px hover lift
  on Optional, Prelims, CSAT, CA, Mains and Home alike.
- Every `<select>` gets `appearance: none`, a 16px inline chevron 14px from the
  right edge and matching `padding-right`, in both themes.
- The coloured top stripe on the home inventory cards, the home stage cards, the
  About stage cards and the Syllabus paper rings is now an **inset box-shadow**
  instead of an absolutely positioned bar: a 4px bar cannot follow a 14px
  corner, which is what left the notch at each end.
- Counter pills read neutral grey while they are zero (`data-zero` set by the
  page scripts); red/amber now means "there is something to clear", green means
  progress. Applies to Prelims, CA, CSAT and Optional.
- Policy and Map carry a small outbound `↗` in the nav (they hand off to their
  own sites), and Optional, CA and CSAT share one `.companion-strip` pattern.

**Page by page**
- **Home** — the streak is no longer printed twice on the Prelims inventory card;
  hero secondary links are underlined at rest with more room between them; the
  portrait gets a warm matte (multiply wash + slight desaturation) so the cool
  studio backdrop sits in the ivory palette; the LBSNAA pill is aligned to the
  page container instead of the image corner; the timeline connector stops at
  the Interview dot and the step reads "275 marks"; each stage badge takes its
  own card's colour (terracotta / slate / blue); the Tropic of Cancer labels
  carry a 6px halo and Kanyakumari matches the other city labels; the cube face
  chips get room around "Environment".
- **About** — the watermark pin is anchored to the heading block (top-aligned,
  a step inside the container edge) instead of floating mid-header.
- **Syllabus** — the status filters and the expand/collapse actions sit in one
  left-aligned cluster with a hairline between them, and Expand/Collapse are
  text buttons; the header progress reads as one line (count + quiet percent);
  the sticky bar is 96% opaque with a stronger blur so dark buttons cannot
  smear through it.
- **Mains** — question cards are flex columns with `margin-top: auto` on the
  action row, so buttons line up across a two-column row whatever the question
  length; the keyword field gets the spare width and a shorter placeholder; the
  redundant "Hide filters" button is gone (the Filters toggle already does it).
- **Optional** — the topic-frequency chart gains a column caption
  ("1986–2026 trend") over the sparklines, and Notes carries the same outbound
  marker as Solutions.
- **Prelims** — the Answer Key note is full container width; the quiz view has a
  `scroll-margin-top` so the note cannot peek under the sticky nav; Exit is
  separated from Submit by a border and air (and turns danger-red on hover);
  Clear answer is a bordered pill like Flag and Bookmark; the flag is a drawn
  SVG icon whose label still updates; the palette's "current" cell is a single
  ring rather than a ring inside a gap inside a halo.
- **Current Affairs** — the compilations card moved out of the header and became
  a compact strip below the setup card, so Full paper / Subject drill / Random
  drill are above the fold; the Marking note now matches the card width.

**Not done, on purpose** — the sibling sites named in the brief (Policy Corner
at `/policy/`, BharatMap Pro) live in other repositories, so their contrast and
badge work is out of scope for this one.

## Visual pass — a three-state theme, paired fills, and controls you can hit (18 Dec 2026)

Scope: `assets/css/tokens.css`, `assets/css/base.css`, `assets/css/about.css`,
`assets/css/prelims.css`, `assets/css/syllabus.css`, `assets/css/optional.css`,
`assets/js/theme.js`, `assets/js/nav.js`, `assets/js/about.js`, the theme
toggle markup and head script in all twelve pages, `UI-AUDIT-2026-12-18.md`
(new), this file, and the cache stamp, now `20261218a`. No data file, no
storage key, no question text, no syllabus text, no epigram and no hero image
changed. The cube page's markup is untouched; it only inherits the new theme
resolution in its head script.

Findings and measurements are in `UI-AUDIT-2026-12-18.md`; this entry is the
list of changes and the reason for each.

- **Dark theme is no longer a trap for white text.** Six pairs failed AA and
  four more failed in states a crawler does not reach — all of them white text
  on a fill that lifts to a pale colour in dark mode (worst: 1.08:1, the
  Optional map tooltip). The fix is a pair per fill (`--sage-solid` /
  `--sage-on-solid`, `--success-solid` / `--success-on-solid`,
  `--danger-solid` / `--danger-on-solid`, `--ink-muted-solid` /
  `--ink-muted-on-solid`, `--chart-a…e-bg` / `-fg`, `--tooltip-bg` /
  `--tooltip-ink`), and every consumer now takes its label from the pair
  instead of hard-coding `#fff`. Re-crawl: **0 failures** over 11 pages × 3
  widths × 2 themes.
- **The theme switch has three states and follows the device by default.**
  `System` / `Light` / `Dark` in a small menu on the existing button: click,
  arrow keys, Home/End, Escape, outside click and focus-out all work, and the
  trigger wears a half-disc while it is following the device. `cp_theme` still
  stores `light` or `dark`; no key means "system", which is exactly what an
  older visit looks like, so nothing migrates and no progress key is touched.
  The inline head script in each page resolves the same rule before first
  paint, so there is still no flash of the wrong theme.
- **Tap targets.** Footer links 20×44 → 44 tall with a negative margin so the
  row looks identical; the theme button 40 → 44 px; the syllabus checkbox
  20 → 24 px and the Prelims checkboxes 18 → 24 px, each inside a 44 px label
  row. The About page's eleven focusable chart rects (20 px wide, under the
  24 px WCAG 2.2 floor) are no longer focus stops — the same figures are in
  the "numbers as a table" disclosure that already sat under the chart.
- **"CA" is spelled out.** "Current Affairs" in the header strip, the drawer
  and the footer. At 1240 px the strip still ends 62 px short of the theme
  button, so the longer label costs nothing.
- **Tab strips.** At ≤479 px the three Syllabus stage tabs now fit 360 px
  (393 → 326 px of content, no clipped "Optional (Geograph…"). A strip that
  genuinely overflows — the four Prelims tabs — fades its right edge instead
  of cutting a word in half; the fade is a CSS mask, so it cannot swallow a tap.
- **Button system completed.** `.btn-danger` (destructive only),
  `.btn-icon` (square, for labelled icon buttons) and `.btn.is-loading`
  (spinner in place of the icon, label kept for assistive tech).

## The map hand-off points at bharatmap.ai.studio (18 Dec 2026)

Scope: `map/index.html`, `README.md`, this file. No other page, script, style,
data file, storage key or asset changed, so the cache stamp stays `20261216d`.

The atlas moved off GitHub Pages, so the hand-off page was still sending
visitors to the old `chinmayapatro456.github.io/map/` URL.

- **One destination, written in all four places it appears** — the `meta
  refresh`, the `location.replace` target, the canonical link and the manual
  "Open Bharat Map" button now all read
  <https://bharatmap.ai.studio/explore>. The no-JavaScript path (`meta
  refresh`) and the JavaScript path (`location.replace`, which leaves no
  history entry) therefore cannot drift apart.
- **Nothing else moved.** The desk's nav, drawer and footer links still point at
  `map/index.html`; that page remains the single place the destination is
  written, so a future move is still a one-file edit.

## The hero plate follows the theme — an ivory plate for light, the ink plate for dark (16 Dec 2026)

Scope: `index.html` (the hero `<picture>` is now two, one per theme; the head
script writes the preload), `assets/css/home.css` (`.hero-plate` visibility),
eight new `hero-motto-light-*` files under `assets/img/`,
`scripts/build-hero-motto-light.py` (new), `README.md`, this file, and the cache
stamp, now `20261216d`. No other page, data file, storage key or asset changed.

The motto plate was drawn on an ink ground and shipped as one image for both
themes, so a light page opened on a dark slab under an ivory nav. The band now
carries a plate per theme.

- **The light plate is the ink plate re-lit, not a second drawing.** The motto
  is shaped Devanagari type; a hand-drawn copy would never line up with the
  first. `scripts/build-hero-motto-light.py` keeps every pixel's hue and
  saturation and remaps only its lightness — ground to ivory (a shade under
  `--bg-page`, keeping the master's corner vignette and inverting it so the
  chakra and the rules read *darker* than the paper), type to the warm
  near-black of `--ink-primary`. So the chakra, the florals, the rules and the
  motto land on the same coordinates in both themes; nothing moves when the
  theme is switched.
- **The swap is CSS, keyed on `[data-theme="dark"]`** — the attribute the theme
  switch already writes on `<html>` before first paint. No script swaps images,
  so the right plate is painted the first time and the toggle cannot flash the
  wrong one.
- **Only one plate is ever downloaded.** Both `<img>`s are `loading="lazy"`: a
  hidden picture has no layout box, so a light visitor never fetches the dark
  plate and vice versa. The visible plate keeps its priority through the preload
  link, which the head script now writes for the resolved theme (a static
  preload pulled the light plate down on dark pages too).
- **Eight files ship** (720, 1200, 1920, 2560; WebP and AVIF) from the 2560
  master: 48 KB for the largest WebP, 30 KB for the largest AVIF, against 87 KB
  for the dark one — the ivory ground compresses better.
- Each `<img>` carries its own alt text, so the ivory plate is described as an
  ivory plate and the ink plate as a deep ink plate.

## The motto was off-centre by 75 px — centred to the ink, not the advance (16 Dec 2026)

Scope: `assets/img/hero-motto-{720,1200,1920,2560}.{webp,avif}` (rebuilt),
`index.html` (the hero image URLs now carry the cache stamp), `scripts/build-home.py`,
`README.md`, this file, and the stamp, now `20261216c`.

The word was pasted at `centre − layer_width / 2`, and the layer width came from
summing per-glyph advances. For Devanagari that sum is not the width of the
shaped word — the matras and the halant move ink off the advance box — so
शीलं परमं भूषणम् sat **75 px left of the plate's centre** at 1920 wide, which is
what read as "tilted left".

- **Fixed at the source:** every line is now cropped to its own ink bounding box
  before it is pasted, so what is centred is the visible word, not a box padded
  by side bearings. Measured after the rebuild, at 1920 wide: motto ink
  492–1427, centre 959.5 against a plate centre of 960. The eyebrow, the
  transliteration, the translation and the closing ornament land within 1 px of
  the same axis.
- **The motto is larger** now that the measurement is honest: 49 % of the plate
  width (it was 39 % once the advance-width error was removed), height capped at
  24 %.
- **The stack was re-spaced** (gaps 40/30/34/26) because cropping to ink dropped
  the padding each line used to carry, and the lines had closed up.
- **The image URLs carry `?v=` now.** The files kept their names across the
  rebuild, so a returning visitor would otherwise keep the previous plate from
  cache; the stamp is `20261216c` on the stylesheets, the scripts and the four
  hero images.

## Hero band — the UPSC gate photograph replaced by a centred LBSNAA motto plate (16 Dec 2026)

Scope: `index.html` (hero `<picture>`, its preload, the band pill, one comment);
`assets/css/home.css` (the band fade on both breakpoints, the crop anchor, the
portrait ring's pull-up, the mobile pill position); nine deleted banner files and
eight new `hero-motto-*` files under `assets/img/`; `scripts/build-home.py`;
`README.md`, this file, and the cache stamp, now `20261216b`. No data file,
storage key, scoring rule, question or other page was touched.

The hero used to open on a photograph of the author outside the UPSC gate at
Dholpur House. It now opens on a plate carrying the Academy motto —
**शीलं परमं भूषणम्**, *Sheelam Paramam Bhushanam*, "character is the highest
ornament" — centred on the site's own ink ground.

- **Everything is drawn from type and geometry**, so no third-party image,
  licence or hotlink is involved: the motto in Noto Serif Devanagari, the
  transliteration in terracotta, the translation in italic serif, a 24-spoke
  chakra watermark behind the text at 7.5 % opacity, quarter-mandala florals in
  the four corners, and a bead-and-rule ornament closing the plate. The wheel is
  a decorative dharmachakra drawn as line art, **not** the State Emblem, whose
  use is restricted by the Emblem and Names (Prevention of Improper Use) Act,
  1971.
- **The frame is 1920×720 (8:3) and the stack is centred**, so `object-fit:
  cover` crops the plate evenly rather than slicing one side: a phone shows the
  middle ~62 % of the width at full height, a wide desktop crops top and bottom
  evenly. The crop anchor moved from `58 % 30 %` / `62 % 34 %` to `50 % 50 %` on
  every breakpoint for the same reason.
- **The band fade was re-cut** on both breakpoints (0 % until two-thirds, then
  0.16–0.18, 0.5–0.55, page at the foot). The old curve, drawn for a photograph,
  was washing out the transliteration and the translation line.
- **The portrait ring's pull-up** over the band eased from
  `clamp(2.5rem, 5vw, 4rem)` to `clamp(1.25rem, 2.5vw, 2.25rem)`, so it clears
  the closing ornament on a short, wide band.
- **Deleted:** `banner.webp`, `banner-{480,720,967}.{webp,avif}` and the unused
  `banner-backdrop.{webp,avif}` — 671 KB of the photograph and the blur derived
  from it. `banner-share.*` is untouched: it is the designed social card, not
  the photograph.
- **Eight files ship** (720, 1200, 1920 and 2560 wide, WebP and AVIF) from one
  2× master; largest 87 KB, against 201 KB for the old single 967-wide WebP.
- **The band pill** reads "LBSNAA · Mussoorie" and sits at the foot of the band
  on a phone, where it was landing on the eyebrow line.
- `scripts/build-home.py` and the `og:image` references it still wrote to the
  deleted `banner.webp` were repointed at the surviving files.

## Copy pass — page descriptions halved on the six content pages (15 Dec 2026)

Scope: `ca-quiz/`, `prelims-practice/`, `mains-pyqs/`, `optional-pyqs/`,
`csat-practice/` and `syllabus/` `index.html`. Home and About untouched. No data
file, storage key, scoring rule, question or asset stamp was touched.

The leads, notice callouts, card blurbs and footer credits on these pages had grown
into paragraphs — the CA lead alone ran to 80 words and its marking note to 92. Each
block is now roughly half its old length, keeping every fact it carried (paper
counts, marks and negative marking, the two keyless questions, the source credits)
and dropping the restatement around them.

- **CA** — lead 80 → 42 words; marking note 92 → 52; the compilations card copy
  51 → 33; the culture-list note cut to the eight subjects; the footer credit
  62 → 35, with the four source titles kept and the key-checking method in one line.
- **Prelims** — lead 30 → 24; the answer-key note 38 → 27.
- **Mains** — lead 25 → 19.
- **Optional** — lead 30 → 23; the Solutions/Notes note 30 → 15; the region-map
  caption 22 → 18.
- **CSAT** — lead 54 → 36; marking note 69 → 41; the maths row note 32 → 21;
  footer credit 25 → 20.
- **Syllabus** — lead 26 → 17.

The shared footer disclaimer ("Personal open study workspace…") is identical on all
twelve pages, Home and About included, so it is left as it was rather than shortened
on six pages and left long on two.

## Maths and Notes — the two hand-off pages deleted, the links moved to CSAT and Optional (15 Dec 2026)

Scope: `math/` and `notes/` deleted; `csat-practice/index.html` and
`optional-pyqs/index.html` (one outbound row each); `index.html` (the notes
section removed); the nav, drawer and footer on every page; `assets/css/home.css`
(the dead callout rules removed); `assets/css/prelims.css` (one new rule);
`scripts/audit.js`, `README.md`, this file, and the cache stamp, now `20261215m`
in all twelve remaining HTML files. No data file, storage key, scoring rule or
question was touched.

- **`math/` and `notes/` are gone.** Both were hand-off pages: a meta refresh, a
  `window.location.replace`, a manual button and a way back, all to carry a reader
  to a site that is not this one. A page that only says "you are leaving" earns
  its keep once; two of them, in a nav of twelve, do not.
- **CSAT carries the maths link.** Where the page header said "More numeracy:
  CSAT Maths →" in muted prose with an inline style, it now carries the same
  offer as a real row — a primary button, "Open CSAT Maths →", to
  <https://chinmayapatro456.github.io/math/> in the same tab with
  `rel="noopener"`, and beside it the one-line note that says what is behind it:
  the 91 formulas, the 27,640-question SSC and RRB bank, and the 51,018-question
  practice app.
- **Optional carries the notes link.** The `.opt-actions` row that held the
  Solutions button now holds two: Solutions (primary, unchanged) and Notes
  (secondary), pointing at
  <https://lotusarise.com/optional/geography-optional-upsc/> in the same tab. The
  note under them covers both, and still names LotusArise so nobody expects the
  notes to open on the desk.
- **The home page lost its notes section.** "Notes, read on LotusArise" — heading,
  lead, three fact pairs and the "Open the notes" button — is removed, along with
  the `.notes-callout*` rules in `home.css` that styled nothing else. The
  section's own lead line referred the reader to "the Notes entry in the nav",
  which no longer exists; the Optional page is where that door is now.
- **The nav is ten entries, not twelve.** Math and Notes are removed from the
  desktop nav, the mobile drawer and the footer on every page — 48 list items
  across twelve files. What is left runs Home, About, Syllabus, Mains, Optional,
  Prelims, CA, CSAT, Policy, Map. Policy and Map stay: they are the two outbound
  hand-off pages still standing.
- **`.outbound-actions`.** One new rule in `prelims.css`: a wrapping flex row
  (`gap: var(--space-3) var(--space-4)`, `margin-top: var(--space-4)`) so the
  button and its note stack on a phone. Tokens only. It also retires the last
  inline `style` attribute outside `cube/`, the `margin-top` the old numeracy
  paragraph carried.
- **`scripts/audit.js` lost a page.** `math/index.html` is off the audit list; the
  file it named no longer exists, so every run would have failed on it.
- **The cache stamp moved.** `20261215l` → `20261215m`, because `home.css` and
  `prelims.css` changed and the desk ships one stamp across all its pages.

**Checked:** twelve pages at 360, 390, 768, 1280 and 1440 — no horizontal
overflow, no page errors, ten nav entries everywhere; the CSAT button 225×44 on a
phone and 225×46 above 768, the Optional pair wrapping without clipping; every
`math/index.html` and `notes/index.html` reference gone from the tree, and no
`notes-callout` left in the HTML or the CSS.

---

## CA — an outbound link to the current-affairs compilations (15 Dec 2026)

Scope: `ca-quiz/index.html` (one card in the page header),
`assets/css/prelims.css` (three new rules), `README.md`, this file, and the cache
stamp, now `20261215l` in all fourteen HTML files. No data file, storage key,
scoring rule, question or nav entry was touched.

- **One link, and it goes to the reading, not the questions.** Under the marking
  note the page now carries a card headed "Current affairs compilations", with a
  primary button, "Open the compilations →", pointing at
  <https://chinmayapatro456.github.io/current-affairs/> in the same tab with
  `rel="noopener"`. The banks on `ca-quiz/` are questions; that site is what to
  read before answering them.
- **It says what is behind the door.** The copy names the shape of the thing —
  each month's news sorted into the subjects the papers are set from, with the
  angle an answer can take and the source to read — and the note beside the button
  lists the subjects, Prelims pointers and Mains angles. Nothing about the
  destination is claimed that its own README does not already promise.
- **Placement.** End of the page header, above the paper tabs, so the link is seen
  before a quiz is started rather than below a 4,720-question lobby.
- **`.ca-compilations`, `.ca-compilations-copy`, `.ca-compilations-actions`.**
  A `margin-top: var(--space-5)` on the card, a `68ch` measure on the copy, and
  `var(--space-4)` above the action row, which reuses the existing `.start-row`
  flex so it wraps on a phone. Tokens only — no new colour, no new size — so it
  follows the dark theme for free. Scoped to the class, so the other pages that
  share `prelims.css` do not see it.
- **The cache stamp moved.** `20261215k` → `20261215l` on every page, because
  `prelims.css` changed and the desk ships one stamp across all of them.

**Checked:** the card and its button at 360, 390, 768, 1280 and 1440 — no
horizontal overflow (`scrollWidth` equals `clientWidth` at every width), the
button 225×44 at 360 and 225×46 above 768, no page errors, `href` and `rel` as
intended.

---

## Optional — a Solutions link out to the 300+ Score Pack (15 Dec 2026)

Scope: `optional-pyqs/index.html` (one row in the page header),
`assets/css/optional.css` (two new rules), `README.md`, this file, and the cache
stamp, now `20261215k` in all fourteen HTML files. No data file, storage key,
scoring rule, question or nav entry was touched.

- **One outbound link, in the header.** Under the three stat tags the page now
  carries a primary button, "Solutions →", pointing at
  <https://lotusarise.com/optional/geography-optional-300-score-pack/>
  in the same tab with `rel="noopener"`. It sits above the paper tabs, so it is
  seen before the question list rather than buried under it.
- **It says what is behind the door.** Beside the button, in muted sans at
  `--text-sm`: "Model answers to these papers, unit by unit — the Geography
  Optional 300+ Score Pack on LotusArise." The pack is premium content on
  LotusArise, and the line says so by naming the site, so nobody expects the
  answers to open on the desk.
- **`.opt-actions` and `.opt-action-note`.** A wrapping flex row (`gap:
  var(--space-3) var(--space-5)`, `margin-top: var(--space-5)`) that stacks the
  button over the note once 46ch of copy no longer fits beside it. Tokens only —
  no new colour, no new size — so it follows the dark theme for free and needs no
  media query of its own.
- **The cache stamp moved.** `20261215j` → `20261215k` on every page, because
  `optional.css` changed and the desk ships one stamp across all of them.

---

## Notes — the hand-off re-aimed at LotusArise (15 Dec 2026)

Scope: `notes/index.html`, the notes callout in `index.html`, `README.md` and this
file. No data file, storage key, scoring rule, nav entry, CSS or JS was touched,
and the cache stamp stays `20261215j`.

- **The destination changed.** `notes/` now redirects to
  <https://lotusarise.com/optional/geography-optional-upsc/> instead of the
  `chinmayapatro456/notes` site. Canonical, meta refresh, the
  `window.location.replace` target and the fallback button all point at the new
  URL; the mechanism itself is untouched, so the hand-off still fires with
  JavaScript off and still leaves no history entry. The URL was checked and serves
  the LotusArise page "Geography Optional UPSC: Complete Notes of Geography
  Optional".
- **The fallback copy names the site.** The card reads "The geography optional
  notes I read for the exam — physical, human, Indian and environmental geography,
  section by section — are kept on LotusArise, not on the study desk", so a blocked
  redirect still tells the reader where they were going.
- **The home page callout had to follow.** Its three mono facts ("Searchable /
  every paragraph", "By subject / as filed", "Highlights / kept locally") and the
  line "Highlights stay in this browser" described the old local reader and would
  have been false of an external site. The card now reads "Paper I & II · section
  by section", "LotusArise · kept current", "One click · same tab", with "Opens
  lotusarise.com in this tab." under the button. Same markup, same classes, same
  section slot.

---

## UI audit pass — theme parity, one type floor, four motion steps (15 Dec 2026)

Scope: the shared layer and every page that reads it. Prompted by a full audit of
colour, typography, motion and formatting (`UI-AUDIT.md`, in this repo). No data
file, storage key, scoring rule, nav entry or question was touched, and the cache
stamp moves to `20261215j` so returning visitors get the new CSS and JS.

- **The GS Cube joins the design system.** `cube/index.html` carried its own
  palette and followed `prefers-color-scheme`, so the theme switch never reached
  it, and its ivory (`#f3ece0`) sat a visible step away from the desk's
  (`#FAF8F5`). The local `:root` block is gone; the page loads `tokens.css`, maps
  its surfaces and ink onto the shared tokens, and reads `data-theme` through the
  same pre-paint script every other page carries. Its six subject hues are now
  tokens (`--subject-history` … `--subject-env`) with dark variants, so the cube
  keeps its six colours and gains theme parity.
- **One floor under micro-type.** Thirty-two declarations sat below the type
  scale — `0.64rem` to `0.72rem`, down to 10.24px, carrying real words at 4.66:1.
  They now use `--text-2xs` (0.7rem / 11.2px), a single step under `--text-xs`.
  `--text-h4` also joins the fluid ramp, because a fixed 1.12rem could end up
  smaller than the body copy under it at wide widths.
- **Four motion steps, and nothing between them.** `--dur-1…4` (120 / 200 / 320 /
  560ms) replace twenty ad-hoc durations; `--dur-fast`, `--dur-med`, `--dur-slow`
  and `--dur-reveal` are now aliases, so no component had to change. The About
  page's chart build is the deliberate exception — its sequence is staged over a
  second on purpose and is left alone. The reduced-motion block now zeroes the
  four steps, which the aliases inherit.
- **Nothing animates layout.** The topic-frequency bars and the sliding tab pill
  both transitioned `width`, which relayouts every frame. Both now animate
  `scaleX` (the bars' `transform-origin: left center` was already declared and
  unused). On the Optional page that removes twenty simultaneous relayouts.
- **The About heading paints with the page.** `rise-in` started the `h1` at
  `opacity: 0` with `animation-fill-mode: both`, so the LCP element was invisible
  until 620ms. The keyframes now move the transform only.
- **The hero image is fetched once.** The preload named the WebP while
  `<picture>` offered AVIF first, so modern browsers downloaded both — 307 KB for
  one photograph. The preload now declares `type="image/avif"` with `imagesrcset`
  and `imagesizes`. The Newsreader italic (the accent word in every page header)
  and JetBrains Mono are preloaded too, so the largest type on the page stops
  changing shape after it paints.
- **The browser chrome follows the page.** Both `theme-color` metas are now
  written from the resolved theme on every page, so a light page on a dark-OS
  machine no longer gets `#16130F` chrome above an ivory canvas. The cube page
  gained both metas; it had none.
- **Smaller corrections.** `manifest.json` asks for `#FAF8F5`, not the
  one-digit-off `#FAF9F5`, and gains a `maskable` icon
  (`icon-512-maskable.png`, the mark inside the 80% safe zone on the canvas
  colour). Prose wraps with `text-wrap: pretty`. `body` drops its negative
  tracking and `text-rendering: optimizeLegibility`, keeping tight tracking on
  display sizes only. The em dash on the home hero moves from the end of the name
  to the head of the role line. `motion.js` now listens for a change to
  `prefers-reduced-motion` and collapses to the finished state. New
  `prefers-reduced-transparency` and `forced-colors` blocks answer the two
  preference queries the site ignored. Thirteen unused tokens are deleted
  (`--band-zone` stays: two pages read it from inline SVG).
- **Checked after the pass.** Every page rendered at 1440 and 390 in light and
  dark: no console errors, no horizontal overflow, one `h1` each, the cube
  following `data-theme` both ways, the Optional bars filling proportionally
  under `scaleX` (verified with `--force-prefers-reduced-motion`, which takes the
  no-animation path and sets the final scale immediately).
- **Deferred, with reasons.** The breakpoint consolidation (27 values → 5) needs
  a regression pass at every width; the radius sweep is cosmetic; the data split
  by paper (F1) is an architectural change to how the banks load; and the 233
  CSAT figure alts need authoring per figure, not code.

---

# Changelog — Study Desk visual & responsive upgrade

Date: 27 November 2026
Scope: Home, Syllabus Tracker, Mains PYQs, Optional PYQs, Prelims Practice
Constraint honoured throughout: plain HTML/CSS/JS, no frameworks, no trackers, no
accounts, no data-file edits, no changes to the +2 / −0.66 scoring, no changes to
localStorage keys or schema, "Not affiliated with UPSC" kept on every page.

---

## Nav — CA moves in next to Prelims (15 Dec 2026)

One line of intent, three lists per page: the CA entry now sits directly after
Prelims in the desktop nav strip, the mobile drawer and the footer, on every page
that carries them. Reading order is now Home · About · Syllabus · Mains · Optional
· Prelims · CA · CSAT · Math · Policy · Map · Notes — the two practice banks that
are sat like a paper side by side, then CSAT and Math. No href, label, class,
storage key or stylesheet changed; the twelve links still fit at 1280 without
scrolling, and nothing overflows at 360.

---

## Maths moves to its own site, and splits in two there (15 Dec 2026)

Scope: the maths work leaves this repo. In the maths repo (`chinmayapatro456/math`)
it becomes two new pages, `/formulas/` and `/model-questions/`; here, `/math/` is
now a hand-off page like Policy and Map. `assets/css/math.css`, `assets/css/math-quiz.css`,
`assets/js/math.js`, `assets/js/math-quiz.js`, `data/math-data.js`,
`data/model-math-index.js` and `data/model-math/` are deleted from this repo — they
live there now — and the model-question helpers come out of `assets/js/storage.js`.

- **Why it moved.** The formula sheet and the 27,640-question drill were the only
  two things on this desk that were about maths rather than about the exam, and the
  maths site already had the bigger bank (51,018 questions) and the same design
  system. Keeping a second maths page here meant two copies of the same idea.
- **Two pages, not one.** `/formulas/` is the sheet as it was: 14 topics, 91
  formulas, one worked example each, search, topic chips, hide-examples and Print.
  `/model-questions/` is the drill on its own page: 16 chapters, one file per
  chapter fetched on demand, chapter drills or mixed sets, `+2.5 / −0.83` on a
  switch, the key folded away until submit, the source's working behind **Show
  solution**, per-chapter accuracy, wrong-answer and bookmark revision. The
  practice app on `/` is untouched.
- **Same furniture, native to that repo.** Both pages were rebuilt with that site's
  own head, nav, drawer, footer and print stylesheet — no `?v=` stamps (that repo
  does not use them) — and the three pages now link each other in the nav and the
  footer. New there: `assets/css/formulas.css`, `assets/css/model.css`,
  `assets/js/formulas.js`, `assets/js/model.js`, `data/math-data.js`,
  `data/model-math-index.js` and `data/model-math/ch01–ch16.js`.
- **What this repo keeps.** A 3 KB hand-off at `/math/` — meta refresh, a
  `location.replace` and a button — so the nav entry still works and nothing
  breaks for a bookmark. The CSAT page's pointer line now reads "CSAT Maths →" and
  says it leaves the desk. `storage.js` loses `getModelState` / `saveModelState`
  and the `cp_model_state` key: the maths site keeps that key on its own origin,
  where the quiz actually lives, and this repo's export no longer carries a blob it
  cannot produce.
- **Checked after the move.** In the maths repo: the sheet renders 91 cards and 14
  chips, search narrows to one; the drill loads a chapter, answers, opens a
  solution, submits to results with four KPIs, the chapter bar and review cards;
  no console errors, no horizontal overflow at 360 or 1280 on any of the three
  pages. Here: every page still loads with no console errors and no overflow, and
  `/math/` hands over to the maths site.

## Notes — the page becomes a hand-off to the notes site (15 Dec 2026)

Scope: `notes/index.html` only, rewritten as a redirect stub in the same shape as
`map/index.html` and `policy-blog/index.html`. No data file, storage key, scoring
rule, nav entry, CSS or JS was touched, and the cache stamp stays `20261215i`.

- **The page is a hand-off, not a second notes site.** It carries `noindex, follow`,
  a canonical pointing at <https://chinmayapatro456.github.io/notes/>, a
  `<meta http-equiv="refresh">` at 0 seconds and the same `window.location.replace`
  script the Map and Policy pages use, so the hand-off fires with JavaScript off
  and leaves no history entry to come back to.
- **The same fallback as the other two.** The visible frame is the shared
  `.not-found` card — eyebrow "Notes · opening", the H1 "Taking you to the notes",
  one paragraph naming what lives on the other site, a primary "Open the notes"
  button and a secondary "Back to the study desk" — so a browser that blocks the
  redirect still gets somewhere. Theme, fonts, tokens, base and print CSS are the
  four files the other stubs load; `notes.css` is no longer referenced by any page.
- **Everything pointing at `notes/` still works.** The nav entry, the mobile
  drawer entry, the footer link and the home page's "Open the notes" callout all
  keep their hrefs; only what they land on changed.

---

## Maths — the model questions move under `/math/` (15 Dec 2026)

Scope: `csat-model/index.html` retired; its quiz now sits at the foot of
`math/index.html`, under the formula sheet. `assets/css/model.css` →
`assets/css/math-quiz.css`, `assets/js/csat-model.js` → `assets/js/math-quiz.js`,
the nav label Model → **Math** on all ten pages (pointing at `/math/`, which is
now in the nav and carries `aria-current`), and the CSAT page's pointer line
re-aimed at it. The data set, storage key and scoring are unchanged.

- **One page, two halves.** The formula sheet keeps its header, search, topic
  chips and cards exactly as they were; the quiz follows it as its own section —
  eyebrow, "27,640 questions to drill them on", the three counts, the marking
  note, then the lobby, the quiz view and the results view. The H1 now reads
  "Maths practice" and the stats row gained a fourth count, "27,640 model
  questions", so the page says what it holds before you scroll.
- **Nothing was rewritten to move it.** The three quiz views were lifted whole
  from the retired page — same ids (`mm-*`), same script, same data files — and
  the two halves do not touch each other: the sheet is rendered by `math.js`
  from `math-data.js`, the quiz by `math-quiz.js` from `model-math-index.js`
  and `data/model-math/ch*.js`. Neither script reads the other's globals.
- **The search bar had to learn where the sheet ends.** It is sticky, and a
  sticky formula search floating over the quiz lobby is nonsense, so an
  `IntersectionObserver` in `math-quiz.js` puts `is-past-sheet` on `<body>`
  once the sheet is off the top of the screen; the bar then goes `position:
  static` and scrolls away with the sheet. Static, not hidden — hiding it would
  move everything below it and flicker the observer. Starting a set also adds
  `is-quizzing`, which hides the bar outright, since a view switch hides the
  shift.
- **Print is the sheet only.** `@media print { .math-quiz { display: none } }`,
  so Print still gives the one-column formula sheet and never a half-finished
  set.
- **Checked in the browser after the move.** Sheet: 91 cards, 14 topic chips,
  search narrowing to 1 card, stats reading 14 / 91 / 91 / 27,640. Quiz: a
  10-question drill started from the page, answered, solution opened (125
  characters of working), submitted — 4 KPIs, the chapter bar and review cards
  with solutions — then back to the lobby with the search bar restored. No
  console or page errors, and no horizontal overflow at 360/390/768/1280/1440;
  the twelve-link nav still fits at 1280.

---

## Model questions — a second quiz under CSAT, 27,640 sums (15 Dec 2026)

Scope: one new page `csat-model/index.html`, one new stylesheet
`assets/css/model.css`, one new script `assets/js/csat-model.js`, a new data
set (`data/model-math-index.js` plus `data/model-math/ch01.js` … `ch16.js`),
four additive helpers in `assets/js/storage.js`, a nav/drawer/footer link on
all ten pages, one line on the CSAT page pointing at it, and this README and
CHANGELOG. No existing question bank, score rule or storage key was touched.

- **A second quiz, not a second CSAT page.** `/csat-practice/` stays exactly as
  it was: year papers and topic sections over UPSC's own questions. The new
  page runs the same furniture (palette, timer, option cards, score ring,
  review cards) over a different bank, and says so in its own header — these
  are SSC and RRB questions, not UPSC's, used because the arithmetic is the
  same arithmetic.
- **27,640 questions, parsed from the uploaded export.** 16 chapters,
  1,684 Percentage to 154 Statistics & Probability. Every chapter's parsed
  count matches the count its own heading declares, every question carries
  four options, an answer letter and a worked solution, and the answer text
  always equals the option at that letter (checked on 7,443 questions across
  five chapters — 0 mismatches). Stems keep their line breaks; the source's
  stray backticks and empty bullet stubs are dropped; nothing else is rewritten.
- **Split by chapter and fetched on demand.** 28 MB of questions in one file
  would be indefensible on a phone, so each chapter is its own script
  (`ch01.js` … `ch16.js`, 171 KB to 3.5 MB) and `csat-model.js` appends one
  `<script>` when a set needs it, caching it for the session. A chapter drill
  loads one file; a mixed set loads only the chapters ticked. Measured:
  Data Interpretation (2 MB, 1,906 questions) loads in ~0.6 s from disk.
- **Two modes.** Chapter drills: one chapter, 10/20/30/50/100 questions or
  everything, shuffled or in bank order. Mixed sets: tick any of the 16
  chapters and the set is spread evenly across them, then shuffled so no
  chapter arrives in a block. One sitting is capped at 500 questions — the
  cap is on the set drawn, never on the chapter file, and the option says so.
- **The key stays folded away.** The answer is revealed only by submitting or
  by switching on instant feedback; the working sits behind **Show solution**
  (or `S`), in the source's own words, with "Shortcut Trick" / "Alternate
  Method" / "Given" set apart so a long solution can be skimmed. In the review
  list every card carries its solution in a native `<details>`.
- **CSAT marking, on a switch.** `+2.5` a question, `−0.83` for a wrong one,
  `0` for a skip, because the page lives under CSAT — but these sets carry no
  clock and no qualifying line, and the toggle turns the negative off.
  The score ring shows accuracy, not a percentage of marks, because there is
  nothing here to pass.
- **Progress is its own key.** `cp_model_state` (attempts, bookmarks,
  `wrongRefs` as `"ch01-123"`, per-chapter accuracy) is additive in
  `storage.js`, exported and imported with the rest of the backup, and never
  read by the CSAT page. Wrong-answer and bookmark revision fetch only the
  chapters those refs live in.
- **Figures are hotlinked, and that is a real exception.** About 2,360
  questions were printed with a diagram. The source keeps them on its own CDN,
  which this machine cannot reach, so the page renders the image from that URL
  inside a link to it — the desk's first third-party request, made only by the
  questions that carry a figure. If the host ever blocks it, the question still
  links out rather than breaking. README's "no third-party requests" line now
  carries that caveat.
- **Checked in a headless browser, not by eye.** No console or page errors;
  lobby badges read 27,640 / 16; a 10-question drill answered, solution opened
  (334 characters of working), submitted, results rendered with 4 KPIs, the
  chapter bar and 9 review cards each carrying a solution; mixed mode with all
  16 chapters ticked drew 10 questions across the bank; a 500-question
  Data Interpretation set rendered its palette and jumped to question 40;
  instant feedback marked the key and the chosen answer; wrong-answer retry
  lit up from the saved refs. Layout audit at 360/390/412/768/1280/1440:
  no horizontal overflow, and the twelve-link nav still fits at 1280 without
  scrolling.
- **One layout fix found by looking.** Sixteen chapter chips in a 200px grid
  column were unreadable; the chip block now takes the full row, and its
  capped height went away so no chip is ever clipped by a nested scroll.

---

## A maths formula sheet joins the desk, unlinked for now (15 Dec 2026)

Scope: three new files — `math/index.html`, `assets/css/math.css`,
`assets/js/math.js` — one new data file `data/math-data.js`, and this README
and CHANGELOG. No existing page, stylesheet, script, data file, storage key,
scoring rule or nav label was touched, and the cache stamp stays `20261215h`
because nothing already cached changed.

- **`/math/` is a page, not a redirect.** It carries the full header, nav
  strip, mobile drawer and footer, an eyebrow ("Paper II · CSAT"), the H1
  "Maths formulas", a lead, four mono counts, the filter bar, the sheet and a
  closing note pointing at `csat-practice/`.
- **It is deliberately not in the nav.** The strip, the drawer and the footer
  are unchanged on all twelve pages, so nothing new has to fit at 1240px. The
  page is reached by its URL until it earns a slot.
- **91 formulas in 14 topics, each with one worked example.** Number system,
  percentages, ratio and proportion, averages and alligation, profit and loss,
  interest, speed, work, permutations and probability, progressions, geometry,
  mensuration, data interpretation, clocks and calendars. Every example is a
  question, numbered steps and a final answer, so the sheet can be read without
  a pen.
- **The arithmetic was checked by script, not by eye.** 123 assertions over the
  sums, roots, interests, areas, volumes and clock angles in the sheet; the
  five that came back unequal were float precision (`899.9999999999999` for
  ₹900, `5.333333333334` for 5 h 20 min), not wrong answers.
- **Search filters as you type**, 90 ms after the last keystroke, over the
  formula text, the note, the example question, its steps and the answer. `/`
  focuses the box, `Escape` clears it, and a `role="status"` line announces the
  count. Topic chips filter to one group and are `aria-pressed` buttons, not
  links, because nothing navigates.
- **Hiding the examples is a reading preference.** One button toggles a class on
  the page wrapper; the formulas keep their place. Print always shows the
  examples, forces one column and drops the controls and card chrome.
- **`hidden` had to be restated.** `.math-card` sets `display: flex`, which
  beats the UA rule for `[hidden]`, so a filtered-out card would have stayed on
  screen; `math.css` restates `display: none` for the card, the topic section
  and the empty state.
- **The bar sticks on a desktop and stops on a phone.** Under 768px the chips
  wrap to five rows, so `position: sticky` would cover the sheet it filters;
  the bar goes static there, and the chips and buttons grow to the 44px tap
  target the rest of the desk uses.
- **Audited with the repo's own script.** `scripts/audit.js` with
  `math/index.html` added to `PAGES`: 0 horizontal overflow, 0 clipped text,
  0 sub-44px tap targets and no console errors at 360, 390, 412, 768, 1280 and
  1440px. The two visually-hidden strings that the first pass flagged became
  `aria-label`s instead.
- **Checked in jsdom.** 14 sections, 91 cards, 15 chips and 91 examples render;
  the Geometry chip leaves 8 of 8 cards and hides the other 13 sections; a
  search for "alligation" narrows to 6 cards; a nonsense search shows the empty
  state and reports "No formula matches"; the example toggle flips
  `aria-pressed` and the wrapper class both ways. The generated HTML parses with
  no unclosed or mismatched tags, no duplicate ids, and every local `href`/`src`
  resolves on disk.
- **The CSAT bank stays the place to practise.** The sheet is a reference and
  says so; nothing here is UPSC material.

---

## Headings say PYQs, and CA is spelled out (15 Dec 2026)

Scope: the H1 of five pages only — `mains-pyqs/`, `prelims-practice/`,
`optional-pyqs/`, `csat-practice/` and `ca-quiz/`. No CSS, no JS, no data file,
no storage key, no scoring rule, no nav label, no `<title>` or meta tag was
touched, and the cache stamp stays `20261215h` because no asset changed.

- **Four headings gained PYQs.** Mains, Prelims, Optional and CSAT now read
  "Mains PYQs", "Prelims PYQs", "Optional PYQs" and "CSAT PYQs" inside the same
  `<span class="accent">`, so the italic Newsreader face and the butter swipe
  behind the lower half carry over unchanged.
- **CA is now Current Affairs.** The `ca-quiz/` H1 reads "Current Affairs" in
  the same accent span, with the swipe stretching under both words. It stays
  one `nowrap` unit: measured 325px at 1240px (54.4px type) and 197px at 390px
  (33.6px type), and `documentElement.scrollWidth` equals the viewport width at
  both, so no horizontal overflow.
- **The nav and titles still say CA.** The strip, drawer and footer labels and
  the `<title>`/`og:title`/description text are deliberately unchanged; only
  the page headings were in scope.

---

## Notes joins the desk — nav, drawer, footer, a landing page and a home card (15 Dec 2026)

Scope: a new `notes/index.html`, a new `assets/css/notes.css`, one new section in
`index.html` with its rules in `assets/css/home.css`, the Notes entry in the nav
strip, the mobile drawer and the footer of the eight pages that carry them, and
the cache stamp in all twelve HTML files, now `20261215h`. No data file, storage
key, scoring rule or existing section was touched.

- **The entry sits after Map everywhere.** Nav strip, mobile drawer and footer
  each gained `<li>…Notes…</li>` directly after Map, in the same markup and at
  the same indent, so the strip reads Home → … → Policy → Map → Notes. Only
  `notes/index.html` marks it `aria-current="page"`.
- **The strip still fits at 1240px.** An eleventh item measures 770px inside a
  936px gap between the brand (172px) and the theme toggle (40px), so the
  desktop breakpoint stays where it is. Measured in headless Chromium at 1240,
  1280, 1320 and 1360px; no overflow at any of them.
- **`notes/` is a page, not a redirect.** Unlike `map/` and `policy-blog/` it
  carries the full header, nav, drawer and footer, an eyebrow ("Study notes"),
  the H1 "My compiled notes", a lead, two buttons and three cards — Searchable,
  By subject, Highlights — plus the line that notes and highlights live in the
  browser only. No meta refresh, no countdown, no history replacement.
- **The primary button leaves the desk.** "Open the notes →" points at
  <https://chinmayapatro456.github.io/notes/> in the same tab; the secondary
  button stays in the site, on Syllabus.
- **The home page gains one card.** After "My approach", a `section--subtle`
  band holds a single `.card` — copy, three mono facts, the primary button and
  a mono line about local storage — so the notes are reachable from the desk
  itself, not only from the nav.
- **Two new files, no new dependencies.** `assets/css/notes.css` styles only the
  landing page and reads nothing but tokens; the callout rules live in
  `home.css` beside the other home components. Both follow the dark theme for
  free and honour `prefers-reduced-motion`.
- **Checked in the browser.** At 1240px the notes page renders Newsreader for
  the H1, Inter for body copy, JetBrains Mono for the eyebrow and the storage
  line, the three cards in a 364px grid, and eleven footer links; at 390px the
  strip gives way to the drawer and the cards stack to one column. Every
  relative href and src on the nine pages resolves on disk.

---
## Prelims Practice — every question checked for spacing, and the deciding words set in bold (15 Dec 2026)

Scope: `data/prelims-data.js` (38 records), `assets/js/prelims-format.js`,
`assets/css/prelims.css`, `CHANGELOG.md`, and the cache stamp in all twelve
HTML files, now `20261215g`. No question, option, key, flag, subject, topic or
page number changed; no stem word was added or removed; scoring and storage
keys are untouched.

- **The audit.** All 3,976 stems and 15,904 options were read by script for
  spacing and layout faults: padded brackets, a stray semicolon, a space
  before a comma, runs of spaces, missing space after a full stop, unbalanced
  quotes, and any question number left at the head of a stem. Two further
  passes checked the rendered layout — statement markers that fail to split
  into a list, a code footer left inside the paragraph, empty table cells —
  and the structure of each record: four options keyed A–D, a key that names
  one of them, sequential statement numbers.
- **38 records corrected.** 32 stems from 1995 still carried their paper
  number in the text ("83. Arakan Yoma is …") and printed it twice on the
  page; it is now stripped where it matches the record's `qno`. Six
  statements were padded inside their brackets — "( Historical place )",
  "List – I ( Author )" — and now close up. One stem read "code given below
  ;", one had a space before a comma in "… , Bn", and 1999-137 opened a
  quotation with a curly quote and closed it with a straight one
  ("“WPSLIMFHA’" → "‘WPSLIMFHA’"); all four now read as the paper did.
- **The printed style is kept.** A space before ":" and "?" — "Consider the
  following statements :", "is/are correctly matched ?" — is how UPSC sets its
  papers, so all 1,277 of them in stems (914 stems) and all 112 in options (108
  options), plus the 675 spaces before "?", were left exactly as they are.
  Nothing was re-punctuated into house style.
- **Emphasis on the deciding words.** `prelims-format.js` now sets "not",
  "only", "except", "correctly matched" (and "not correctly matched",
  "incorrectly matched") and "Select the answer" in heavier type — 4,058
  spans across 655 stems and 3,288 options. The match is whole-word and
  hyphen-aware, so "cannot", "nothing" and "non-notified" stay plain, and the
  words keep the ink of the line they sit in: a footer's "Select the answer"
  stays muted grey rather than turning black.
- **Text is still never rewritten by the formatter.** Every stem and option
  was re-rendered before and after with the tags stripped: the two runs agree
  on all 19,880 strings, so no word moved, and every `<strong>` is balanced
  and un-nested. The same module is loaded unchanged by CA Quiz, so its stems
  pick up the emphasis too.
- **Checked in the browser.** Prelims Practice boots with no console error,
  a stem still splits into its lead line, statement list, ask line and code
  footer, and `.q-em` computes to weight 700 in Newsreader (Inter in the code
  footer).
- **Two faults left alone, because they need the source paper, not a fix:**
  2002-084 prints the same option text for B and C ("A-1 B-3 C-4 D-2"), and
  1995-094 refers to a map that the text-only bank cannot carry.

---

## Mains PYQs — re-grouped on the GS I–III topic headings (15 Dec 2026)

Scope: `data/mains-data.js` (GS I, GS II and GS III questions only),
`assets/js/mains.js` (one line in `populateTopicDropdown`), `CHANGELOG.md`.
No HTML, CSS, storage-key, scoring or GS IV / Essay change; the cache stamp
moves to `20261215f` in all twelve HTML files.

- **The 18 Drishti-style buckets are replaced by the 51 syllabus headings** of
  `upsc_mains_gs1_gs2_gs3_topic_wise_pyqs.md` — 20 for GS I, 18 for GS II, 13
  for GS III — so a topic group is now one syllabus line ("13. Resources")
  rather than a whole subject ("Geography"). GS IV (Ethics, both papers) and
  the Essay paper keep their old grouping, untouched.
- **2013–2025 came across by matching each question to the compilation**
  (779 matched on question text, allowing for the typos and the (a)/(b)
  splits that differ between the two sources); the 19 questions the
  compilation does not carry were placed by reading them — SCO, NATO and the
  diaspora under regional/global groupings, IMO under international
  institutions, AFSPA and the 2014 internal-security set under Internal
  Security.
- **2026 is inference**: the compilation stops at 2025, so each of the 60
  GS I–III questions of 2026 was read and placed on the same headings
  (agentic AI → Science and Technology, Kunming–Montreal → Environment,
  Speaker and anti-defection → Parliament, Governor's assent → Federal
  Structure, and so on).
- **Five 2024 questions the bank never had are added** — aurora australis and
  borealis (GS I), and buffer stocks, irrigation, land reform and IPR on life
  materials (GS III). The 2024 GS III paper was 16 questions against 20.
  They carry `origin: "insights"` and the compilation's page as `sourceUrl`.
- **The topic dropdown is no longer alphabetised.** The headings are numbered,
  and string order puts "10." before "2."; the list now follows the syllabus
  order the questions arrive in. Group blocks on the page follow the same
  order, year-descending inside each group.
- Totals: 1,165 → 1,170 questions; `PYQ_METADATA.perTopic` and `.topics` are
  rebuilt from the rows, so the Home "subject groups" figure moves 18 → 54.

---

## Filter bar — not sticky at all below the nav breakpoint (15 Dec 2026)

Scope: `assets/css/base.css` (one phone/tablet block, and the desktop-only
comment on the hidden rule), `assets/js/motion.js` (`initAutoHideFilterbar`
skips a bar that is not sticky), `CHANGELOG.md`. No HTML, data-file,
storage-key or scoring change; the cache stamp moves to `20261215e` in all
twelve HTML files.

- **The bar is no longer pinned on a phone.** Below the nav's own breakpoint
  (1240px) `.filterbar` is `position: static`: it sits at the top of the list
  like any other block and scrolls away with the page. Nothing can cover a
  question, and the filters are one scroll back up. A phone held sideways, a
  tablet and "desktop site" mode are all covered, because the breakpoint is the
  nav's, not a separate guess at what a phone is.
- **The stuck hairline and shadow go with it.** They were earned by an
  IntersectionObserver sentinel that fires as soon as the bar leaves the
  viewport, which on a static bar means the top of the page — so they are
  switched off in the same block.
- **Desktop keeps the hide-on-scroll.** Above 1240px the bar is still sticky
  and still tucks away on a downward scroll, returns on an upward one. The
  script now reads `getComputedStyle(bar).position` and does nothing when the
  bar is not sticky, so the two behaviours cannot fight, and a resize across
  the breakpoint is handled either way.

## Page names shortened — Mains, Optional, Prelims, CSAT, CA, Policy (15 Dec 2026)

Scope: the six section names, in every place a page is named — desktop nav, mobile
drawer, footer lists, hero links, `<title>` / `og:` / `twitter:` titles, the page
`<h1>`, the Home "Desk Inventory" stat label and its two browse links, the 404 page,
`manifest.json` and `README.md`. Folder names, URLs, canonical links, `localStorage`
keys, data files, scoring and every "Not affiliated with UPSC" line are untouched.
The cache stamp moves to `20261215d` in all twelve HTML files.

- **Mains PYQs → Mains**, **Optional PYQs → Optional**, **Prelims Practice → Prelims**,
  **CSAT Practice → CSAT**, **CA Quiz → CA**, **Policy Blog → Policy**.
- **The `<h1>` keeps its accent.** Each section heading was a two-word title with the
  second word in `.accent`; the single remaining word now carries that span, so the
  heading colour is unchanged — `<h1><span class="accent">Mains</span></h1>`.
- **Wording that leaned on the old name was reworded, not truncated.** "Browse Mains
  PYQs" became "Browse Mains", "Taking you to the Policy Blog" became "Taking you to
  Policy", and the CA page's clear-progress button and its two JavaScript messages
  now say "CA" instead of "CA Quiz".
- **URLs still say `mains-pyqs/`, `ca-quiz/` and so on**, so existing links, bookmarks,
  the service-worker scope and the canonical URLs keep working. Only the labels moved.
- **Code comments in `assets/js/` keep the old names** where they describe a file
  ("Mains PYQs Explorer", "Prelims Practice Engine"); they are developer notes, not
  user-visible text.

## Filter bar — the hide reaches every width, and always clears the screen
(15 Dec 2026)

Scope: `assets/css/base.css` (the hidden rule loses its media query),
`assets/js/motion.js` (`initAutoHideFilterbar` rewritten), `CHANGELOG.md`. No
HTML, data-file, storage-key or scoring change; the cache stamp moves to
`20261215c` in all twelve HTML files.

- **Why it still looked permanent.** The first version was wrapped in
  `@media (max-width: 767px)` and only fired once the bar sat within 2px of the
  nav's bottom edge. A phone held sideways (780px), a tablet (768px) or any
  browser in "desktop site" mode is wider than that breakpoint, so the bar
  never moved at all — and on a narrow phone the 2px test is at the mercy of
  fractional device pixels.
- **The width limit is gone.** The bar tucks away and returns on the same
  gesture at every width, phone, tablet and desktop. Nothing else about the
  desktop page changes; the bar is simply no longer permanent. (Superseded on
  narrow screens by the entry above: there the bar is not sticky at all.)
- **The distance is measured, not assumed.** `motion.js` now sets
  `--filterbar-hide` to the bar's own top edge plus its height plus 12px each
  time it hides, so it clears the viewport whether it is pinned exactly under
  the nav, a few pixels below it, wrapped to three rows on a phone or one row
  on a desktop. The pinned test is relaxed from 2px to 8px.
- **12px of travel hides it instead of 24px**, so the gesture feels immediate.
- **Resizing or rotating now shows the bar outright** rather than waiting for
  the next scroll, and the next scroll decides again.

## Phone — the sticky filter bar gets out of the way (15 Dec 2026)

Scope: `assets/css/base.css` (the `.filterbar` transition and one phone-only
block), `assets/js/motion.js` (a sixth section, `initAutoHideFilterbar`),
`CHANGELOG.md`. No HTML, data-file, storage-key or scoring change; the cache
stamp moves to `20261215b` in all twelve HTML files.

- **The bar was eating a fifth of a phone screen.** At 360px wide it wraps to
  three rows — Filters, the live count, then the density toggle — so it is 161px
  tall, and with the 68px nav pinned above it the top 229px of an 800px screen
  was gone for good. Because it is sticky, the questions scrolled underneath it
  and the top of every card was cut off, in Comfortable and Compact alike.
- **It now tucks itself away on the way down and comes back on the way up.**
  `motion.js` adds `.filterbar--hidden` after 24px of downward travel once the
  bar is actually pinned under the nav, and removes it on the first upward
  scroll, which is the gesture a reader uses to reach the filters. (First
  shipped phones-only, `max-width: 767px`; see the entry above — that was too
  narrow and is gone.)
- **Transform only, so nothing reflows.** The bar slides up by its own height
  plus the nav and stays sticky, so the list never jumps and the scroll
  position is untouched. `pointer-events: none` while it is away.
- **It never hides while it is in use:** not while the filter panel is open,
  not while focus is inside it (`:focus-within` also restores it), and not
  before it is pinned — further up the page it is still in the flow, and
  hiding it there would leave a visible gap. Resizing or rotating past the
  breakpoint brings it straight back.
- **Under `prefers-reduced-motion`** the slide is dropped; the bar still hides,
  just without the transition.

## Map — a hand-off page to the atlas (15 Dec 2026)

Scope: `map/index.html` (new), the nav, mobile drawer and footer of all eight
content pages, `assets/css/base.css` (one breakpoint), `README.md`. No JS beyond
the redirect, no data-file, storage-key or scoring change; the cache stamp moves
to `20261215a` in all twelve HTML files.

- **A tenth nav entry.** "Map" now closes the primary nav, the mobile drawer and
  the footer on every page, pointing at `map/`.
- **The page is a hand-off, not a second atlas.** It redirects to
  <https://chinmayapatro456.github.io/map/> — `meta refresh` first so it works
  with JavaScript off, `location.replace()` second so the desk stays out of the
  back-button history, and a canonical tag so the search engines credit the
  real site. If a browser blocks the redirect, the page keeps a manual button
  and a link back to the desk, in the same 404-card styling as Policy Blog.
- **The desktop strip now starts at 1240px, not 1120px.** Ten items no longer
  fit the old width; below 1240px the drawer carries the same links at 44px
  targets, as before.

## Page headers — the butter swipe reaches every section (8 Dec 2026)

Scope: `prelims-practice/index.html`, `mains-pyqs/index.html`,
`optional-pyqs/index.html`, `assets/css/base.css` (comment only). Cache stamp
moves to `20261208d`.

- **Three headers were still plain.** Syllabus, CSAT, CA Quiz and About had the
  editorial accent — the second word set in italic with the butter swipe behind
  its lower half — but Prelims Practice, Mains PYQs and Optional PYQs had a
  single-colour h1. They now carry the same treatment: *Practice*, *PYQs*,
  *PYQs*. One accented word per heading, never two, and the rule in `base.css`
  is rewritten to say so now that it is site-wide.

---

## CSAT data — the 2026 paper is complete (8 Dec 2026)

Scope: `data/csat-data.js`. No JS, CSS or page change; the cache stamp stays at
`20261208c`.

- **The 2026 CSAT paper now has all 80 questions.** Eight were missing — the
  weights question, the cube-cuts question, the two-bicycles speed question, the
  ZERO→ADSN coding question, the tile-covering question, the barriers-to-
  communication match, the two-chemicals dilution question and the `a`/`b`
  pattern question. All are added with stem, four options, key and, where the
  answer is short to show, an explanation.
- **Source.** The uploaded Vision IAS answer-key edition of the 2026 CSAT paper;
  every stem and option was read from it, not re-typed from memory. None of the
  eight needs a chart, so no figure had to be clipped.
- **Four existing 2026 keys disagree with that edition** and were left alone
  rather than changed silently: paper Q44 (bank key b, source c), Q64 (bank c,
  source d), Q66 (bank a, source d) and Q76 (bank d, source a).
- **No JSON file exists for CSAT.** The public 2012–2025 dataset that supplied
  the GS Paper I text carries GS Paper I only, so CSAT still rests on the
  Unacademy compilation. Counted per paper, that compilation holds 79–80
  questions for most years, 77 for 2022 and 78 for 2023 — ten short of the
  fifteen full papers in all, and those are the figure- and Data-Interpretation
  items the text-only extraction could not carry. They are the ones that need a
  clipped image rather than a sentence.

---

## Prelims data — the empty statements are filled in (8 Dec 2026)

Scope: `data/prelims-data.js`. No JS, CSS or page change; the cache stamp stays
at `20261208c`.

- **36 questions were arriving with their statements missing** — the source PDF
  lost every numbered statement and every pair table, so 2024 ×24, 2018 ×7 and
  2025 ×4 questions read "Consider the following pairs : 1. 2. 3." Those are
  now complete, with the pairs and statements written back in the bank's own
  format (`1. Brazil : Indri`), and their `incomplete` flag cleared, so 35 more
  questions are practicable: 3,975 of 3,976, up from 3,940.
- **One more was damaged without being flagged.** 2018-067 had "1. units. 2."
  where its two statements should be; it is filled too.
- **Nothing else moved.** Every answer key, option list and question number is
  untouched, and no new question was added — the bank still holds 3,976
  records, so nothing is duplicated. Text was checked against the published
  papers question by question, not re-typed from memory.
- **One question in the range still disagrees between sources.** 2024-042 (the
  NBFC/Liquidity Adjustment Facility question) is keyed (c) here; some keys say
  (d). Left as it was rather than changed silently.
- **Two pre-existing duplicates were spotted** and left alone pending a
  decision: 2015-039 repeats 2014-025 (Buddha's kingdoms) and 2019-090 repeats
  2021-011 (money multiplier).

---

## Custom Quiz — a Last 15 years shortcut (8 Dec 2026)

Scope: `prelims-practice/index.html`, `assets/js/prelims.js`. No data-file,
storage-key or scoring change; the cache stamp moves to `20261208c` in all
eleven HTML files.

- **"Last 15 years" sits beside "Last 5 years"** in the Custom Quiz year
  shortcuts. Both now run through one branch: the pool's years are newest
  first, so the shortcut ticks `slice(0, n)` — 5 or 15 — and the summary line
  reads "15 of 32 years" with the match count updating at the same time.

---

## Policy Blog — a hand-off page to the policy site (8 Dec 2026)

Scope: `policy-blog/index.html` (new), the nav, mobile drawer and footer of all
eight content pages, `assets/css/base.css` (one breakpoint), `README.md`. No JS
beyond the redirect, no data-file, storage-key or scoring change; the cache
stamp moves to `20261208b` in all eleven HTML files.

- **A ninth nav entry.** "Policy Blog" now closes the primary nav, the mobile
  drawer and the footer on every page, pointing at `policy-blog/`.
- **The page is a hand-off, not a second blog.** It redirects to
  <https://chinmayapatro456.github.io/policy/> — `meta refresh` first so it
  works with JavaScript off, `location.replace()` second so the desk stays out
  of the back-button history, and a canonical tag so the search engines credit
  the real site. If a browser blocks the redirect, the page keeps a manual
  button and a link back to the desk, in the same 404-card styling.
- **The desktop strip now starts at 1120px, not 1000px.** Nine items no longer
  fit the old width; below 1120px the drawer carries the same links at 44px
  targets, as before.

---

## Question palette — a grid under the question on Android (8 Dec 2026)

Scope: `assets/css/prelims.css`, `prelims-practice/index.html`,
`assets/css/csat.css` (comment only). No JS, data-file, storage-key or scoring
change; the cache stamp moves to `20261208a` in all ten HTML files.

- **The palette is no longer a sideways strip.** Below 920px the cells ran in
  one row behind a horizontal scroll, so only the first few question numbers
  were visible and the rest sat off-screen with no hint that they existed.
  `.palette-grid` is now `display: grid` — five cells a row on a phone, more
  once the card passes 600px — so all 20 numbers are on screen at once.
- **It moved below the question.** `.palette-panel` had `order: -1` and was
  pinned under the nav, pushing the question itself down the page. It now sits
  in DOM order after the question card, as an ordinary card, and
  `.quiz-layout` stretches its column so the palette spans the full width.
- **Long papers stay bounded.** The grid caps at `min(42dvh, 420px)` and
  scrolls inside the card, so a 100-question paper adds a compact block rather
  than a hundred rows of numbers.
- **Desktop is untouched.** Above 920px the palette is still the sticky
  sidebar, five cells wide, exactly as before.

---

## About — the post preferences go on the page (5 Dec 2026)

Scope: `about/index.html`, `assets/css/about.css`, `README.md`. No data-file,
JS, storage-key or scoring change; the cache stamp moves to `20261205a` in all
ten HTML files.

- **The generic "Where a rank can land you" prose is replaced** by the actual
  list: all twenty-three services in the order filed in DAF-II, numbered 1–23,
  with the three All India Services set in the primary ink. The DAF-II
  allocation note stays under it.
- **A numbered list needs its own styling.** `.pref-list` is a `counter`-based
  ordered list — hairline rule between rows, monospace rank in muted ink, no
  markers — so a 23-row list reads as a ranking rather than a paragraph.
- **The row now gives the list the wider column** (`.split--choices`,
  1fr / 1.45fr above 960px); at the old 1.55fr / 1fr split the service names
  wrapped to three lines each and the card ran twice the height of its
  neighbour. Below 960px the cards still stack.

---

## CA Quiz — the INSIGHTS answer keys land, and the bank is complete (1 Dec 2026)

Scope: `data/ca-quiz-data.js`, `ca-quiz/index.html`, `README.md`. No JS, CSS,
storage-key or scoring change; the cache stamp stays at `20261201a`.

- **Keys for the INSIGHTS papers.** The companion "Complete Answer Keys" PDF
  (37 pages, 76 subject tables, 1,568 entries) is now merged in: every one of
  the six INSIGHTS papers scores normally, and the page holds 4,720 questions
  across 28 papers, all but two with a key.
- **Two questions were being dropped.** Adding the keys exposed the gap: the
  INSIGHTS booklet prints some option labels without brackets ("a) Only one"),
  which the parser had been ignoring, so those questions swallowed the next one.
  With that fixed the six papers come out at exactly 261 / 260 / 259 / 258 /
  260 / 270 — the counts the answer-key PDF declares, section by section.
- **Reading a two-up answer table.** Each subject table runs down the left half
  and then the right, and a wrapped topic ("Soybean Varieties NRC 268 and 270")
  puts a stray number on its own line. The keys are therefore read by cell
  position — number and answer matched on the same row — not line order. Every
  section matched its declared count and every question's printed number matched
  its key entry, including July's two duplicate numbers (18/18* in Science and
  Technology, 2/2* in Maps / Places).
- **Subject labels now come from the key PDF's own section names**, which also
  removes the twenty September questions that had no label.
- The "Answers pending" view added in the previous entry stays in the page for
  any future questions-only bank; nothing uses it today.

---

## CA Quiz — the INSIGHTS quiz joins as a questions-only bank (1 Dec 2026)

Scope: `data/ca-quiz-data.js`, `assets/js/ca-quiz.js`, `ca-quiz/index.html`.
No storage-key or scoring change; the cache stamp stays at `20261201a`.

- **A fourth bank, with no keys.** INSIGHTS IAS "Current Affairs Quiz Questions",
  May to October 2026 (286 pages) — six monthly papers, 1,532 questions. That
  compilation prints questions only, so every question in it carries an empty
  answer and the paper runs unscored. The page now holds 4,684 questions across
  28 papers.
- **A paper that cannot be scored now says so.** A session whose questions all
  lack a key renders an "Answers pending" summary — how many of how many were
  answered, time taken — instead of a 0 / 0 score ring, hides the subject
  breakdown, defaults the review filter to All, and prints "Key: answers
  pending". Such sessions are not written to the attempts history or the
  wrong-answer list.
- **The paper select flags them** — "October 2026 · INSIGHTS quiz · 270 Qs ·
  answers pending".
- **Parsing the fourth PDF.** Section headings in the body ("3. Geography", some
  wrapped over two lines) rather than the contents page numbers, which do not
  match the printed folios in this merge; question numbers use "1)" and restart
  at every subject, so a restart with no heading advances the subject pointer
  and leaves those questions untagged rather than mislabelled (20 questions in
  September).
- **Adding the keys later** is a data-file edit only: fill `answer` on the
  affected questions and set the paper's `withKey` count; nothing else changes.

---

## CA Quiz — the Daily MCQs compilation joins the page (1 Dec 2026)

Scope: `data/ca-quiz-data.js`, `ca-quiz/index.html`, `README.md`. No JS, CSS,
storage-key or scoring change; the cache stamp stays at `20261201a`.

- **A third bank.** NextIAS "Daily MCQs Compilation with Explanations", May to
  September 2026 (689-page PDF) — five monthly papers, 1,278 questions, grouped
  in the source by subject. The page now carries 3,152 questions across 22
  papers: 6 editorial, 11 Current Affairs MCQ part-papers, 5 Daily MCQs.
- **One paper per month** for the daily bank, with the source's subject heading
  travelling on each question, and a running question number (the source
  restarts numbering in every subject).
- **Subject labels are normalised across series** so a single drill covers all
  three: Indian Polity & Constitution → Polity & Governance, Defense/ Internal
  Security → Defence & Security, Government Schemes/ Initiatives → Government
  Schemes. Fifteen subjects in all.
- **Keys** are the letter printed under each question number at the head of its
  explanation. Two sections needed care: June Environment drops question 6 in
  the paper and key 5 in the explanations, so the two lists are paired by
  position there (verified against the explanation text — key 6 explains the
  ground-level-ozone question); July Economy has no key at all for Q24, which is
  kept unscored, alongside October MCQ Part I Q15.
- **Parsing the third PDF** meant handling question numbers printed as "9..",
  two options on one line, and options whose text starts on the next line.

---

## CA Quiz — the Current Affairs MCQ bank joins the page (1 Dec 2026)

Scope: `data/ca-quiz-data.js`, `assets/js/ca-quiz.js`, `ca-quiz/index.html`,
`assets/css/csat.css` (one label style). No storage-key or scoring change; the
cache stamp stays at `20261201a`.

- **A second bank.** The page shipped with the Monthly Editorial Quiz (six
  papers, 943 questions). It now also carries the Current Affairs MCQ
  consolidation — eleven part-papers, 931 questions — for 1,874 questions
  across seventeen papers, all May–October 2026.
- **Papers, not months, are the unit.** The paper select is a flat list
  ("October 2026 · Current affairs MCQ, Part I · 77 Qs") because a month now
  holds more than one paper.
- **Three modes.** Full paper (a paper in its printed order), Subject drill
  (one of the thirteen subjects the MCQ papers print as headings, drawn at
  random across months) and Random drill (the whole bank).
- **Keys, and where they come from.** The editorial papers use their printed
  key table, cross-checked against their explanation section (943/943 agree).
  The MCQ papers use the explanation sections, whose "Answer:" line matches
  their own concluding sentence in every paper; the printed table is used only
  where an explanation is missing. June Part I's key table disagrees with its
  explanations on 41 of 85 questions and is not used — question 2 there is the
  Jan Samarth item, whose explanation reads "1 and 3 correct ... option B is
  correct", and option B is "1 and 3 only".
- **One question has no key.** October MCQ Part I, Q15 is printed in neither
  the table nor the explanations. It is kept, badged "No key · unscored", and
  never counts toward a score.
- **Parsing the second PDF.** Ten option-label styles (`(A)`, `A.`, `C)`,
  `( A )`), match-list questions whose A–D lines are list items rather than
  options, and two matrix layouts (sixteen bare digits, and letter-plus-four-
  codes) all had to be handled; the eleven papers now run 1..N with no gaps and
  every question has four options.
- **Breakdown by subject** on results when the session came from the MCQ bank;
  a one-row breakdown card now hides itself.

---

## CA Quiz — a seventh page, built from the editorial quiz PDF (1 Dec 2026)

Scope: `ca-quiz/index.html` (new), `assets/js/ca-quiz.js` (new),
`data/ca-quiz-data.js` (new), `assets/css/base.css` (nav breakpoint),
`404.html`, `README.md`, the nav and footer of every page, cache stamp bumped
to `20261201a`. No existing data file, storage key or scoring change.

- **The page.** `ca-quiz/` follows the Prelims/CSAT practice pattern exactly —
  mode tabs, setup card, question palette, flag/bookmark, instant feedback,
  score ring, KPI row, breakdown bars and a wrong/skipped review — with the
  markings set to Prelims GS Paper I (`+2` / `−0.66` / `0`, switchable off) and
  no countdown: a month is sat at your own pace and the clock only counts up.
- **The data.** All 943 questions in the uploaded 370-page "Monthly Editorial
  Quiz Consolidation, October 2026" (Drishti IAS) — October 156, September 157,
  August 156, July 162, June 156, May 156 — parsed page by page in the paper's
  own order. Each paper's printed answer-key table supplies the key, and the
  key was cross-checked against that paper's "Practice Explanation" section:
  the two agree on all 943 items.
- **No explanations.** Only the key travels with a question, as asked. The
  review card shows "Key: B" and stops there.
- **Match-List questions.** Five items print their options as a code matrix
  rather than as text; they are stored as `2 1 3 4` and rendered by
  `prelims-format.js` as lettered code columns (a–2, b–1, c–3, d–4).
- **Stem layout reuses Prelims Practice.** `assets/js/prelims-format.js` is
  loaded unchanged, so a flat stem becomes a lead line, a numbered statement
  list and a muted code footer instead of one paragraph.
- **Storage.** Its own key, `cp_ca_quiz_state` (attempts, bookmarks, wrong ids,
  month accuracy). No other key is read or written.
- **Nav.** CA Quiz joined the primary nav, the mobile drawer, the footer and the
  404 page; the desktop link strip now needs room for eight items, so it starts
  at 1000px instead of 860px and the drawer carries the links below that.

---

## Prelims Practice — questions laid out the way the paper printed them (27 Nov 2026)

Scope: `assets/js/prelims-format.js` (new), `assets/js/prelims.js`,
`assets/css/prelims.css`, `prelims-practice/index.html`, cache stamp bumped to
`20261127x`. No data-file, storage-key or scoring change.

- **What was wrong.** The PYQ bank stores every stem as one flat string, so a
question printed as a lead line, three numbered statements and a closing
"Select the answer using the code given below :" arrived on the page as one
solid paragraph. Table questions were worse: cells were joined with "|" and
ran together with the question sentence.
- **Lead, statements, ask.** A new presentation layer splits a stem into the
lead line, a marker list (I. / II. / III., 1. / 2. / 3., (A) / (B), (i) / (ii)),
the ask line in heavier type, and the code footer in muted type. 1,383 of the
3,940 live questions now render as a list instead of a paragraph.
- **Pairs are tables.** "Consider the following pairs" renders as a two-column
table with the column labels as headers, whether the pairs are written
"Peak : Range" or "Peak — Range" (64 questions).
- **Match List I with List II** renders as a two-column table with the "Code :
  A B C D" line beneath, and answer options printed as "3 1 2 4" show lettered
  columns (A B C D over the digits) — 244 table questions in all.
- **"|" tables** (Sl. No. | Committee | Objective | Organisation, Waterfall |
  Region | River, ...) are rebuilt as real tables, with the serial column
  centred and the trailing question pulled out below.
- **Assertion (A) / Reason (R)** and **Statement-I / Statement-II** each get
  their own line with the label in bold.
- **Text is never rewritten.** The formatter only re-flows the string it is
  given: every word of the original stem survives, checked word-by-word
  against all 3,976 questions.

---

## Prelims Practice — Custom Quiz gets a multi-year filter (27 Nov 2026)

Scope: `prelims-practice/index.html`, `assets/css/prelims.css`,
`assets/js/prelims.js`, cache stamp bumped to `20261127w`. No data, storage-key
or scoring change.

- **What changed.** In Custom Quiz the single Exam Year dropdown is replaced by
a checkbox per exam year (1995–2026, newest first), so several years' questions
can be drilled in one session. Every year starts ticked, which is the old
"All years" behaviour.
- **Per-year counts.** Each pill shows how many questions that year has under
the current subject and topic, so it is obvious which years are worth ticking.
- **Shortcuts.** All years / Last 5 years / Clear sit above the list; the ticked
count is repeated next to the EXAM YEARS label.
- **Year-Wise Paper is untouched** — one paper at a time still uses the dropdown,
and switching modes swaps the two controls automatically.
- **Layout.** In Custom Quiz the year block takes the full width of the setup
grid (two columns on a phone, up to nine on a desktop) and the remaining fields
share one row.

---

## Home — role line becomes an eyebrow (27 Nov 2026)

Scope: `index.html`, `assets/css/home.css`, cache stamp bumped to `20261127q`.

- **The line under the name** now reads **"A Civil Services Aspirant"** (was
  "a UPSC Aspirant") in the same treatment as the inner page titles: roman
  serif for "A Civil Services", italic serif with the butter swipe behind
  "Aspirant" (`.accent`), set in ink rather than the old italic terracotta.

---

## Desktop fix — the filter block gets out of the way (27 Nov 2026)

Scope: `assets/css/base.css`, `assets/js/mains.js`, `assets/js/optional.js`, a
"Hide filters" button in the panel on both PYQ pages, cache stamp bumped to
`20261127u`. No data, storage-key or scoring change.

- **What was wrong.** On a wide screen the filter panel started expanded, so the
  sticky bar was ~230px (Optional: ~430px) tall and stayed pinned under the nav
  while the question list scrolled behind it — a third of a laptop screen gone,
  and the block never moved out of the way.
- **Compact by default.** The panel starts collapsed on every width: the bar is
  a 66px strip with the Filters button, the live count and the density toggle,
  and the first question begins right under it.
- **Nothing is covered.** The open panel sits in the flow inside the bar, so it
  pushes the questions down instead of lying on top of them.
- **It folds away on scroll.** Scrolling the list closes the panel again (24px
  threshold; `Escape` also closes), so one wheel tick is enough to get past the
  filters. Browsers with scroll anchoring keep the question being read in place
  as it closes.
- **Explicit way out.** A "Hide filters" button at the foot of the panel returns
  to the questions and puts focus back on the Filters button.
- **Short windows and phones.** The open panel is capped at
  `100dvh − nav − 180px` and scrolls inside itself; scrolling inside the panel
  does not close it.

---

## CSAT: parser faults fixed, 8 more 2026 questions (27 Nov 2026)

Scope: `data/csat-data.js` (rebuilt), `csat-practice/index.html`.
Stamps to `?v=20261127z2`.

**Three parser faults, all found by chasing the questions that were still
short:**

1. `Directions` was matched as a heading anywhere, so a stem that wrapped at
   the word "direction," was cut in half and lost its options and year
   (Time & Work 2022, q12). The pattern now needs "Directions for the
   following" or "Direction:".
2. Numbered statements inside a stem ("Consider the following statements:
   1. … 2. …") were read as new questions whenever they happened to line up
   with the next number. While such a stem is open, those numbers stay text.
3. Year tags appear as `CSE-2018` and `C5AT-2020` (an OCR slip), not only
   `CSAT-YYYY`, so two questions had no year and fell out of the year papers.

Effect: 2011, 2012, 2015, 2016, 2018, 2019, 2024 and 2025 now hold a full
80 questions each; 2020, 2021, 2023 and 2014 are at 78–79.

**8 more 2026 questions.** The per-question pages omit the option list for
sixteen items, but the paper page and the topic pages carry them. Options for
q10, q15, q19, q25, q38, q42, q45 and q49 were read from there and added with
their keys. 2026: 64 → **72 of 80**.

The remaining 8 (q18, q23, q24, q50, q67, q68, q75, q79) have no option text
on any page reachable from here, so they stay out rather than be invented.

Bank: 1,244 → **1,262** questions, 1,221 with a key.

---

## Figure puzzles completed (27 Nov 2026)

Scope: `data/csat-data.js` (rebuilt), `assets/js/csat.js`,
`csat-practice/index.html`, `data/prelims-data.js` untouched.

**The scan.** Both data layers were checked for questions held back by a
picture:

| Layer | Held back | Why |
| --- | --- | --- |
| Prelims | 36 | pairs/statements text is empty in the source — no figures involved, so nothing to draw |
| CSAT | 30 | options were printed as figures, which the text parser could not read |

**CSAT, fixed.** Every figure on a page sits in the vertical band between one
question number and the next, so each image was assigned to the question it was
printed beside (band from the text spans, image centre from its bounding box).
14 questions whose *options* were figures now ship with their figures: the
question shows the problem figure and the four lettered answer figures, and the
A–D buttons stand for them, so the source's key still marks them. CSAT went
1,230 → **1,244** questions, 2018 77 → 79, and 16 questions remain out — all of
them ones where the missing piece is text, not a picture.

**Prelims, not fixable this way.** The 36 `incomplete` questions are missing
their pair rows or statement lines — `"Consider the following pairs : I. II.
III."` with nothing between. Only one of the 36 mentions a figure at all. There
is no diagram to draw; the text itself is absent from the data layer, and the
Prelims source PDF is not in this repository, so they stay hidden rather than be
reconstructed from memory.

Stamps to `?v=20261127z`.

---

## CSAT: 2018 and 2026 filled in, figures restored (27 Nov 2026)

Scope: `data/csat-data.js` (rebuilt), `assets/img/csat/` (new, 233 figures),
`assets/js/csat.js`, `csat-practice/index.html`. Cache stamps to
`?v=20261127y`.

**Why 2018 was short.** Not a missing year — a parsing fault. The year tag was
never the problem (the PDF carries 79 tags for 2018); the *options* were. Some
option lines in the source are indented by a space (` (a) …`), and the parser
anchored the option marker to column 0, so it swallowed them into the stem and
the question failed the "four options" test. A second fault: the running page
header ("45 / Comprehension") was being glued onto the last option of a question
that crossed a page break. Both fixed:

  * options may be indented
  * page folios and running headers are skipped
  * the year-tag typo `CSATV-2015` is recognised

2018 went from 48 usable questions to **77**; every other year gained 0–4.
1,157 → 1,170 complete questions.

**Why 2026 was four.** The paper was sat on 24 May 2026 and no single page
carried all eighty questions without truncating the fetch. Per-question pages
did, so all eighty were pulled one by one and 64 transcribed verbatim with their
four options and provisional key. The other 16 are not included because the
source page shows the answer but no option text — the questions cannot be
answered without inventing options, so they were left out rather than guessed.

**Data Interpretation is back.** All 47 DI questions, and the figure-based
reasoning questions elsewhere, were previously dropped because their charts and
tables exist only as images in the PDF. They are now extracted: 233 embedded
images lifted out of the PDF, resized to 760px, saved as WebP (1.3 MB total) and
attached to the 50 questions that need them. The quiz shows the figure above the
stem, and the review shows it above the question. Only 4 questions remain
excluded — their figure is not on their own page.

Result: **1,230 questions**, 1,189 with a key, 64 of them from 2026.

**Page behaviour.** The year list now shows each paper's real count ("2024 paper
· 78 Qs") and marks 2026 "(partial)"; the default paper is the newest with at
least 75 questions, so 2026 is listed but never preselected. Checked:
`node scripts/audit.js` 48 runs clean, 11 interaction checks, 2026 paper starts
with 64 questions and no console errors.

---

## New page — CSAT Practice (27 Nov 2026)

Scope: new `csat-practice/`, `assets/css/csat.css`, `assets/js/csat.js`,
`data/csat-data.js`; one nav + drawer + footer link added to every page (and a
sixth button on the 404); `assets/js/storage.js` gains an additive key;
`assets/css/base.css` gets one measure fix; `scripts/audit.js` now audits the
new page. Cache stamps moved to `?v=20261127x`. No existing data file, storage
key, scoring rule or page script was changed.

- **The bank.** 1,096 CSAT questions, 2011–2026, parsed page by page out of the
  302-page "Topicwise CSAT PYQs 2011–2025" compilation (questions, options,
  answer keys and explanations). 1,056 carry a key; the other 40 are shown as
  unscored — they are mostly Decision-Making items, which UPSC grades by
  preference rather than with a single key. Per year: 48–80 questions, except
  2026 (below).
- **2026.** Four questions of the 2026 paper, the ones whose full text, four
  options and provisional key could be read verbatim from a public source
  (three data-sufficiency items, one inequality item). They are tagged 2026,
  appear in their topics and in the year filter, and the year is labelled
  "partial" so a four-question paper is never mistaken for a full one. No
  further 2026 text could be verified, so nothing else was added.
- **Not included: Data Interpretation.** All 47 DI questions in the source are
  built on bar charts and tables that exist only as images in the PDF, so they
  cannot be answered from text. Questions elsewhere that need a figure the text
  does not carry were dropped the same way (65 in total). The page states this
  where the marking note is.
- **Two modes.** *Full-length tests* — one year's paper in the compilation's
  order on a two-hour countdown with a depleting timer bar, exactly like the
  Prelims simulations. *Sectional tests* — one topic drawn at random from every
  year, 10/20/30/50 or all, with no clock.
- **Marking is CSAT's own.** +2.5 for a correct answer, −0.83 for a wrong one
  (one-third), 0 for a skip, and the results card states whether the score is
  above or below the 33% qualifying line. The Prelims page keeps its +2/−0.66
  untouched; the two pages share components, not scoring.
- **Everything else is the Prelims pattern**, because it already worked:
  question palette with filled/outline/dot states and a legend, flag and
  bookmark, instant-feedback mode, `A`–`D` / `N` / `P` keys, topic-wise
  accuracy and recent attempts in the lobby, a score ring, KPI cards, topic
  bars, and a review list with the source's explanation for each question.
  Progress lives under a new key, `cp_csat_state`, and is included in the
  JSON export/import on the Prelims page.
- **Passages.** 693 questions carry their reading passage or puzzle set-up, shown
  in a scrollable panel above the stem (34vh, 28vh on a phone) so the options
  stay on screen.
- **One shared fix.** `.notice--callout` was measured in `ch`, which is the width
  of "0" in the *loaded* font — when Inter arrived the box grew 77px, the text
  re-wrapped and everything below it moved (CLS 0.19 on this page). It is now
  `50em`, the same ~700px, and font-independent.
- **Nav.** Seven items no longer fit a 768px strip, so the desktop link strip now
  starts at 860px (the drawer covers 768–859 with the same links and 44px
  targets), and the two practice links read "Prelims" and "CSAT" in the strip.
- **Checked.** `node scripts/audit.js` (now 8 pages × 6 widths): no overflow, no
  clipped text, no sub-44px targets, no console errors. CSAT page: 11 interaction
  checks pass (defaults to the newest complete paper, sectional field swap, 10-Q
  set with no clock, keyboard answering, bookmark persistence, submit → score
  1.67/47.5 on 1 correct + 1 wrong, review filters, explanations, retry-wrong,
  theme toggle); CLS 0.007 at 1280 and 0.001 at 390; print renders one clean
  page with the setup controls stripped.

---

## Load smoothness — no more jump on the list pages (27 Nov 2026)

Scope: `assets/css/mains.css`, `assets/css/optional.css`,
`assets/css/syllabus.css`, cache stamp bumped to `?v=20261127w` in every page.
No markup, data, storage-key, scoring or script change.

Found by measuring the real pages (Layout Instability API, one run per page ×
390/1280 × both themes) rather than by eye:

- **Mains PYQs jumped 0.687 CLS on load.** The list is built by `mains.js`
  after the first paint, so the first screen showed the page header, the filter
  bar and the footer — and then the questions arrived and the footer was pushed
  ~30,000px down. `.mains-list:empty` now holds one screen (70vh) while the list
  is still empty; the footer stays below the fold and nothing visible moves.
  When a filter matches nothing the empty state is a child of the list, so
  `:empty` stops matching and no gap is left behind.
- **Optional PYQs, 0.139.** Same reserve on `.opt-list`, plus a second cause: the
  header counts grow from "0 questions" to "1,372 questions", which takes the
  badge row from one line to two below 400px and pushed the whole section down
  32px. The two-line height is now reserved at those widths only (from 412px the
  badges stay on one line and need nothing).
- **Syllabus, 0.081.** The per-paper ring cards are rendered after paint, so the
  toolbar and the tree slid down by one row. `.rings-grid:empty` holds a row
  (two rows on a phone, where the grid is a single column).

Measured after the change: mains 0.687 → **0.021**, optional 0.139 → **0.013**,
syllabus 0.081 → **0.001**; every other page stays ≤ 0.011. All well inside the
"good" band (< 0.1).

Also verified while measuring, and left alone because they are already healthy:
scrolling the 46,000px Mains page holds 55–61 fps with no long tasks, the
reveal/counter/line-draw/ring/funnel animations all run and settle (checked by
sampling opacity, dash offset and transform mid-flight), `prefers-reduced-motion`
shows everything immediately with no transitions, and no page logs a console
error or fails a request. `content-visibility: auto` was tried on the list rows
and rejected: it cut the 213ms render task to 162ms but left the page height
wrong until each row was measured (46,270px → 26,315px), which is a worse
jump than the one it fixes.

---

## Visual polish pass — share card, footer bookend, emblems, print (27 Nov 2026)

Scope: `assets/css/tokens.css`, `assets/css/base.css`, `assets/css/prelims.css`,
`assets/css/mains.css`, `assets/css/optional.css`, `assets/css/about.css`,
`assets/js/theme.js`, `assets/js/motion.js`, `assets/js/prelims.js`,
`assets/css/print.css` (new), `assets/img/banner-share.webp` +
`banner-share.png` (new), and the heads/footers/page headers of all eight HTML
files. **Untouched by design:** the home-page hero, the 3D subject cube
(`cube/index.html` markup and its on-screen styling — it gains only the print
stylesheet link), everything under `/data/`, the `cp_*` localStorage keys and
schema, and the +2 / −0.66 scoring in `assets/js/prelims.js` (the only edit in
that file reads the clock; it does not score). No new fonts, libraries or
network requests; every cache stamp moved to `?v=20261127v`.

- **Social share card.** New 1200×630 `assets/img/banner-share.webp` (PNG
  fallback alongside it), built from the site's own tokens: warm ivory ground,
  "Chinmaya Patro" in Newsreader at display optical size, the subtitle in Inter,
  the terracotta map-pin monogram, and the India outline lifted from
  `index.html`'s `.band-map` SVG as a faint watermark on the right. The hero
  keeps its gate photograph; only the share image changed. `og:image`,
  `og:image:width/height` (now 1200/630), `og:image:type`, `og:image:alt` and
  `twitter:image` updated on all six pages that carry social metadata (the
  noindex 404 and the self-contained cube page carry none, and were left as
  they were).
- **Footer as a bookend.** One modifier, `.site-footer--band`, applies the
  deep-ink `--band-*` treatment to the footer on every page, including the 404
  shell. Brand stays serif in `--band-ink`; links, disclaimer and the map/type
  credit sit in `--band-muted`; hairlines use `--band-line`; hovers use
  `--band-accent`. No raw colour anywhere — measured ratios are commented
  beside the rules (brand 16.6:1 light / 15.9:1 dark, body 8.1:1 / 8.3:1,
  hover 9.4:1 / 9.5:1).
- **theme-color follows the theme.** Every page now declares two metas — the
  ivory default and a `#16130F` counterpart scoped to
  `(prefers-color-scheme: dark)` — and `theme.js` sets *both* on toggle, so the
  browser chrome matches the page whatever the OS preference says. The
  pre-paint inline script in each head sets them too, so there is no flash of
  the wrong chrome colour and no layout impact.
- **Stage emblem in every inner page header.** A 64–96px inline-SVG mark, right
  aligned, stroked in `--stage-ink` at 0.28 opacity: progress-ring cluster on
  Syllabus, stacked paper sheets on Mains, globe/graticule on Optional,
  tally-on-a-scan-sheet on Prelims, the map-pin monogram on About. Drawn in once
  by the existing `[data-draw-svg]` observer, gated on `.js-motion` and off
  under `prefers-reduced-motion`; hidden below 900px; renders nothing if the SVG
  is removed. No raster assets.
- **Prelims quiz polish.** A 3px countdown depletion bar (`scaleX` only) sits
  above the quiz layout in `--stage-solid`, turning to the danger ink in the
  last five minutes; the `.is-urgent` state now pulses the progress text as well
  as the clock. The selected option gets a 2px `--stage-solid` inset ring on top
  of the stage tint, and its A–D key reads as a pressed key. The stem is now
  `--text-lead` Newsreader at the 64ch measure. The question palette reads as
  three shapes in one stage colour — filled = answered, 2px outline = current,
  tint plus corner dot = flagged — with a legend row that mirrors them (and now
  survives the phone layout instead of being hidden).
- **Filter bars and chips.** Active chips are stage chips: `--stage-solid` fill
  with `--stage-on-solid` text (light 4.74 / 9.95 / 6.72:1, dark 4.55 / 5.20 /
  6.09:1). The chip row is now one base.css component (`.chip-row`,
  `.topic-chips`) instead of two diverging copies. The sticky `.filterbar` is
  flat in the flow and gains `.is-stuck` — bottom hairline in `--stage-border`
  plus `--shadow-xs` — from a 1px-sentinel IntersectionObserver in
  `assets/js/motion.js`, which both PYQ pages already load (one implementation,
  no per-page copy). The desktop floating filter panel from the previous pass is
  untouched.
- **About chart chrome.** `.chart-card` is now a modifier over `.card` on the
  five chart cards: card surface, a small-caps title row with a hairline under
  it, and the "numbers as a table" panel recessed onto `--bg-subtle` with an
  inset hairline. The line/bar draw-in animations are untouched.
- **Micro-typography.** `.eyebrow` uses real `font-variant-caps: all-small-caps`
  where the engine supports it, keeping the eyebrow's own tracking; uppercase
  stays as the fallback. `<kbd>` is defined once in base.css — JetBrains Mono,
  hairline border, 2px radius — and the Prelims hint no longer overrides it.
  `font-variant-numeric: tabular-nums` now covers stat values, counters, the
  quiz timer and progress text, dates, chart axis text and table numerics, so
  digits no longer jitter while counting.
- **Print stylesheet.** New `assets/css/print.css`, linked with `media="print"`
  from every page. It re-declares the tokens in a black-ink-on-white palette (so
  the components follow the design system rather than being restyled), strips
  the nav, drawers, buttons, chips, filter bars, skeletons, search controls and
  the today strip, expands every `<details>` (including the `::details-content`
  box in current Chrome/Safari), keeps cards and table rows whole with
  `page-break-inside: avoid`, lands every animation on its end state, and drops
  the stage wash behind page headers to save ink. The syllabus tree, the PYQ
  lists and the About charts print cleanly; the syllabus tree prints the stage
  tab that is open, since the other stages are rendered on demand.
- **Stray merge markers removed.** `syllabus/index.html` arrived with two
  blocks of committed conflict markers (from commit `b63aa03`), which rendered
  as literal `<<<<<<< HEAD` text at the top of the page and again above the
  scripts. Both sides were identical apart from the new print stylesheet link,
  so the file is resolved and the markers are gone.
- **404 stops drifting.** Its inline `<style>` block is gone: the shell
  (`.not-found`, `.not-found-card`, `.nf-btn`, `.nf-footer`) now lives in
  base.css and follows the tokens, and only the India-outline watermark keeps an
  inline rule (with token fallbacks) so the motif still renders if a deep GitHub
  Pages 404 URL is served without the stylesheet. Its footer takes the band
  treatment too.
- **Contrast.** Every contrast-affecting token change carries its measured ratio
  in a comment: the dark `--st-prelims-solid` deepened from `#C0613F` to
  `#B75C3D` because white on the old value measured **4.18:1** (below AA) — it
  is 4.55:1 now, and still 4.07:1 against the dark canvas. The `--band-*` pairs
  used by the footer are measured in both themes, and the print palette is
  measured on white.
- **Checked.** `node scripts/audit.js` at 360/390/412/768/1280/1440 across all
  seven audited pages: no horizontal overflow, no clipped text, no sub-44px tap
  targets, no console errors. Re-run in the dark theme (plus the 404) with the
  same result, and spot-checked for: the emblem hidden below 900px, both
  `theme-color` metas following the toggle, `.is-stuck` arriving on scroll, the
  timer bar depleting, the palette states, and the print PDF (nav gone,
  `<details>` expanded, white page, black ink).

---

## Home — role line under the name (27 Nov 2026)

Scope: `index.html`, `assets/css/home.css` (`?v=20261127t`). No data, storage-key,
scoring or copy change elsewhere.

- **What was added.** A single line, "a UPSC Aspirant", sits directly under the
  `Chinmaya Patro` H1 in the hero, continuing the editorial em dash the heading
  already carried.
- **The formatting.** Set in Newsreader italic at weight 300, in the terracotta
  accent ink, sized `clamp(1.2rem, 2.4vw, 1.7rem)` so it stays a quiet whisper
  beside the display name at 360px and on a wide screen. Tight top margin keeps
  it tucked under the H1; it inherits the existing dark-theme accent ink, so it
  needs no separate dark rule.

---

## New page — "About the exam" (27 Nov 2026)

Scope: new `about/` page, `assets/css/about.css`, `assets/js/about.js`,
`data/about-data.js`; one nav + footer link added to every existing page;
`scripts/audit.js` now audits the new page. No existing page's markup, storage
keys, data globals or scoring changed.

- **What it covers.** Exam pattern (three stages, nine papers, paper-wise
  marks), the 2,025-mark architecture, the CSE 2025 selection funnel, the
  General-category cut-off trend 2015–2025 (tabbed by stage), category-wise
  cut-offs for 2025 and 2024, vacancies and recommendations 2015–2026, the
  CSE 2025 service split, eligibility and attempts, optional subjects and
  services, the CSE 2027 calendar, twelve "nitty gritty" rules and a sources
  note.
- **Charts.** Hand-built SVG (no library): a measured line chart that redraws
  to the container width so axis text keeps its pixel size on a phone, a
  two-series vacancy bar chart with the 2026 estimate drawn as an outline, and
  CSS bar/stack components for the funnel, category gap and service split.
  Every chart carries a `<details>` table of the same numbers.
- **Sources.** Cut-offs and vacancies from UPSC's own cut-off notices and
  final-result press notes; applicant figures from PIB; dates from the Annual
  Calendar 2027. Current as of 27 November 2026 — update `data/about-data.js`
  and the `status` block when new results land.
- **Checked.** `node scripts/audit.js` at 360/390/412/768/1280/1440: no
  horizontal overflow, no clipped text, no sub-44px tap targets, no console
  errors on any of the seven pages. Charts verified at each width and in the
  dark theme.

## About the exam — motion pass (27 Nov 2026)

Scope: `about/index.html`, `assets/css/about.css`, `assets/js/about.js`. Content
and figures unchanged; nothing outside the About page was touched.

- **Scroll reveals.** Every block — section heads, cards, stage cards, tables,
  the twelve notes, the timeline, the source notes — now uses the site-wide
  `.reveal` observer from `assets/js/motion.js`, with per-grid stagger delays.
  The page header rises in on load in four steps.
- **Figures animate when they arrive.** The funnel rows wipe in one by one, the
  cut-off line draws itself along its own length before the points pop in
  sequence, the category bars grow from the left, the vacancy bars grow up from
  the axis (2026 last), the service split wipes in and its legend follows, and
  the 1,750 + 275 marks bar fills left to right.
- **Numbers count up.** The four header facts and the three CSE 2026 figures
  count to their value through `motion.js`'s `data-counter`, formatted in Indian
  grouping.
- **Interaction.** Cards, notes and optional-subject chips lift 2–3px on hover;
  a small pulse marks the "Right now" status.
- **Cheap by design.** Transform, opacity and clip-path only — no filters, no
  layout thrash. Bars use clip-path wipes rather than width changes, so a
  half-finished animation never clips a label.
- **Degrades cleanly.** Every "before" state is gated on `.js-motion`, so with
  JavaScript off the page renders complete; `prefers-reduced-motion: reduce`
  turns every transition, transform and loop off. Switching a chart tab replays
  that chart's draw.

---

## 0. Redesign — "study cockpit" visual pass (27 Nov 2026, later same day)

Scope: tokens, base components, Home, Syllabus, Mains PYQs, Optional PYQs,
Prelims Practice, 404, favicon. No data file, storage key, data global or
JS-dependent element ID was renamed; scoring, filters and saved progress are
untouched. Stack is still plain HTML/CSS/vanilla JS with self-hosted fonts.

### Colour system (`assets/css/tokens.css`)

- **One job per colour.** Terracotta = primary action + active state + Prelims.
  Sage = progress and success only. Sky = Geography/Optional only. Butter = the
  highlight swipe only. The italic accent word is no longer sage — it is ink with
  a butter swipe, which is what freed sage to mean progress everywhere.
- **A stage triplet per exam stage**, defined once and aliased per page through
  `body.page-*`: Prelims `#FBF0EC/#EEC8BA/#A64728/#B8563A`, Mains
  `#EFF1F2/#D2D7DA/#333B42/#3A444C`, Optional `#ECF2F8/#C5D8EA/#2A5278/#2F5F8A`
  (bg / border / ink / solid), each with a dark-theme counterpart. Tags, ring
  strokes, card header bands and chart bars all read `--stage-*`, so a stage
  colour cannot drift between pages.
- Tags are neutral by default; only the **year** tag (`.tag--year`) and the
  status tags carry colour, and the year tag takes the page's stage colour.
- **Contrast re-verified at WCAG AA in both themes**: 17.4:1 ink-on-ivory,
  5.1:1 muted, 4.7:1 white-on-CTA, 7.5:1 sage-on-sage-bg, 7.2:1 sky-on-sky-bg,
  10.1:1 slate ink on slate bg, 15.6:1 band ink on band bg. Dark theme: 16.5:1,
  6.9:1, 9.8:1, 9.3:1, 9.8:1, 9.9:1, 15.9:1. Every pair is commented beside the
  value in `tokens.css`.
- New tokens for the redesign: `--st-*` stage triplets, `--band-*` (deep ink
  section), `--skeleton-*`, `--meter-track`, and a slightly tightened type scale
  (`--text-hero`, `--text-h2`, `--text-eyebrow`, `--measure` 64ch).

### Shared components (`assets/css/base.css`)

- `.tag--year`, `.tag--stage`, `.meter`, `.skeleton`, `.filterbar` +
  `.filterbar-count`, `.density-toggle`, `.keynav-hint`, `.band`, `.toast--tick`,
  `.is-celebrating` ring pulse, `.empty-state` compass motif, monogram styles.
- Type hierarchy: eyebrow 11px caps at 0.14em tracking with a fixed 12px gap to
  the heading, then the serif heading, then a smaller lead — three clear tiers.
- Scroll anchoring: `.pyq-item`, `.opt-card`, `.mains-group`, `.unit-details`
  carry `scroll-margin-top` so the sticky bars never swallow the row you jumped
  to.
- Touch targets re-asserted last in the file (44px) for the density chips,
  filter-bar toggle and Today-strip link.

### Home (`index.html`, `assets/css/home.css`, `assets/js/home.js`)

- **H1 is the name** — `Chinmaya *Patro*` — and "UPSC Civil Services Aspirant —
  Geography Optional" moved into the eyebrow/subtitle row, so the heading is one
  line at 360px instead of three.
- **One dominant CTA** ("Start today's Prelims drill"); Syllabus, Mains PYQs and
  Optional PYQs became quiet text links underneath.
- **New "Today" strip** under the intro: streak, topics touched this week, and a
  "continue where you left off" shortcut. All three read from the existing
  localStorage keys and say so in words ("No streak yet", "No drills yet",
  "Start your first drill") when empty. `prelims.js` now also records a `topics`
  array on each new attempt (additive field, no key or schema change) so the
  weekly figure is real rather than estimated.
- **Cube moved off the portrait** into its own 300px panel with a 176px cube
  (160px on phones), an always-visible "Drag to spin · tap a face" hint at every
  breakpoint, and the tap-friendly subject chips kept for mobile. Idle rotation,
  drag, keyboard focus-snap and reduced-motion behaviour are unchanged.
- **Desk inventory** cards are stage-coloured (Prelims terracotta, Mains slate,
  Optional sky, Syllabus a tri-colour band because it spans all three) with an
  icon, a count-up number, and a thin sage meter for the personal metric
  (covered / written / attempted / streak). Cards load in a `loading` state with
  shimmer skeletons and switch to a plain "Data file missing — add …" message
  when a dataset is absent; a stuck dash is no longer possible.
- **Three stages** cards shortened to one sentence plus three micro-stats
  ("100 Q · 2 hrs · +2 / −0.66"), with a stage header band and a large faint
  numeral. Tilt stays on desktop; touch gets a press/scale state instead.
- **Contrast band**: a deep ink section now carries the India map, larger, with a
  faint Optional-zone wash clipped to the outline and three pulsing location
  dots (Mumbai, Kolkata, Chennai — positions derived from the repo's own Albers
  projection in `scripts/build-geo.py`, calibrated against the two reference
  points already in the file). The technical boundary-data sentence moved out of
  the map caption and into the footer.
- **Exam-timeline strip** (Prelims · Mains · Written · Interview) sits between
  hero and inventory as a visual anchor.
- The italic highlighted word is kept on Home and Syllabus only; other headings
  are plain.

### Mains PYQs (`mains-pyqs/index.html`, `mains.css`, `mains.js`)

- **Sticky compact filter bar** under the nav holding a live result count
  ("120 of 1,165 shown · by topic"), the density toggle, a j/k hint, and the full
  filter panel one tap away on every width (open by default on desktop).
- **Density toggle** (Comfortable / Compact) tightens row padding, type and the
  action pills without hiding anything.
- **Collapsible groups** with per-group progress ("0/6 written" + a sage meter)
  that updates in place when you tick an answer written.
- **j / k keyboard navigation** moves a focus cursor down/up the visible
  questions and scrolls them into view.
- Only the year tag is coloured now; subject, topic and marks tags are neutral.

### Optional PYQs (`optional-pyqs/index.html`, `optional.css`, `optional.js`)

- **Ranked horizontal bar chart**: topics sorted by questions asked, each row
  carrying a rank number, a bar in the Optional sky, the count, and a tiny
  sparkline of the years that topic appeared. Click-to-filter, the collapse
  toggle and the width-change re-render all still work.
- Same sticky filter bar, live count, density toggle and j/k navigation as Mains.
- Year tag coloured; paper/topic/marks tags neutral.

### Syllabus (`syllabus/index.html`, `syllabus.css`, `syllabus.js`)

- **Stage-coloured rings**: the ring stroke, card header band and paper code take
  the colour of the active tab (Prelims terracotta, Mains slate, Optional sky).
- **Sticky mini overall-progress bar** under the nav so "how far along am I?" is
  always on screen.
- **Completion celebration**: ticking the last topic of a unit pulses that
  paper's ring and shows a tick toast ("Unit complete — Geomorphology 8/8"),
  fired only on the tick that completes the unit. Skipped under reduced motion.
- The toast helper gained an optional `variant` argument (`'tick'`), used only
  for this.

### Prelims Practice (`prelims-practice/index.html`, `prelims.css`, `prelims.js`)

- **Thin top progress bar** pinned under the nav during a paper.
- **Timer pulses** in the last five minutes (`transform`/`opacity` only, off
  under reduced motion).
- **Larger option cards** (60px min, 34px key) with a smooth selection motion and
  a matching press state.
- **Optional instant-feedback mode**: a new checkbox in the setup card reveals
  the key as you answer (correct/incorrect option styling plus a one-line
  verdict). Off by default, so normal practice is unchanged.
- **Results open with a large score ring** (percentage in the middle, marks and
  the correct/wrong/skipped line beside it) before the KPI cards and subject
  bars.

### Brand and polish

- **New monogram**: italic serif "CP" inside a map-pin / compass head, used for
  the nav mark on every page and for `assets/img/favicon.svg`; the 192 and 512
  PNG app icons were re-rendered from it.
- **Custom 404** with the India outline as a watermark motif, and polished empty
  states (compass rose + one clear next step) across all four lists.
- Micro-interactions: theme toggle already eases; new tick toast, ring pulse,
  skeleton sweep, meter fill and score-ring draw — all transform/opacity based
  and all disabled under `prefers-reduced-motion`.
- Every asset link carries `?v=20261127f`.

### Note on the superseded institutional pass

Three commits landed on `main` while this work was in progress (`d4bc61b`,
`d3fbece`, `8d18758` — "institutional redesign: ruled geometry, consolidated
palette"). That pass moved to 2–4px radii, replaced shadows with hairlines, and
deleted the count-up counters, the tilt handler and the butter swipe. This
redesign supersedes it per the brief: the counters, the desktop tilt and the
butter swipe are restored, and the ruled-geometry styling is replaced by the
warm editorial system described above. The institutional commits stay in the
history through the merge.

### Verification

- `node scripts/audit.js` across 360 / 390 / 412 / 768 / 1280 / 1440 for all five
  pages: **0 horizontal overflow, 0 clipped text, 0 sub-44px touch targets,
  0 page errors**.
- Functional pass: Mains density + group collapse + j/k, Optional chart
  click-to-filter, Syllabus tick → mini bar, Prelims full quiz run with instant
  feedback and the score ring.
- Screenshots: light and dark, 390 and 1440, for all five pages.

---

## 1. Question-count mismatch (Home 1,572 vs Optional PYQs 1,372)

**Result: 1,372 is correct. The 1,572 figure does not exist in the current source
data and could not be reproduced from any file in the repository.**

How the count was established (all from `data/optional-data.js`):

| Check | Value |
|---|---|
| `window.PYQ_DATA.questions.length` (actual rows) | **1,372** |
| `metadata.totalQuestions` (declared total) | **1,372** |
| Sum of `metadata.unitCounts` (20 units) | **1,372** |
| Paper I rows / Paper II rows | 702 / 670 (sum 1,372) |
| Duplicate `id` values | 0 |
| Rows whose `unit` is missing from `unitCounts` | 0 |

Every path through the old code also produced 1,372: `home.js` counted
`PYQ_DATA.questions.length`, and `optional.js` set the banner from the same
normalised array, while `metadata.totalQuestions` — the only other number in the
dataset — is 1,372 as well. `grep` across all HTML/JS/CSS/Markdown finds no
literal `1572` or `1,572` anywhere in the repo, and no historical revision of
`data/optional-data.js` in git contains it either.

**Most likely origin of the 1,572 you saw:** a stale browser/deployment cache of
an earlier build, or a typo when the number was quoted. It is not a value this
codebase can produce today.

**Root cause of the *class* of bug (two numbers that could drift):** the Home
counter and the Optional banner each had their own copy of the counting logic
(`home.js` counted rows; the banner text was built separately and the dataset
also carried a hand-maintained `metadata.totalQuestions`). Two independent code
paths plus a hand-maintained total is exactly how a 1,572-style mismatch appears.

**Fix — one shared value, one data source:**

* New `assets/js/data-counts.js` exposes `window.StudyCounts.optionalQuestions()`,
  which reads `window.PYQ_DATA.questions` and cross-checks the row count against
  `metadata.totalQuestions`, logging a console warning if they ever diverge.
* `home.js` now takes **all four** desk-inventory numbers from `StudyCounts`
  (syllabus / mains / optional / prelims) instead of its own helpers.
* `optional.js` sets the header badge from `StudyCounts.optionalQuestions()`.
* Verified live: Home "Geography Optional" = **1,372**, Optional PYQs badge =
  **1,372**, both from the same array.

---

## 2. Map data source

Both India maps (Home "My approach" panel and the Optional PYQs region map) are
generated from a vetted boundary dataset — **no outline was hand-drawn**.

* **Source:** `udit-001/india-maps-data` → `geojson/india.geojson`, a
  district-level dataset derived from the DataMeet / Census-2011 India boundary
  set and updated for the 2019 reorganisation. It carries **Jammu & Kashmir and
  Ladakh as separate units**, **Arunachal Pradesh** within the Indian claim, and
  **Andaman & Nicobar Islands** and **Lakshadweep** at their true positions.
* **Processing** (`scripts/build-geo.py`, `scripts/build-region-map.py`):
  districts dissolved to states with Shapely, simplified (0.05° for the Home
  outline, 0.085° for the region map), projected to an **Albers equal-area conic**
  (standard parallels 12°N and 35°N, central meridian 80°E, latitude of origin
  24°N) and emitted as SVG path data. Latitude/longitude graticules and the
  Tropic of Cancer are drawn through the same projection, so they curve correctly.
* **Honest limitation:** the dataset depicts Indian-administered territory. It
  does **not** include Pakistan-administered Kashmir (PoK) or Aksai Chin, so it
  is not identical to Survey of India's official depiction of the full claimed
  boundary. Say the word and I can swap in an SoI-consistent file — the build
  script takes any GeoJSON with a state-name property.
* The Optional map's regions are **unions of states** (documented groupings used
  for filtering), labelled as such in the UI: "Regions are state groupings, not
  official physiographic boundaries."

---

## 3. Per-page changelog

### Shared (`tokens.css`, `fonts.css`, `base.css`, `nav.js`, `data-counts.js`)

* **3-tier light palette:** alabaster page `#FAF8F5`, white elevated cards
  `#FFFFFF`, warm sand bands `#F2EDE6`; hairline borders
  `rgba(28,25,23,0.08)` and warm stone `rgba(120,98,82,0.22)`.
* **Buttons:** primary CTA is solid terracotta with a top inner highlight,
  11px radius, `translateY(-1px)` hover lift with a warm shadow, press
  feedback, and a `:focus-visible` ring. Fill deepened to `#B8563A`
  (`--accent-cta`) so white label text clears WCAG AA at 4.7:1 (the old
  `#D97757` was 3.1:1). Secondary CTAs are white surfaces with a 1px warm
  stone border and a `→` icon that nudges on hover. Segmented "GROUP BY"
  control rebuilt as a sand track with a white active pill.
* **Typography:** display/headings Newsreader (tight −0.025em tracking, 1.1
  line-height); body and UI in Inter at 16px with a 62ch measure; **JetBrains
  Mono** (self-hosted, 400/500, Latin subset) with `tabular-nums` for data,
  coordinates, years, counters and the quiz timer. Fonts are preloaded and use
  `font-display: swap`; no external requests.
* **Eyebrows** standardised at 0.72rem / 0.12em letter-spacing / terracotta ink.
* **Mobile nav:** below 768px all five pages use the same hamburger →
  right-hand **slide-over drawer** with an in-panel header and close button,
  focus trap, Escape-to-close, `aria-expanded` on the toggle and `aria-current`
  on the active link; body scroll is locked while open.
* **Sliding active-tab indicator** on every `.tabs` group (Syllabus, Optional,
  Prelims), following `aria-selected` changes, resize and font load. Below
  768px tab strips scroll horizontally instead of wrapping, so the indicator
  never sits on the wrong row.
* **Reveals:** 380ms, 12px translateY, transform/opacity only, no blur filter,
  fire once; all animation wrapped in `prefers-reduced-motion` fallbacks.
* **`[hidden]`** now wins over component `display` rules (it previously lost to
  `.btn { display: inline-flex }`).
* 44×44px minimum touch targets for every control below 768px.

### Home (`index.html`, `home.css`, `home.js`)

* Hero is a spacious two-column grid (48–64px gutter) on desktop; the four CTAs
  sit in a **balanced 2×2 grid** (full-width two columns on Android down to
  360px) — the orphan fourth button is gone.
* Hero photo: `<picture>` with **AVIF + WebP srcset** (480/720/967w), explicit
  `width`/`height` and `aspect-ratio` for zero layout shift, `fetchpriority="high"`,
  `decoding="async"`, tuned `object-position` (66% 40% desktop, 62% 34% mobile)
  so the face and the UPSC gate both stay in frame.
* **3D cube rebuilt:** frosted-ceramic faces with crisp rims, micro-icons +
  labels, soft ground shadow, on a dedicated pedestal in the photo's corner
  with 24–32px of clear space from the copy. Idle rotation (~9.6°/s), pause on
  hover, click-and-drag with inertia, faces are real `<button>`s that navigate
  (`?paper=` deep link) and snap to the front on keyboard focus, rotation stops
  when off-screen (IntersectionObserver). On Android the cube is 136px and sits
  under the photo with a 44px **subject chip** row as a tap-friendly alternative.
* Hero entrance is 280ms with no washed-out button state.
* India map: vetted path (see §2), graticule, Tropic of Cancer label moved into
  the open Arabian Sea margin with a leader line and a `paint-order: stroke`
  halo, refined New Delhi / Kanyakumari markers, scroll-triggered stroke draw-in.
* Desk inventory counts now come from `StudyCounts` (see §1).

### Optional PYQs (`optional-pyqs/index.html`, `optional.css`, `optional.js`)

* **Topic frequency chart** rebuilt as stacked rows: full topic name left,
  question count right-aligned on the same line, bar underneath. **No ellipsis
  at any width** — the old SVG label truncation ("Perspectives in Human
  Geograp…") is gone. Rows remain clickable to filter.
* New **interactive region map** on "Paper II · India & Mapping": 8 clickable
  regions (state groupings), hover tooltips on desktop, tap + tooltip on mobile,
  keyboard-operable (each region is a `role="button"` with `tabindex="0"`,
  Enter/Space, `aria-pressed`), a parallel legend of 44px buttons, and live
  question counts per region. Selecting a region filters the list by matching
  the question text against that region's documented place-name keywords
  (keyword lists live in `assets/js/india-map.js`).
* Filters collapse behind a **Filters** button below 768px (with a live summary
  of the active filters); desktop keeps the panel open.
* Header badge reads the shared count.

### Mains PYQs (`mains-pyqs/index.html`, `mains.css`, `mains.js`)

* Filters collapse behind a **Filters** button below 768px; questions now sit
  above the fold. `?paper=GS%20Paper%20II` deep links preselect a paper (used by
  the Home cube faces and subject chips).
* Card action toggles are 44px targets on Android.

### Follow-up (27 Nov, second pass)

* Removed the **"Source reference ↗" / "Open Ethics case source ↗"** link from
  Mains PYQ cards at your request. The card actions are now just *Mark answer
  written* and *Bookmark*. The `sourceUrl` fields stay in `data/mains-data.js`
  (data files untouched); the now-unused source-map plumbing in `mains.js` and
  the `.source-link` styles were deleted.
* Asset query strings normalised to `?v=20261127d` on all pages.

### Dark theme (27 Nov, third pass)

Light stays the default; dark is opt-in and remembered per browser.

* **Switch:** a moon/sun button in the header of every page (`data-theme-toggle`,
  40px, 44px on Android), `aria-pressed` + action-labelled `aria-label`.
* **No flash:** a 6-line inline script in each `<head>` applies the saved choice
  before the stylesheets paint.
* **Persistence:** `cp_theme` (`'dark'` when chosen, removed for light). This is
  a new, additive key — every existing progress key and its schema is untouched,
  so saved syllabus ticks, written answers, bookmarks and quiz history survive.
  Two open tabs stay in sync via the `storage` event.
* **Palette:** a `:root[data-theme="dark"]` block re-maps the same tokens (warm
  charcoal `#16130F` page, `#201C17` cards, lifted terracotta accent) so no
  component needed a second stylesheet. Hard-coded light values in the CSS were
  replaced with tokens (`--nav-bg`, `--callout-bg`, `--ceramic-*`, `--zone-fill`,
  `--sheet-bg`, `--card-grad-*`, `--highlight`, `--indicator-bg`, …).
* **Details handled:** the editorial butter swipe becomes a soft sage wash in
  dark; the 3D cube gets darker ceramic faces with brighter rims; the map
  regions, question palette sheet, tooltips, tab indicator, quiz callout and the
  404 page all follow the theme. `color-scheme` and `meta[theme-color]` switch
  with it, so native controls and the mobile browser chrome match.
* **Contrast (dark):** body text 16.5:1, secondary 11.1:1, muted meta 6.3–6.9:1,
  accent ink 8.2–8.9:1, sage/sky/warning tints 9.3–10.5:1, white on the CTA
  4.7:1 (5.5:1 on hover). Light-theme values are unchanged.

### Prelims Practice (`prelims-practice/index.html`, `prelims.css`)

* The amber "Answer Key Note" is now a refined **left-accented callout**
  (3px terracotta rule, soft tint, compact padding, dismiss × on mobile) inside
  the page hero, above the tabs.
* Question palette: **sticky sidebar on desktop**; below 920px it becomes a
  **sticky horizontally scrollable strip** under the header with 44×44px
  buttons and snap scrolling.
* Question stem keeps the editorial serif for long-form reading.

### Syllabus Tracker

* Sliding active-tab indicator on the stage tabs; tab strip scrolls instead of
  wrapping on Android; touch targets raised to 44px.

### 404

* Version-tag refresh only (no structural change; it is not one of the five
  pages in scope).

---

## 4. Verification

Automated audit (`scripts/audit.js`, headless Chromium) on every page at
**360, 390, 412, 768, 1280 and 1440px**, checking horizontal overflow, clipped
text, sub-44px touch targets and JS errors:

| Page | 360 | 390 | 412 | 768 | 1280 | 1440 |
|---|---|---|---|---|---|---|
| Home | PASS | PASS | PASS | PASS | PASS | PASS |
| Syllabus Tracker | PASS | PASS | PASS | PASS | PASS | PASS |
| Mains PYQs | PASS | PASS | PASS | PASS | PASS | PASS |
| Optional PYQs | PASS | PASS | PASS | PASS | PASS | PASS |
| Prelims Practice | PASS | PASS | PASS | PASS | PASS | PASS |

30/30 combinations: **0px horizontal overflow, 0 clipped text nodes, 0 touch
targets under 44px, 0 console/page errors.** Desktop (1440px) and mobile
(390px) were additionally reviewed visually.

Functional checks run in the same harness:

* Region filter: Paper II pool 670 → 123 (Indo-Gangetic Plain) → 8 (Islands);
  `aria-pressed` and legend state stay in sync; zones are keyboard-focusable.
* Cube: idle rotation active, keyboard focus snaps the focused face to the
  front (`rotateY(-180deg)` for the back face), faces are `<button>`s.
* Drawer: `aria-expanded="true"`, focus lands on the close button, Tab stays
  inside the panel, Escape closes and restores focus to the toggle.
* Filters drawers: collapsed by default below 768px, expand on tap.
* Palette: 20 buttons at 44×44px, `overflow-x: auto`, panel `position: sticky`.
* Contrast: white on the primary CTA 4.7:1; body ink 17.4:1 on the page,
  5.1:1 for muted meta text, 5.3–7.5:1 for the accent/sage/sky tints.

## 5. What I could not verify

* **Lighthouse mobile 90+** — not run; this environment has no HTTP origin to
  audit against (pages were tested from `file://`). What I could measure
  instead: all scripts are `defer`red, fonts and the hero image are preloaded,
  the hero image has fixed dimensions (no CLS), and no external requests are
  made. The two new deferred scripts (`data-counts.js` ~3 KB,
  `india-map.js` ~38 KB, Optional page only) are the main additions to the
  payload.
* **Critical CSS inlined** — not done. Stylesheets remain separate files
  (tokens → base → page) with the two text fonts preloaded; inlining the
  critical subset is a separate build step I did not introduce.
* **Real Android hardware / Safari / Firefox** — layout verified in headless
  Chromium at the six widths only.
* **Screen-reader output** (NVDA/TalkBack) — ARIA attributes were set and
  spot-checked in the DOM, but no assistive technology was run.
* **The 1,572 figure** — could not be reproduced from any file or git revision;
  see §1 for the evidence trail.
* **Site-wide announcement / countdown bar** — not added: it needs a verified
  exam date, and the brief only asked for it "if adding" one.

## 6. Regenerating the map data

```
python3 scripts/build-geo.py         # Home outline + graticule → geo/india_outline.json
python3 scripts/build-region-map.py  # Region geometry → assets/js/india-map.js
```

Both scripts are checked in for transparency and take the source GeoJSON as an
argument (default `geo-src/india.geojson`, which is not committed — download it
with the `curl` line in the script header). Run them from the repo root.
`node scripts/audit.js` re-runs the six-width layout audit.

## 7. Hero cube placement (27 Nov 2026)

**What was wrong.** The 3D subject cube lived in the same flex row as the photo
caption (`hero-figure-foot`), pulled up with `margin-top: -46px`. That put the
plate half outside the photograph and *across* the decorative offset frame, left
the caption stranded mid-air at the far right of a 190px-tall empty row, and on
phones the frame's vertical rule ran behind the plate, so it looked like a card
dropped into a box.

**What changed** (`index.html`, `assets/css/home.css`):

* The photo and the cube now share a `.hero-photo` wrapper, which is the
  positioning context. The offset frame moved from `.hero-figure::before` to
  `.hero-photo picture::before`, so it hugs the image alone and nothing crosses it.
* Desktop (≥960px): the plate is anchored inside the photo's bottom-left corner
  (`position: absolute; left: 20px; bottom: 20px`) at 108px, clear of the banner
  and the portrait, with `--cube-pad` (18px) wide enough that the rotated cube's
  corners stay inside the plate.
* Phones (<960px): the plate drops back into normal flow, centred under the photo
  at 132px — the size that keeps every face a 44px+ tap target once rotated —
  followed by the caption and the subject chips in one column.
* The caption is now a single full-width row under the photo on desktop, and
  `hero-figure-foot` and the `padding-bottom: 2.5rem` that reserved room for the
  overhang are gone.

**Checked:** `node scripts/audit.js` — 30/30 page×width rows clean (no overflow,
no truncation, no small tap targets). Screenshots at 1512, 1024, 390 and 360.
Tap on the front face still opens `mains-pyqs/index.html?paper=GS%20Paper%20II`
and a 90px drag still spins the cube without navigating — both identical to the
previous build.

## 8. Hero cube: card removed (27 Nov 2026, follow-up)

The white plate around the cube read as a panel stuck onto the photograph. The
cube now stands on its own:

* `.cube-pedestal` lost its border, background, shadow, blur and padding — it is
  only a positioning box for the cube and its ground shadow. Desktop keeps the
  cube anchored inside the photo's bottom-left corner (108px, 20px in), where the
  cream faces and the soft ground shadow sit directly on the scene.
* The "Drag · tap a face" line is hidden at ≥960px: over the fence it was
  unreadable and the grab cursor plus the four CTAs already carry the
  affordance. On phones the cube sits on the page background, so the hint stays
  there in muted ink.
* Phones: the plate is gone too — the cube (132px, still a 44px+ tap target per
  face) floats centred under the photo with a little more breathing room
  (`space-5`).

**Checked:** `node scripts/audit.js` 30/30 clean; screenshots at 1512, 1024, 390;
front-face tap and 90px drag behave exactly as before.

## 9. Editorial type: accent word + butter swipe (27 Nov 2026)

Display headings now carry one italic accent word in sage green, sitting on a
soft butter swipe — the "Ideas worth *thinking* about" treatment.

**System** (`tokens.css`, `base.css`):

* New tokens `--highlight: #F7E8C4` and `--highlight-soft: #FBF3DC`.
* `.accent` — Newsreader italic, `--sage-ink`, `white-space: nowrap`, with a
  `::before` swipe behind its lower half (0.52em tall, `rotate(-0.7deg)
  skewX(-4deg)`, softly asymmetric corners so it reads hand-drawn rather than
  geometric). `isolation: isolate` keeps the swipe above the section background
  and below the glyphs; it inherits the heading's font-size, so one rule serves
  the 4.1rem hero and the 2.1rem page headers.
* Rule of use: one accent per display heading (h1/h2 only), never two, and not
  on panel/chart titles — those stay plain so the accent keeps its meaning.

**Applied to:** home h1 ("Aspirant") and its three h2s ("live", "preparing",
"approach"); page h1s on Syllabus ("Tracker"), Mains PYQs ("PYQs"), Optional PYQs
("PYQs"), Prelims Practice ("Practice") and 404 ("syllabus").

**Checked:** `node scripts/audit.js` 30/30 clean; screenshots at 1512, 1024, 390
and 360 for all five pages plus 404; accent text is `--sage-ink` on `--highlight`
(≈6.9:1, well past AA). Asset URLs bumped to `?v=20261127d` site-wide.

## 10. Hero rebuilt as a full-bleed photograph (27 Nov 2026)

The two-column hero with the photo plate is gone. The gate photograph now runs
full width under the navigation and fades into the page, and the opening copy
sits beneath it — the layout from the reference screenshot, with its problems
fixed.

**What changed** (`index.html`, `home.css`, `tokens.css`):

* `.hero-band` — full-bleed `<picture>` at `clamp(190px, 26vh, 330px)`,
  `object-fit: cover` at `58% 30%`, with a `::after` gradient from transparent
  to `--bg-page`. The fade reads from a new `--page-rgb` token (light and dark
  values), so it lands on the right colour in both themes.
* `.hero-band-tag` — the "Dholpur House · New Delhi" pill, on `--bg-card` so it
  stays legible when the theme flips.
* Identity row: profile ring, `Public Study Desk` eyebrow, then
  "Geography Optional · Civil Services Examination".
* The h1 is the name alone; the role sits under it as a block (`.hero-role`,
  `0.45em`, `--ink-secondary`) carrying the one accent word — so no stranded
  em-dash and no three-line display block.
* The cube moved out of the photo into a `.hero-aside` column beside the copy
  (right-aligned on desktop, below the CTAs on phones), with the caption
  "Six pillars of the examination cycle" under the drag hint. Its ground shadow
  was softened to 0.14 alpha now that it sits on flat ivory.
* Hero height trimmed (`26vh` band, tighter `padding-top`) so the four CTAs sit
  inside a 900px viewport instead of below the fold; mobile cube raised to
  146px so every face clears the 44px tap target at any spin angle.

**Checked:** `node scripts/audit.js` twice, 30/30 clean both runs; screenshots at
1512, 1024, 768, 390 and 360 plus the dark theme; front-face tap still opens
`mains-pyqs/index.html?paper=GS%20Paper%20II`, drag still spins without
navigating. Asset URLs bumped to `?v=20261127e`.

---

## 11. Standalone GS Cube page (27 Nov 2026)

Scope: new `cube/index.html`, one link added on the home page, no changes to
`assets/css`, `assets/js`, data files, storage keys or scoring.

**What changed:**

* `cube/index.html` — the six-sided syllabus cube as its own page: History,
  Geography, Polity, Economy, Ethics, Environment on the six faces, each face
  carrying the subject name, a short accent rule and a one-line thought. Drag,
  arrow keys and the subject chips all turn it; clicking a chip or a face turns
  the shortest way to bring that face forward. Idle drift stops for good on the
  first interaction, and `prefers-reduced-motion` disables it from the start.
* Fonts are the site's self-hosted families (`../assets/css/fonts.css`):
  Newsreader for the display serif and the italic thought lines, Inter for body,
  JetBrains Mono for the face numbers and chips. No Google Fonts request, so the
  page keeps the "no external requests" rule.
* `index.html` — the cube panel caption now links to `./cube/index.html`
  ("open the full cube"), so the page is reachable from the home page.
* The home-page cube is untouched: still the icon-and-label ceramic cube, still
  the buttons that open the matching PYQ paper.

**Checked:** page rendered at 1200×900, six faces present, no external asset
requests beyond the repo's own fonts, no `[cite:...]` artefacts.

---

## 12. Desktop hero band: the whole frame, head to feet (27 Nov 2026)

The band stretched a 4:3 photograph across the full window width, so `cover`
cropped it to whatever the band height allowed — head to waist at 1440, a little
lower at 1920. On a phone the band is narrow, so the same crop rule shows nearly
the whole figure; that is the difference the desktop view was missing.

**What changed** (`home.css`, two new images, `index.html` version bump):

* Above 768px the photograph is no longer stretched to the band width. It keeps
  its natural 967:728 ratio at the band's full height, pinned to the right edge,
  so nothing of the figure is cut at any window width.
* `assets/img/banner-backdrop.webp` / `.avif` (9 KB) — a pre-blurred, slightly
  desaturated copy of the same frame, used as the band's background so the
  remaining width still reads as the scene rather than a flat block. Blurred
  once at build time instead of with a live `filter`: a filtered pseudo-element
  painted over the photograph in Chrome.
* The frame's left edge is feathered into the backdrop with a `mask-image`
  gradient (30% of its width) instead of ending on a hard vertical seam.
* `.hero` no longer sets `isolation: isolate`. Inside an isolated stacking
  context Chrome dropped the masked photo layer entirely and the band rendered
  as blur only. Nothing in the hero uses blend modes, so the isolation was not
  doing any work.
* Band heights: `clamp(440px, 64vh, 620px)` from 768px, `clamp(520px, 70vh,
  700px)` from 1500px, so the figure keeps a similar share of a very wide window.
* The "Dholpur House · New Delhi" tag moved to the left, since the figure now
  holds the right edge, and the bottom fade starts at 90% so the trousers and
  shoes are not washed out.
* Phones (<768px) are untouched: the same full-bleed crop as before.

**Checked:** `node scripts/audit.js` 36/36 clean; band screenshotted at 390, 768,
800, 1024, 1568 and 1920 plus the dark theme, full figure visible in every
desktop shot; asset URLs bumped to `?v=20261127j`.

---

## 13. GS Cube: mobile fixes (27 Nov 2026)

Scope: `cube/index.html` only. No change to the six faces, the copy, the
snap targets or the storage keys; nothing else in the repo was touched.

Found by rendering the page at 320×568, 360×640, 390×844, 740×360 landscape
and 1280×800:

* **The cube sat on top of the subject chips.** The stage was a flex item with
  a fixed `1.9 × --s` height, so on a short phone the column squeezed it to
  168px while the rotated cube still needed ~230px — it spilled over the chip
  row. The stage is now `flex:none`, its height is `1.6 × --s` (close to the
  rotated cube's real bounding box), and on very short phones `1.55 × --s`.
* **The cube ignored the screen height.** `--s` was `clamp(168px,46vmin,320px)`,
  which on a tall phone was fine but on a 320-wide phone produced a cube that
  could not fit the column. It is now
  `clamp(140px,min(46vmin,30vh),320px)`, so height counts as much as width.
* **The cube was small on a phone.** Shrinking it to keep the header and the
  chip list on one screen left a 165px cube in the middle of a 360px display.
  Portrait ≤640px now sizes it from the screen — `--s:min(68vw,40vh)`, i.e.
  245px at 360×640 and 265px at 390×844 — which is the largest square whose
  rotated silhouette (about 1.38×) still clears the width. The page scrolls to
  the chips instead, so the cube owns the first screen.
* **Landscape phones were clipped at the top.** `justify-content:center` on an
  overflowing flex column cuts off the first item. It is now
  `justify-content:safe center` (plus `min-height:100svh`, so iOS Safari's
  toolbars no longer hide the footer). Landscape ≤520px tall switches to a
  two-column grid: header, chips and footer on the left, cube on the right.
* **Face type did not fit a small cube.** `.face__name` had a 22px floor, which
  overflows a 140px face; the floor is 15px and the face padding starts at
  10px.
* **Phones showed a stripped cube.** A `max-width:420px` rule hid the italic
  line under each subject name, so a phone got a different, emptier cube than a
  desktop. That rule is gone: every face carries the number, the name, the rule
  and the line at every size, and the line's floor is 10px so it still fits a
  217px face (measured: no face overflows its box at 320, 360 or 390).
* **The cube drifted on load.** It auto-spun until the first interaction, which
  made a still image of it impossible to catch. It now sits at its authored
  `rotateX(-18deg) rotateY(-32deg)` from the first paint and only moves when
  the visitor drags, taps a chip, or presses an arrow key.
* **A notch at every cube corner.** The faces carried
  `border-radius:clamp(9px,3.6%,16px)`, so each rounded corner left a wedge
  where the page background showed through the seam between two faces — a
  hairline on desktop, a visible bite at phone size, and the cube read as
  broken rather than solid. `--r` is now `0`: square faces meet edge to edge at
  every angle, so there is nothing to show through. (An earlier attempt filled
  the seam with three inset interior planes; that is removed with it.)
* **"Click" on a device with no pointer.** On `hover:none` the header says
  "Tap a subject below", the footer drops the "Arrow keys" hint, and "Click a
  face" becomes "Tap a face".
* **A swipe that ended on a face opened it.** The drag handler now counts
  travel and swallows the click that follows a gesture of more than 8px, so a
  swipe turns the cube without snapping to whichever face it finished over.
  Dragging also clears the active chip, which previously stayed lit after a
  manual turn.
* **"Back to Study Desk" was a 38px-tall tap target** (a bare inline link). It
  is now an inline-block with 15px vertical padding — 44px.
* Short phones (≤640px tall, portrait) drop the footer, which only repeats the
  header, and tighten the body padding and gap.

**Checked:** rendered at 320×568, 360×640, 390×844, 412×915, 740×360,
768×1024 and 1280×800 — 0 horizontal overflow everywhere, no console errors,
every `a` and `button` at least 44px tall, and the cube fully inside the
viewport at every size (rotated silhouette at 360×640: 242px inside 360px).
Portrait phones now scroll only as far as the chip list (0–109px) instead of
the cube being shrunk to fit them. Chip tap snaps the correct face (`Polity` →
`rotateY(-180deg)`); a swipe after that moves the cube to `-146deg` without
snapping back or leaving the chip lit. Light and dark both viewed at 360×640.
`node scripts/audit.js` 36/36 clean across the five desk pages.

**Not checked:** a physical phone — all of the above is Chromium with
`isMobile:true, hasTouch:true` at the listed viewports. iOS Safari's 3D
`preserve-3d` rendering and its URL-bar behaviour should be confirmed on the
device.

---

## 14. Home: the hero cube is now the whole cube (27 Nov 2026)

Scope: `index.html` (the hero panel), `assets/css/home.css`, cache stamp. The
GS Cube page, the desk pages and every link target are untouched.

The hero panel showed a six-face cube carrying only an icon and a subject name,
with the line "The examination cycle, one face per subject · open the full
cube" underneath — so the page's own cube was a teaser and the real one lived
on another URL. That is now one cube, shown in place:

* Every face carries the full entry the GS Cube page uses: the number in mono,
  the subject in the display serif, a hairline rule, and the italic line
  ("Rules outlive the people who wrote them.", "Terrain writes the first draft
  of every story.", …). Nothing is hidden on small screens.
* The icons are gone from the faces — the same four-part entry on all six, so
  the top and bottom faces are no longer the odd ones out (they previously
  suppressed their label).
* The cube grew to 212px on desktop (196px under 959px, 178px under 767px) to
  carry the extra line without crowding.
* The "open the full cube" link is removed; the caption is now just
  "The examination cycle, one face per subject." The standalone
  `cube/index.html` still exists and is still in the audit, but nothing on the
  home page points at it any more.
* Cache stamp `?v=20261127l` (home.css changed).

**Checked:** `node scripts/audit.js` 42/42 clean across the seven pages and six
widths; the panel rendered at 1280×900, 390×844 and 360×800 — every face shows
number, name, rule and line, nothing clipped inside a face, no console errors.

---

## 15. Home: the cube panel now holds the whole spin (27 Nov 2026)

Scope: `assets/css/home.css` (the cube panel and the hero column), cache stamp.

The panel was sized to the cube's *resting* box, not to the box the cube sweeps
while it turns. At the resting X tilt a cube of side `s` covers about `1.42s`
across and `1.39s` down at the worst angle, so a 212px cube needed 300px of
width inside a panel that only offered 266px — the corners crossed the card's
padding as it spun.

* `.cube-stage` is now the **sweep envelope**, `1.45 × --cube-size`, with the
  cube centred inside it, so the space the spin needs is reserved in layout
  rather than overflowing it.
* `--cube-size` is `min(240px, 68cqw)` on the panel as a container, so the cube
  is always 1/1.42 of the panel's content width and can never outgrow it — at
  any breakpoint, without a list of magic numbers. Falls back to fixed sizes
  (180/200/190px) where container queries are unsupported.
* The hero's cube column goes 300px → 320px at ≥960px; the cube grows 212px →
  194px and, more to the point, now stays inside: measured 276×270 of swept
  cube inside 286px of panel content, at 1440, 1280, 1100 and 960.
* 320px is deliberate — 340px pushed the h1 into two balanced lines
  (`text-wrap: balance`), so the column stops just short of that.
* The ground shadow follows the envelope instead of the old `margin-bottom`.
* Cache stamp `?v=20261127n`.

**Checked:** `node scripts/audit.js` 42/42 clean; the panel captured at five
rotation angles (−32°, −5°, 25°, 60°, 95°) at 1440×1000 — no cube edge crosses
the card at any of them; h1 still one line at 1440, 1280 and 1100; no
horizontal overflow at 360–1440.
