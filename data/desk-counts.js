/* ==========================================================================
   Desk Counts — precomputed totals for the Home page
   The Home "Desk Inventory" used to load prelims-data.js (2.2 MB),
   mains-data.js (670 KB) and optional-data.js (350 KB) just to print four
   numbers, which made the landing page the slowest page on the desk. The
   totals are now baked here (about 1 KB) and Home reads them directly, so the
   first screen paints without touching a question bank.

   These numbers are DERIVED from /data/*.js, never hand-typed. Regenerate them
   after any data change with:

       node scripts/build-desk-counts.js

   Every other page still loads the real data files and keeps using
   assets/js/data-counts.js, which stays the single source of truth there.
   ========================================================================== */

window.DESK_COUNTS = {
  /* Syllabus sub-topics (a unit with no topic rows counts as one) */
  syllabusTopics: 227,
  /* Mains GS + Essay questions, 2013-2026 */
  mainsQuestions: 1170,
  /* Distinct Mains subject groups */
  mainsGroups: 54,
  /* Geography Optional questions, 1986-2026 */
  optionalQuestions: 1510,
  /* Prelims questions that are scorable (rows flagged "incomplete" excluded) */
  prelimsQuestions: 3975,
  /* Bumped by scripts/build-desk-counts.js so a stale file is easy to spot */
  generated: '2026-12-18'
};
