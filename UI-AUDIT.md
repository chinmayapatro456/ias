# UI Audit — Chinmaya Patro · UPSC Study Desk

**Date:** 15 December 2026
**Scope:** every page in the repo plus the shared layer — `tokens.css`, `base.css`, `fonts.css`, `motion.js`, `theme.js`, `nav.js`, and the nine page stylesheets.
**Focus:** colour theme, visuals, animation, font styling, formatting consistency.
**Method:** full source read; programmatic measurement of the CSS (tokens, durations, breakpoints, radii, contrast ratios); headless Chromium renders at 1440×1000 and 390×900 in both themes; payload measured raw and gzipped.
**Status (15 Dec 2026):** implemented, except where noted in §5. This document is
the record of the audit; the code changes are in the same branch, and the
`CHANGELOG.md` entry for this pass lists them file by file.

---

## 0. How to read this

| Tag | Meaning |
| --- | --- |
| **P0** | A visible defect or a measurable cost the visitor pays on every visit. Fix first. |
| **P1** | Craft that shows at normal reading size. Fix in the next pass. |
| **P2** | Polish and system hygiene. Batch these into one sweep. |
| **Advanced** | Not a defect. A move that takes the interface from *tidy* to *distinctive*. |

Each finding carries its evidence as `file:line` or a measured number, so it can be checked without re-reading the whole stylesheet.

---

## 1. Verdict

The design system here is well above what most hand-built static sites reach: one accent with one job each, contrast measured before it was committed, a stage-colour triplet per exam stage, self-hosted fonts, no external requests, one `<h1>` per page, and reduced-motion handling in eighteen places. The bones are good.

What is missing is **consistency at the seams** — the places where a system meets a page and drifts: a second palette on the cube page, twenty ad-hoc animation durations, twenty-seven breakpoints, a tail of type below the scale, and two animations that move layout instead of pixels.

| Area | Grade | One-line reason |
| --- | --- | --- |
| Colour & theming | **B+** | Tokens are excellent; one page runs a parallel palette and two meta values drifted. |
| Typography | **B** | Strong, intentional ramp — undercut by 30 declarations below it and no fallback metrics. |
| Motion | **C+** | Right intent and good coverage, but timings are not actually tokenised and two properties animate layout. |
| Visual craft | **A−** | Shadows, hairlines and imagery are genuinely good. Few real faults. |
| Layout & formatting | **B−** | 27 breakpoints, raw radii and magic numbers against a 5-step token scale. |
| Visual accessibility | **B** | Every measured pair passes AA; micro-type at 10.2px and generic figure alts are the weak spots. |
| Perceived speed | **B−** | Up to 770 KB gzip of data before the first card can paint. |

**The headline:** the next level is not more decoration. It is a written contract (type scale, motion steps, breakpoints) plus *state transitions* — the moments between two states of the same component. Right now those moments are mostly instant; the ones that are animated are animated with properties the compositor cannot help with.

---

## 2. What is already strong — protect this

Worth naming so that nothing below reads as a teardown:

- **One colour, one job.** `tokens.css:1–22` states the rule and the code keeps it. Terracotta never means "success", sage never means "primary". This is the discipline most palettes lose by month three.
- **Contrast was measured, not eyeballed.** Every ink-on-surface pair I recomputed passes WCAG AA in both themes (full table in §6.1). `--ink-on-accent` on `--accent-cta` is 4.74:1 — the deepened `#B8563A` exists precisely for that and the comment says so.
- **Stage triplets.** `body.page-*` swaps `--stage-*` once per page and every component speaks `--stage-*` only. A stage colour cannot drift between pages. This is the single best idea in the codebase.
- **Reveal degrades correctly.** `.js-motion .reveal { opacity: 0 }` — gated on a class the JS adds, so with JS off or reduced motion the page renders complete. Most sites get this wrong.
- **No external requests.** Five self-hosted `woff2` files, Latin-subset, `unicode-range` declared. Nothing to block, nothing to leak a visitor to.
- **The sticky filter bar** (sentinel + `IntersectionObserver` + `transform` only, never layout) is textbook.
- **The sliding tab indicator** (`nav.js:130–161`) follows `ResizeObserver`, `MutationObserver` and font load. That is more care than most component libraries take.

---

## 3. Findings

### A. Colour and theme

---

**A1 · The GS Cube page runs a second design system** — `P0`

**Evidence.** `cube/index.html:10–44` defines its own palette inline and loads neither `tokens.css` nor `base.css`:

```css
:root{
  --bg:#f3ece0;        /* vs --bg-page:#FAF8F5 */
  --ink:#1f1b16;       /* vs --ink-primary:#141413 */
  --c-history:#a8432a; /* six colours that exist nowhere else */
}
@media (prefers-color-scheme: dark){ ... }
```

Three consequences, all visible:

1. **Theme parity is broken.** The page follows the *OS* preference; the rest of the site follows `localStorage.cp_theme`. A visitor who picked dark on a light-OS machine gets a light cube page; a visitor on a dark OS who chose light gets a dark cube page.
2. **The ivory is a different ivory.** `#f3ece0` against `#FAF8F5` is a visible step — the cube page reads as a separate site in a browser tab strip.
3. **The six subject colours** (`#a8432a`, `#5f7a3a`, `#2f5f73`, `#a1762a`, `#7a4a52`, `#3f6b52`) are not in the token system, are not checked for contrast, and have no dark variants beyond the media query.

**Fix.** Delete the local `:root` block and inherit:

```html
<link rel="stylesheet" href="../assets/css/fonts.css?v=20261215i">
<link rel="stylesheet" href="../assets/css/tokens.css?v=20261215i">
<link rel="stylesheet" href="../assets/css/base.css?v=20261215i">
<link rel="stylesheet" href="../assets/css/print.css?v=20261215i" media="print">
<script>/* the same data-theme inline script every other page carries */</script>
<script src="../assets/js/theme.js?v=20261215i" defer></script>
```

Then map the six faces onto the existing semantic triplets rather than inventing a second palette — three stage colours already exist, and the six subjects can share them at two tints each:

```css
.cube { --c-history: var(--st-prelims-solid); --c-geo: var(--st-optional-solid);
        --c-polity: var(--st-mains-solid); --c-econ: var(--accent-cta);
        --c-ethics: var(--st-prelims-ink); --c-env: var(--sage-ink); }
```

**Why it matters most.** This is the page the home hero links to as a signature piece. It is also the only page that will not follow the theme switch. Fixing it converts the largest visual inconsistency in the repo into the strongest demonstration of the system.

---

**A2 · Manifest colours drifted one digit, and the icon cannot mask** — `P1`

**Evidence.** `manifest.json`: `"theme_color": "#FAF9F5"`, `"background_color": "#FAF9F5"`. The page canvas is `--bg-page: #FAF8F5`. The installed-app splash and the Android status bar therefore sit one step off the page they open into. Both icons declare `"purpose": "any"` only.

**Fix.**

```json
"background_color": "#FAF8F5",
"theme_color": "#FAF8F5",
"icons": [
  { "src": "assets/img/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
  { "src": "assets/img/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
  { "src": "assets/img/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
]
```

A `maskable` icon needs its artwork inside the central 80% safe zone, so check the existing 512 raster before declaring it maskable — if the `CP` mark touches the edges, generate a padded copy (`icon-512-maskable.png`) instead.

---

**A3 · Browser chrome can contradict the page** — `P1`

**Evidence.** Every page carries two `theme-color` metas, the second scoped to `prefers-color-scheme: dark` (`index.html:10–11`). The inline script (`index.html:34–48`) rewrites both **only when the stored theme is dark**. So: OS dark + visitor chose light → the browser paints `#16130F` chrome over a `#FAF8F5` page.

**Fix.** Resolve the theme first, then always write both metas:

```js
try {
  var dark = localStorage.getItem('cp_theme') === 'dark';
  var root = document.documentElement;
  if (dark) root.setAttribute('data-theme', 'dark');
  root.style.colorScheme = dark ? 'dark' : 'light';
  var c = dark ? '#16130F' : '#FAF8F5';
  var m = document.querySelectorAll('meta[name="theme-color"]');
  for (var i = 0; i < m.length; i++) m[i].setAttribute('content', c);
} catch (e) {}
```

This also removes the one-frame flash where `color-scheme` is set by CSS but the scrollbar has already painted.

---

**A4 · Two documented contrast ratios are optimistic** — `P2`

**Evidence.** Measured with the WCAG 2.1 relative-luminance formula against the actual token values:

| Pair | Documented | Measured | Still passes? |
| --- | --- | --- | --- |
| `--st-prelims-ink` on `--st-prelims-bg` | 5.9:1 (`tokens.css:99`) | **5.28:1** | Yes |
| `--ink-muted` on `--bg-subtle` | 5.1:1 (`base.css:2113`) | **4.66:1** | Yes, by 0.16 |

Nothing fails. But `4.66` is the margin that matters, because `--ink-muted` is the colour of the *smallest* text on the site (see B1) — 12.5px and below. A 0.16 margin at 10px is not a margin.

**Fix.** Re-measure and correct the comments, and treat 4.75:1 as the house floor for anything under 14px. The cheapest lever is `--ink-muted: #67665F` (light theme), which lifts that pair to ~4.9:1 without changing the page's temperature.

---

**A5 · Fourteen tokens are defined and never used** — `P2`

**Evidence.** Cross-referencing every `var(--…)` use against every definition:

```
--band-zone      --chart-ink        --chart-ink-soft   --dur-hero
--ground-shadow  --hero-grid-line   --hero-tint-cool   --highlight-soft
--section-pad-tight  --shadow-lift  --shadow-photo     --space-16
--space-20       --z-base
```

Two of these are worth keeping and using rather than deleting: `--chart-ink` / `--chart-ink-soft` exist as a "muted slate so charts sit under the terracotta accent", but the Optional topic-frequency chart fills with `--stage-solid` (`optional.css:145`), so the chart palette is declared and then bypassed. Decide which is the chart colour and delete the other.

`--shadow-photo` and `--shadow-lift` are both one-off shadows that page CSS inlines instead. Either promote the inline value to the token or drop the token.

---

### B. Typography

---

**B1 · Thirty-two declarations live below the type scale** — `P0`

**Evidence.** The ramp stops at `--text-xs: 0.78rem` (12.48px). Below it, 32 declarations step outside the system:

| Value | Rendered | Count | Examples |
| --- | --- | --- | --- |
| `0.72rem` | 11.52px | 12 | `about.css:609`, `base.css:1555`, `home.css:197`, `optional.css:264` |
| `0.68rem` | 10.88px | 9 | `about.css:423`, `base.css:840`, `home.css:518`, `mains.css:367` |
| `0.66rem` | 10.56px | 6 | `base.css:237`, `home.css:699`, `home.css:1015`, `mains.css:378` |
| `0.64rem` | **10.24px** | 5 | `base.css:953`, `base.css:1109`, `home.css:356`, `home.css:713` |

At 10.24px, with `--ink-muted` at 4.66:1, on a phone held at arm's length, this is the least legible text on the site — and it is doing real work (tags, badges, meta, chart legends), not decoration.

**Fix.** Two new steps, and a floor:

```css
--text-2xs: 0.7rem;    /* 11.2px — the smallest label the desk allows */
--text-3xs: 0.65rem;   /* 10.4px — numerals inside rings only, never words */
```

Replace the 32 declarations with `var(--text-2xs)`, and raise every `0.64rem` that carries a word to `0.7rem`. If a badge genuinely cannot fit, cut the copy, not the size. Add a lint note to the changelog workflow: *no raw `font-size` in `rem` outside `tokens.css`*.

---

**B2 · `h4` is fixed while `h1`–`h3` are fluid, and can end up smaller than body copy** — `P1`

**Evidence.** `tokens.css:156`: `--text-h4: 1.12rem` (17.9px, no `clamp`). `--text-body` is `clamp(1.0625rem, 0.2vw + 1rem, 1.15rem)` — it reaches **18.4px** at the top of its range. Above ~1600px viewport, an `h4` is smaller than the paragraph under it.

**Fix.**

```css
--text-h4: clamp(1.12rem, 0.35vw + 1.02rem, 1.28rem);
```

---

**B3 · Three legibility-reducing defaults are stacked on body copy** — `P2`

**Evidence.** `base.css:18–32`:

```css
-webkit-font-smoothing: antialiased;
-moz-osx-font-smoothing: grayscale;
text-rendering: optimizeLegibility;
letter-spacing: -0.004em;
```

Individually defensible; together, on Inter at 17px over a warm ivory, they thin the strokes on macOS and Safari and shave the side bearings of every word. `text-rendering: optimizeLegibility` also asks for kerning/ligature work on every text node for a benefit Inter already provides.

**Fix.** Keep tracking tight where it belongs — display sizes — and leave body text alone:

```css
body { letter-spacing: normal; }
h1, h2, h3, .hero-role { letter-spacing: var(--tracking-tight); }
```

Drop `text-rendering: optimizeLegibility`. Keep one `-webkit-font-smoothing` declaration only if you have checked the result on a Mac — it is a one-way change that cannot be un-seen.

---

**B4 · Two of the five faces are not preloaded, and none has fallback metrics** — `P1`

**Evidence.** `index.html:37–39` preloads `newsreader-normal-latin.woff2` and `inter-normal-latin.woff2`. Not preloaded:

- `newsreader-italic-latin.woff2` — used by **every page header's accent word** (`Prelims *PYQs*`, `Optional *PYQs*`, `The exam, *explained*`). That is above the fold on nine pages.
- `jetbrains-mono-*.woff2` — used by every counter, timer and year.

Both load late and swap under the reader's eyes, in the largest text on the page.

There is also no fallback face with metric overrides, so the `swap` reflow is unmitigated when the network is slow.

**Fix.**

```html
<link rel="preload" href="./assets/fonts/newsreader-italic-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="./assets/fonts/jetbrains-mono-normal-latin.woff2" as="font" type="font/woff2" crossorigin>
```

```css
/* fonts.css — a fallback that occupies the same space as Newsreader */
@font-face {
  font-family: 'Newsreader Fallback';
  src: local('Georgia'), local('Times New Roman');
  size-adjust: 96%;
  ascent-override: 92%;
  descent-override: 24%;
  line-gap-override: 0%;
}
--font-serif: "Newsreader", "Newsreader Fallback", Georgia, serif;
```

Tune `size-adjust` once by comparing a heading with the webfont blocked, then leave it.

---

**B5 · `text-wrap: pretty` is used once** — `P2`

**Evidence.** `base.css:222` applies it to `.lead`. Every other paragraph on the site — including 40–80 word question stems, the highest-volume prose in the repo — uses default wrapping, so orphan words and ragged last lines appear throughout.

**Fix.** One rule covers it:

```css
p, li, dd { text-wrap: pretty; }
```

Headings already have `balance` (`base.css:143`) — that pairing is exactly right.

---

### C. Motion

---

**C1 · Two components animate `width`, which relayouts every frame** — `P0`

**Evidence.** Both animate a layout property on each frame of the transition, which forces the browser to re-run layout instead of compositing on the GPU:

```css
/* optional.css:141–149 — the topic-frequency bars */
.freq-bar-fill {
  transform-origin: left center;      /* ← declared, then never used */
  transition: width var(--dur-slow) var(--ease-out), ...;
}

/* base.css:999–1018 — the sliding tab pill */
.tab-indicator {
  transition: transform var(--dur-med) var(--ease-out),
              width var(--dur-med) var(--ease-out), ...;
}
```

The unused `transform-origin: left center` shows the intent was `scaleX` all along. On the Optional page this runs for every row, up to 200ms apart (`optional.js:336–347`) — twenty simultaneous relayouts while the page is still settling.

**Fix.**

```css
.freq-bar-fill {
  width: 100%;
  transform: scaleX(0);
  transform-origin: left center;
  transition: transform var(--dur-slow) var(--ease-out),
              background-color var(--dur-fast) var(--ease-out);
}
```

```js
// optional.js — set the scale, not the width
bar.style.transform = 'scaleX(' + (pct / 100) + ')';
```

For `.tab-indicator`, keep `transform: translate(...)` from `nav.js` and add `scaleX` in a wrapper element, or accept a 1-frame width set with no transition on `width` and let only the `transform` animate:

```css
.tab-indicator { transition: transform var(--dur-med) var(--ease-out), opacity var(--dur-fast) var(--ease-out); }
```

---

**C2 · The About page fades its own `<h1>` in from `opacity: 0`, on every visit** — `P1`

**Evidence.** `about.css:1127–1138`:

```css
@media (prefers-reduced-motion: no-preference) {
  .intro > * { animation: rise-in 620ms var(--ease-out) both; }
}
@keyframes rise-in { from { opacity: 0; transform: translateY(16px); } }
```

`both` means the first frame is `opacity: 0`. The `<h1>` is the Largest Contentful Paint element, so LCP is not recorded until the fade has produced a painted frame — roughly 620ms after first paint on a fast connection, longer on a phone. It is also the **only** page that animates its header this way: Home, Prelims, Optional and Mains all arrive still. The About page therefore feels slower than its neighbours for no editorial reason.

**Fix.** Animate the transform, never the opacity of the LCP element:

```css
@keyframes rise-in { from { transform: translateY(16px); } to { transform: none; } }
```

and run it once per session, so a reader navigating back does not wait for it again:

```js
if (!sessionStorage.getItem('cp_seen_about')) { /* add the class */ }
```

---

**C3 · Motion timings are tokenised in name only** — `P1`

**Evidence.** 91 `transition:` declarations exist. 47 reference a `--dur-*` token; **26 hard-code milliseconds** (several declarations do both). Across the CSS there are **20 distinct non-zero durations**:

```
60  80  90  120  140  180  200  240  260  380
400 420 620 700 820 900 1200 2000 4000
```

against five tokens (`150 / 260 / 420 / 380 / 280`, and `--dur-hero` is unused). `60ms` and `90ms` are below the threshold where a human perceives a duration at all; `240` and `260` are indistinguishable; `380` and `420` are indistinguishable.

**Fix.** Four steps, then snap everything to them:

```css
--dur-1: 120ms;   /* hover, colour, focus */
--dur-2: 200ms;   /* small state change: chip, tab, checkbox */
--dur-3: 320ms;   /* panel, drawer, reveal */
--dur-4: 560ms;   /* hero entrance, one per page at most */
```

A 60ms and a 120ms transition look identical to a reader but a 20-value spread looks like drift in the code. Snapping is a find-and-replace, not a redesign.

---

**C4 · 53 `:hover` rules, one hover guard** — `P1`

**Evidence.** `grep ':hover'` across the stylesheets returns 53 rules. `@media (hover: hover)` appears once (`home.css:900`). On a phone, the first tap applies the hover style and it *stays* until the next tap elsewhere — cards keep their lifted shadow, links keep their hover colour, and the tap feels unregistered because the state did not change.

**Fix.** Wrap the hover block once, at the end of each stylesheet:

```css
@media (hover: hover) and (pointer: fine) {
  .card:hover { ... }
  .btn:hover { ... }
}
```

Everything that matters on touch should also have an `:active` state, which is the feedback a finger actually needs.

---

**C5 · Reveals fire simultaneously; only the About page staggers** — `P2`

**Evidence.** `about.css:1108–1124` builds a proper stagger with a `--rd` delay custom property on grid children. No other page uses it, so on Home, Prelims and Optional a whole grid of cards arrives in one frame — which reads as a *flash* rather than a reveal.

**Fix.** Promote the About pattern into `base.css` so it applies everywhere:

```css
.js-motion .reveal { transition-delay: var(--rd, 0ms); }
.stagger > *:nth-child(2) { --rd: 70ms; }
.stagger > *:nth-child(3) { --rd: 140ms; }
.stagger > *:nth-child(4) { --rd: 210ms; }
```

Cap the stagger at four children (about 210ms) — beyond that the last card feels late, not choreographed.

---

**C6 · The reduced-motion preference is read once and never again** — `P2`

**Evidence.** `motion.js:13–19` captures `matchMedia('(prefers-reduced-motion: reduce)')` at load. `animateCounter` and `initTiltCards` query it live, so those two are fine; the reveal and draw-in observers are already attached and will keep animating if the setting is switched on mid-session.

**Fix.** Listen for the change and short-circuit:

```js
reducedMotionQuery.addEventListener('change', function (e) {
  if (e.matches) {
    document.documentElement.classList.remove('js-motion');
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('is-visible'); });
  }
});
```

Removing `js-motion` is the important half: it is the switch that makes every before-state in the CSS collapse to the finished state.

---

### D. Visual craft

---

**D1 · The hero image is downloaded twice on every modern browser** — `P0`

**Evidence.** `index.html:31`:

```html
<link rel="preload" href="./assets/img/banner-967.webp" as="image" fetchpriority="high">
```

but the markup offers AVIF first (`index.html:156–160`), so Chrome, Edge, Firefox and Safari 16+ all pick `banner-967.avif`. The preload has no `type`, so the browser cannot know it is preloading a format it will not use. Result: **201 KB (WebP, from the preload) + 106 KB (AVIF, from the picture) = 307 KB for one image**, and the preload delays the CSS it competes with.

**Fix.** Preload the format that will actually be used, and describe the srcset so the choice is made once:

```html
<link rel="preload" as="image" type="image/avif"
      imagesrcset="./assets/img/banner-480.avif 480w,
                   ./assets/img/banner-720.avif 720w,
                   ./assets/img/banner-967.avif 967w"
      imagesizes="100vw" fetchpriority="high">
```

Also consider `sizes` on the `<source>` elements: the hero band is capped by the container, so `100vw` over-requests on a 1920px screen. `sizes="(min-width: 1200px) 1180px, 100vw"` is closer to the truth.

---

**D2 · 233 CSAT figures share one generic alt text** — `P1`

**Evidence.** `csat.js:430–431` and `csat.js:828`:

```js
'<img src="../assets/img/csat/' + name + '" alt="Chart or figure for this question" loading="lazy" decoding="async">'
```

The lazy loading and async decoding are right. The alt is not: for a paper whose figure questions are puzzles (arrangement, series, seating), "Chart or figure for this question" tells a screen-reader user nothing and tells a sighted user nothing if the image fails.

**Fix.** Add a `figure_alt` field to the CSAT data for the questions that need it, and fall back to the stem:

```js
alt="' + (q.figure_alt || 'Figure for the question above: ' + stripTags(q.stem).slice(0, 90)) + '"
```

For a puzzle figure the honest alt is often the rule itself — "Five boxes in a row, two shaded" — which is a data-authoring job, not a code one. Start with the 20 most-attempted figures.

---

**D3 · The hero `<h1>` ends in a lone em dash** — `P2`

**Evidence.** `index.html:196`: `Chinmaya Patro <span class="hero-h1-dash" aria-hidden="true">—</span>`, with the role on the next line as `.hero-role`. At 1440px the dash hangs at the end of a 660px display line with nothing after it, and reads as a truncation or a typo rather than a colon.

**Fix.** Two options, both one line:

- Move the dash to the role line: `— A Civil Services *Aspirant*`, where it does the joining work.
- Or set the name and the role on one optical line at desktop widths, with the role in italic serif at 0.5em of the display size.

The `aria-hidden` is correct in both cases and should stay.

---

**D4 · No `prefers-reduced-transparency`, `prefers-contrast` or `forced-colors` handling** — `P2`

**Evidence.** Zero occurrences of any of the three across all stylesheets. The nav (`--nav-bg: rgba(250,248,245,0.92)`) and the sticky filter bar (`backdrop-filter: blur(10px)`, `base.css:1636`) are the two surfaces that depend on translucency; a reader who has asked the OS to reduce transparency gets neither the request honoured nor a readable fallback.

**Fix.**

```css
@media (prefers-reduced-transparency: reduce) {
  .site-nav { background: var(--bg-page); backdrop-filter: none; }
  .filterbar { background: var(--bg-card); backdrop-filter: none; }
}

@media (forced-colors: active) {
  .tab-indicator, .cube-face { border: 1px solid CanvasText; }
  .freq-bar-fill { background: Highlight; }
}
```

---

### E. Layout and formatting

---

**E1 · Twenty-seven breakpoints, sixteen of them used once** — `P1`

**Evidence.** Every distinct `min-width` / `max-width` value in the CSS:

```
400 440 460 520 560 599 600 640 680 700 720 760 767 768
780 820 860 900 919 920 959 960 980 1000 1239 1240 1500
```

`767`/`768`, `900`/`920`, `959`/`960`, `1239`/`1240`, `599`/`600`, `760`/`767` — near-duplicates that exist because each was added for one component at one moment. The cost is real: between 921px and 959px, and between 1001px and 1239px, some components have switched and others have not, and nobody can predict which without reading every file.

**Fix.** Declare five, write them down in `tokens.css` as a comment block, and migrate one file per pass:

| Name | Width | Job |
| --- | --- | --- |
| `sm` | 560px | phone landscape, two-up chips |
| `md` | 768px | tablet, two-column grids |
| `lg` | 1024px | small laptop, three-column grids |
| `xl` | 1240px | desktop nav (the drawer breakpoint — keep exactly as is) |
| `2xl` | 1500px | wide display, wider gutters |

Every odd value then becomes a named step, and the exceptions (`599`, `919`) get fixed rather than inherited.

---

**E2 · Radii, font sizes and magic numbers drift from the tokens** — `P2`

**Evidence.**

- Raw radii: `3px` ×6, `6px` ×2, `7px`, `8px` ×3, `9px` ×5, `10px` ×3, `11px` ×3, `999px` ×2 — alongside five radius tokens.
- `base.css:1947`: `scroll-margin-top: calc(var(--nav-height) + 104px)` — the only unexplained `104` in the codebase.
- `base.css:22`: `transition: background-color 200ms` on `body`, while the components inside it transition at `150ms` (`--dur-fast`) — the theme switch is half-coordinated.

**Fix.** Round the radii to the scale (`6px → 8px`, `9/10/11 → 12px` or `8px`), name the scroll offset (`--anchor-offset: 104px` with a comment explaining it is the hero eyebrow's height), and give the body's theme transition `var(--dur-2)` from C3 so the whole swap lands together.

---

**E3 · Withdrawn — `404.html` requests `base.css` once** — *correction*

**What I reported.** That the 404 page linked `base.css` twice.

**What was actually true.** The second match was the path inside a CSS comment
on the same page (`base.css:33`), not a second `<link>`. A `grep -o` count
cannot tell a comment from a tag, and I did not check the context before
writing it up. There is nothing to fix.

**Why it stays in the document.** An audit that silently deletes its own
mistakes is not worth reading. Every other finding in this file was checked
against the line it cites; this is the one that was not.

---

**E4 · Print is the only place with `!important`, and it is fine** — *note, no action*

29 of the 38 `!important` declarations live in `print.css` (the other 9 are deliberate: `[hidden]`, and four cascade overrides documented in place). This is correct use — print is a different medium with different priorities. Worth saying out loud so a future sweep does not "clean it up".

---

### F. Perceived speed (which is part of how a UI feels)

---

**F1 · Up to 770 KB gzip of data is parsed before the first card can paint** — `P1`

**Evidence.** Measured, raw and gzipped:

| File | Raw | gzip | Loaded by |
| --- | --- | --- | --- |
| `data/ca-quiz-data.js` | 3,206 KB | **770 KB** | CA page |
| `data/prelims-data.js` | 2,265 KB | **497 KB** | Prelims page |
| `data/csat-data.js` | 1,334 KB | **285 KB** | CSAT page |
| `data/mains-data.js` | 686 KB | 129 KB | Mains page |
| `data/optional-data.js` | 352 KB | 57 KB | Optional page |

All five are plain `<script defer>` globals, so each must be downloaded *and parsed* before the list can render. On a mid-range Android over 4G that is roughly 1.2–1.8s of dead time on the CA page before the first pixel of content, on top of ~26 KB of gzip CSS.

**Fix.** Two moves, in order:

1. **Split by paper.** The CA bank is 28 papers; ship an index (`id, title, subject, count` — a few KB) and `fetch()` one paper's questions on selection. Same for Prelims' 3,976 questions by year. This turns a 770 KB wall into a 30 KB first paint plus a 25 KB fetch the reader never notices because it happens while they read the paper's title.
2. **Ship JSON, not JS.** `fetch('./data/ca/2026-10.json')` parses faster than a script the engine must compile, and it lets the browser cache each paper separately.

The data files stay the source of truth and the build script stays optional — this is a `scripts/` split, not a rewrite.

---

## 4. The advanced-UI roadmap

The findings above are repairs. This section is the part that answers "I want advanced level user interface" — and the answer is not more effects. It is three moves, in this order.

### Phase 1 — Write the contract down (1–2 days)

Right now the system is excellent but implicit: 170 tokens, 27 breakpoints, 20 durations, a sub-xs tail. An advanced system is one you can hold in your head.

- **One page in the repo — `DESIGN.md`** — carrying four tables: the type ramp (with the sub-xs steps from B1), the four motion steps (C3), the five breakpoints (E1), the radius and space scales. Everything else in the codebase cites it.
- **A `--rd`-style stagger and a `--i` index** so any list can be choreographed without new CSS.
- **Delete the 14 dead tokens** and the second palette (A5, A1). A system that cannot drift is worth more than one that can.

This is the least glamorous phase and the one that makes the next two possible.

### Phase 2 — Animate the seams, not the page (3–4 days)

The interface currently animates *arrival*. The moments that feel unfinished are *transitions between states*:

- **Filtering and sorting the question lists** — right now the list is replaced wholesale. This is the single highest-value upgrade available: wrap the re-render in `document.startViewTransition()`, and give each card a stable `view-transition-name`. Cards that survive the filter slide; cards that leave fade; the count in the sticky bar morphs. Six lines of JS, one CSS block, and the practice pages stop feeling like they reload.
- **The theme switch** — the same API turns a half-coordinated colour fade (E2) into a cross-fade of the whole surface, or a circular reveal from the toggle using `clip-path`. Register `--bg-page`, `--ink-primary` and the stage colours with `@property` and they interpolate smoothly instead of snapping.
- **The mobile drawer and the filter panel** — a spring instead of an ease. CSS now has real springs:
  ```css
  --ease-spring: linear(0, 0.35 12%, 0.78 25%, 1.02 38%, 1.03 45%, 0.99 62%, 1);
  ```
- **Scroll-driven reveals** — replace the `IntersectionObserver` with `animation-timeline: view()` and keep the observer as the fallback. Same visual result, no JS on the main thread while scrolling, and it cannot desynchronise on a fast flick.

### Phase 3 — Two signature moves (1 week)

Advanced UI is remembered for one or two things it does that nothing else does. This site has one already — the GS Cube. Two more fit the material:

- **A command palette (`/` or ⌘K).** A study desk has twelve sections and four thousand questions. One input that searches section names, syllabus topics and question stems, with keyboard-first navigation, turns the twelve-link nav into a fallback and makes the desk feel like an instrument. It also finally gives the site's excellent keyboard handling (A–D, N, P) a front door.
- **A real progress surface on Home.** `localStorage` already holds streaks, attempts, wrong answers and bookmarks across five banks. Right now they surface as separate chips on separate pages. One sparkline strip on the hero — seven days of attempts, per stage, in the stage colours — would be the only thing on the page that could not exist on any other site. Hand-built SVG, in the existing `--chart-ink`, no library.

Both reuse what is there. Neither adds a dependency, an external request, or a framework.

### What not to do

- Do not add a second accent, a glass card, or a gradient border. The restraint in A1's original palette comment is the reason the site reads as considered.
- Do not animate anything above the fold on arrival (C2) — that is the one motion pattern that makes a fast site feel slow.
- Do not move to a framework to get View Transitions. `document.startViewTransition()` is a browser API, not a library.

---

## 5. Priority order

| # | Finding | Tag | Effort | Impact |
| --- | --- | --- | --- | --- |
| 1 | A1 cube page onto the token system | P0 | 2–3 h | Largest visible inconsistency |
| 2 | C1 `width` → `scaleX` (2 places) | P0 | 45 min | Removes per-frame relayout |
| 3 | D1 preload the AVIF, not the WebP | P0 | 15 min | −200 KB and a freed connection |
| 4 | B1 kill the sub-12px tail | P0 | 2 h | Legibility on every page |
| 5 | C2 About hero: no opacity on the `h1` | P1 | 20 min | ~0.6s off LCP on About |
| 6 | C3 four motion steps | P1 | 3 h | Removes 20 durations of drift |
| 7 | E1 five breakpoints | P1 | 1 day | Predictable layout between widths — deferred |
| 8 | B4 preload italic + mono, fallback metrics | P1 | 1 h | No swap in the largest text |
| 9 | C4 hover guards + `:active` | P1 | 2 h | Fixes sticky hover on phones — deferred |
| 10 | A2/A3 manifest + theme-color parity | P1 | 30 min | Installed app matches the page |
| 11 | F1 split the data by paper | P1 | 1–2 days | 770 KB → ~30 KB first paint — deferred |
| 12 | D2 figure alt text | P1 | data work | The only inaccessible content — deferred |
| 13 | A4/A5, B2, B3, B5, C5, C6, D3, D4 | P2 | 1 day total | System hygiene — done |
| 14 | Phase 2 — View Transitions | Advanced | 3–4 days | The biggest perceived jump |
| 15 | Phase 3 — palette, progress surface | Advanced | 1 week | What the desk is remembered for |

---

## 6. Appendix — measurements

### 6.1 Contrast, recomputed from the token values (WCAG 2.1)

| Pair | Light | Dark |
| --- | --- | --- |
| `--ink-primary` on `--bg-page` | 17.39 | 16.47 |
| `--ink-secondary` on `--bg-page` | 10.42 | 12.11 |
| `--ink-muted` on `--bg-page` | 5.12 | 6.86 |
| `--ink-muted` on `--bg-subtle` | **4.66** | 6.41 |
| `--ink-muted` on `--bg-sand` | **4.66** | 6.41 |
| `--accent-ink` on `--bg-page` | 5.58 | 9.77 |
| `--st-prelims-ink` on `--st-prelims-bg` | 5.28 | 8.19 |
| `--st-mains-ink` on `--st-mains-bg` | 10.05 | 9.88 |
| `--st-optional-ink` on `--st-optional-bg` | 7.23 | 9.82 |
| `--ink-on-accent` on `--accent-cta` | 4.74 | 4.74 |
| `--st-prelims-on-solid` on `--st-prelims-solid` | 4.74 | 4.55 |
| `--sage-ink` on `--sage-bg` | 7.51 | 9.33 |
| `--danger-ink` on `--danger-bg` | 6.44 | 8.52 |
| `--warning-ink` on `--warning-bg` | 6.43 | 10.49 |
| `--band-ink` on `--band-bg` | 16.55 | 15.85 |
| `--band-accent` on `--band-bg` | 9.37 | 9.48 |

Every pair clears AA (4.5:1). Two clear it by less than 0.3 in light theme, and both are used at or below 12.5px.

### 6.2 CSS inventory

| Measure | Value |
| --- | --- |
| Custom properties defined | 170 (14 unused) |
| Stylesheet total | 9,119 lines, 208 KB raw, 44 KB gzip |
| `transition:` declarations | 91 (47 tokenised, 26 raw ms) |
| Distinct non-zero durations | 20 |
| `@keyframes` | 6 (`skeleton-sweep`, `ring-pulse`, `timer-pulse`, `rise-in`, `live-pulse`, `india-pulse`) |
| `:hover` rules / hover guards | 53 / 1 |
| `prefers-reduced-motion` blocks | 19 (18 `reduce`, 1 `no-preference`) |
| Distinct breakpoints | 27 (16 used once) |
| `!important` | 38 (29 in `print.css`) |
| Raw radii outside tokens | 8 distinct values |
| Hardcoded hex outside tokens | 72, of which 63 are the deliberate grayscale print palette |
| `<h1>` per page | exactly 1 on all 13 pages |

### 6.3 Method notes

- Contrast: WCAG 2.1 relative luminance, computed from the token values in `tokens.css`, aliases resolved through `var()` chains. RGBA values composited over their declared surface.
- Renders: headless Chromium, `--virtual-time-budget` up to 9000ms, 1440×1000 and 390×900, light and dark. Note that headless virtual time does not always complete rAF-driven counters and staggered entrances, so a screenshot can catch the About hero mid-animation — the finding in C2 is based on the CSS (`animation-fill-mode: both` from `opacity: 0`), not on the screenshot.
- Payload: `gzip -9` on each file, which is the conservative case; GitHub Pages serves Brotli where the client offers it.
- Not covered: Lighthouse/Core Web Vitals on a live origin, real Safari and Firefox rendering, and screen-reader output. Those need a deployed URL and a device.
