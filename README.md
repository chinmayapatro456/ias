# Chinmaya Patro — UPSC Civil Services Study Desk

A static, distraction-free personal study workspace for UPSC Civil Services preparation (Geography Optional), built with plain HTML, CSS, and vanilla JavaScript. Hosted free on GitHub Pages with zero backend, zero build step, zero external libraries, and browser-local progress storage.

## Sections

- **Home (`index.html`)** — LBSNAA motto banner (ivory plate in the light theme, ink plate in the dark), live desk inventory counts, three-stage overview, approach notes, and animated SVG outline of India.
- **About the exam (`about/`)** — The whole Civil Services Examination on one page: three-stage pattern and paper-wise marks, the CSE 2025 selection funnel, General-category cut-off trends 2015–2025, category-wise cut-offs, year-wise vacancies 2015–2026 with the service split, eligibility and attempts, optional subjects, my DAF-II post preferences across all twenty-three services, the CSE 2027 calendar and a set of rules every aspirant should know. Charts are hand-built SVG from `data/about-data.js`; every figure is sourced from UPSC notices and press notes.
- **Syllabus (`syllabus/`)** — Collapsible topic checklist for Prelims, Mains (Essay & GS I–IV), and Geography Optional (Paper I & II) with search and per-paper SVG progress rings.
- **Mains (`mains-pyqs/`)** — 2013–2026 Mains questions across 19 subject groups with paper/topic/year/keyword filters, topic or year grouping, local bookmarks, "answer written" ticks, and Ethics case study source links.
- **Geography Optional (`optional-pyqs/`)** — 1986–2026 Paper I, Paper II, and Mapping questions with paper tabs, topic chips, year slider, "unattempted only" filter, and an animated SVG topic-frequency chart, plus a Solutions button that hands the reader over to the model answers for those papers — the Geography Optional 300+ Score Pack on <https://lotusarise.com/optional/geography-optional-300-score-pack/>, and beside it a Notes button to the geography optional notes themselves at <https://lotusarise.com/optional/geography-optional-upsc/> — physical, human, Indian and environmental geography, section by section, opened in the same tab.
- **Prelims (`prelims-practice/`)** — 1995–2026 Prelims bank (3,976 questions) with topic quizzes, year-wise full-paper timed simulations (2-hour countdown, 100 or 150 questions), custom drills, wrong/bookmarked revision, toggleable `+2 / −0.66` UPSC scoring, keyboard shortcuts (`A`–`D`, `N`, `P`), subject-wise breakdown, and JSON export/import backup.
- **CSAT (`csat-practice/`)** — Paper II bank (1,270 questions, 2011–2026, the 2026 paper complete, charts included) as full-length year-wise papers on a two-hour countdown or topic-wise sectional tests, with the paper's own marking (`+2.5` correct, `−0.83` wrong, 33% to qualify), instant-feedback mode, a question palette, wrong/bookmarked revision, and explanations from the source. The page header carries the one door to the maths site at <https://chinmayapatro456.github.io/math/> — the 91-formula CSAT sheet, the 27,640-question SSC and RRB bank, and the 51,018-question practice app with chapter drills, mixed sets and a timed 80-question mock — opened in the same tab, so Maths needs no page of its own on the desk.
- **CA (`ca-quiz/`)** — Four current-affairs banks in one page: Drishti IAS's six Monthly Editorial Quiz papers and eleven Current Affairs MCQ part-papers, NextIAS's five Daily MCQs compilations, and six INSIGHTS IAS quizzes, May–October 2026 — 4,720 questions across 28 papers, tagged by subject. Sit a paper in its printed order, drill one subject, or draw at random, with `+2 / −0.66` marking on a switch, instant-feedback mode, a question palette, wrong/bookmarked revision and month- and subject-wise accuracy. Each question carries the answer key its source prints; the explanations are not reproduced. Under the marking note the page also carries an outbound link, "Open the compilations →", to the monthly current-affairs compilations at <https://chinmayapatro456.github.io/current-affairs/> — the reading behind the banks, month by month.

- **Policy (`policy-blog/`)** — The study desk’s first outbound section. Tapping it in the nav, the mobile drawer or the footer opens a small hand-off page that redirects to my separate policy writing site at <https://chinmayapatro456.github.io/policy/>. The page carries a manual button and a way back, so it still works when a browser blocks the automatic redirect.
- **Map (`map/`)** — The study desk's second outbound section. Tapping it in the nav, the mobile drawer or the footer opens a hand-off page that redirects to my separate interactive atlas of India at <https://bharatmap.ai.studio/explore> — 36 states and union territories, district drill-down, rivers, capitals and revision notes. The page carries a manual button and a way back, so it still works when a browser blocks the automatic redirect.

## Smoothness

The desk is a set of separate HTML files, but it moves like one app:

- **Cross-document View Transitions** (`assets/css/smooth.css`) — the page body
  cross-fades and rises while the header is snapshotted on its own and holds
  still, so a section change reads as new content in the same shell rather than
  as a white flash and a fresh page.
- **Prefetch** — every content page carries a `<script type="speculationrules">`
  block, so the page under the pointer or finger is fetched at `moderate`
  eagerness before the tap lands. Browsers without the Speculation Rules API
  fall back to `<link rel="prefetch">` on `pointerover` / `touchstart` /
  `focusin` (capped at 16 per page, skipped under Save-Data). External links,
  `target="_blank"` and anything marked `data-no-prefetch` are never prefetched;
  the two redirect stubs and `404.html` carry no rules at all.
- **Navigation progress bar** (`assets/js/smooth.js`) — a 2 px line at the top
  edge on the same tick as the tap, finishing on the next page's `pageshow`.
- **Mobile drawer** — drag to close, with the panel following the finger, and a
  24 ms cascade as the rows arrive.
- **Stability** — `scrollbar-gutter: stable`, `scroll-margin-top` on `:target`,
  and one IntersectionObserver on a sentinel for the header shadow (never a
  scroll listener). Every animation is off under `prefers-reduced-motion`.

Home reads its four desk totals from `data/desk-counts.js` (about 1 KB) instead
of loading the question banks; see the table below.

## Updating Data Later

All content lives in `/data/` as plain browser globals—you never need to edit HTML, CSS, or page JS to add new questions or years:

| File | Window Global(s) | Purpose |
| --- | --- | --- |
| `data/syllabus-data.js` | `window.SYLLABUS_DATA` | Prelims, Mains & Geography Optional syllabus tree |
| `data/mains-data.js` | `window.PYQ_METADATA`, `window.UPSC_MAINS_PYQS` | Mains (2013–2026) |
| `data/optional-data.js` | `window.PYQ_DATA` | Geography Optional (1986–2026) & topic order |
| `data/prelims-data.js` | `window.PRELIMS_DATA` | Prelims MCQ bank, 1995–2026 (3,976 questions; `incomplete` hidden; `no_key` & `source_marks_cancelled` unscored) |
| `data/desk-counts.js` | `window.DESK_COUNTS` | Precomputed Home totals — regenerate with `node scripts/build-desk-counts.js` after any data change |
| `data/about-data.js` | `window.ABOUT_DATA` | Cut-off series (2015–2025), category cut-offs, year-wise vacancies and the CSE 2025 service split for the About page |
| `data/csat-data.js` | `window.CSAT_DATA` | CSAT Paper II bank, 2011–2026 (1,270 questions, figures in `assets/img/csat/`; no-key items unscored) |
| `data/ca-quiz-data.js` | `window.CA_QUIZ_DATA` | Current-affairs banks — Monthly Editorial Quiz, Current Affairs MCQ, Daily MCQs and INSIGHTS quiz, May–October 2026 (28 papers, 4,720 questions, answer keys only, no explanations) |

## Local Preview

Run a simple local server from the repository root (so all relative paths behave identically to GitHub Pages):

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000/>. Opening the HTML files straight from the filesystem mostly works, but the local server matches GitHub Pages exactly (relative paths, the `404.html` fallback, and `localStorage` per origin).

## Deployment

- Hosted on **GitHub Pages** from the `main` branch, repository root, no build step. Pushing to `main` redeploys within a minute or two.
- `404.html` is served automatically for any missing path (`custom_404` is enabled on the Pages site). Its links are rewritten at runtime so they keep working from deep URLs.
- Cache-busting: every stylesheet and script is loaded with `?v=<stamp>` (`20261218d` on the smoothness layer; older assets keep their own stamp). Bump that stamp in the HTML files whenever you change a CSS or JS file so returning visitors do not get a stale copy.
- `manifest.webmanifest` plus `assets/img/icon-192.png` / `icon-512.png` let Android Chrome (and desktop Chrome/Edge) install the desk as a standalone app from the browser menu. The icons are rasterised from `assets/img/favicon.svg`.
- Fonts are self-hosted in `assets/fonts/` (Inter and Newsreader, SIL Open Font License 1.1) and are declared in `assets/css/fonts.css`; there are no third-party requests anywhere on the site.

## Notes on the data

- Prelims answer keys come from a third-party compilation and are shown with a warning banner on the practice page. Verify against UPSC's official keys before trusting a score.
- Mains entries carry `marks` only where the source page listed them; older entries show just the question and a source link.
- All progress (syllabus ticks, written answers, bookmarks, attempts, streak) is stored in `localStorage` under the `cp_*` keys. Nothing leaves the browser; use **Export Progress JSON** on the Prelims page to keep a backup.

## Design changelog

See [CHANGELOG.md](CHANGELOG.md) for the latest visual, responsive and
accessibility pass: palette, typography, 3D cube, India maps, verification
results and known limitations.
