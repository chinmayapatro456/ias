#!/usr/bin/env node
/* ==========================================================================
   Build data/desk-counts.js — the precomputed totals the Home page prints.

   Usage (from the repository root):

       node scripts/build-desk-counts.js

   Why this exists: Home used to load every question bank (about 3.5 MB of JS)
   to count four things. The counts are now baked into a ~1 KB file, so the
   landing page paints immediately. This script keeps that file honest — the
   numbers always come from the real /data/*.js rows, never from a
   hand-maintained total.

   The counting rules match assets/js/data-counts.js exactly:
     - syllabus topics: a unit with no topic rows counts as one topic
     - prelims: rows flagged "incomplete" are not counted (they are hidden)
     - mains / optional: the length of the question rows
   ========================================================================== */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const dataDir = path.join(root, 'data');

const sandboxWindow = {};
const context = vm.createContext({
  window: sandboxWindow,
  console,
  Date,
  Math,
  JSON,
  Number,
  Array,
  Object,
  String
});

for (const file of ['syllabus-data.js', 'mains-data.js', 'optional-data.js', 'prelims-data.js']) {
  const full = path.join(dataDir, file);
  vm.runInContext(fs.readFileSync(full, 'utf8'), context, { filename: file });
}

const w = sandboxWindow;

function rowsOf(data) {
  if (!data) return null;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.questions)) return data.questions;
  return null;
}

function syllabusTopics() {
  const data = w.SYLLABUS_DATA;
  if (!data || !Array.isArray(data.stages)) return null;
  let total = 0;
  data.stages.forEach((stage) => {
    (stage.papers || []).forEach((paper) => {
      (paper.units || []).forEach((unit) => {
        total += Array.isArray(unit.topics) && unit.topics.length ? unit.topics.length : 1;
      });
    });
  });
  return total;
}

function mainsQuestions() {
  if (Array.isArray(w.UPSC_MAINS_PYQS)) return w.UPSC_MAINS_PYQS.length;
  const meta = w.PYQ_METADATA;
  return meta && Number.isFinite(Number(meta.totalQuestions)) ? Number(meta.totalQuestions) : null;
}

function mainsGroups() {
  if (w.PYQ_BY_TOPIC && typeof w.PYQ_BY_TOPIC === 'object') {
    const keys = Object.keys(w.PYQ_BY_TOPIC);
    if (keys.length) return keys.length;
  }
  const meta = w.PYQ_METADATA;
  if (meta) {
    if (meta.perTopic && typeof meta.perTopic === 'object') {
      const grouped = Object.keys(meta.perTopic).length;
      if (grouped) return grouped;
    }
    if (Array.isArray(meta.topics) && meta.topics.length) return meta.topics.length;
  }
  return null;
}

function optionalQuestions() {
  const rows = rowsOf(w.PYQ_DATA);
  return rows ? rows.length : null;
}

function prelimsQuestions() {
  const rows = rowsOf(w.PRELIMS_DATA);
  if (!rows) return null;
  return rows.filter((q) => {
    const flags = Array.isArray(q.flags) ? q.flags : [];
    return flags.indexOf('incomplete') === -1;
  }).length;
}

const counts = {
  syllabusTopics: syllabusTopics(),
  mainsQuestions: mainsQuestions(),
  mainsGroups: mainsGroups(),
  optionalQuestions: optionalQuestions(),
  prelimsQuestions: prelimsQuestions()
};

for (const [key, value] of Object.entries(counts)) {
  if (value === null || !Number.isFinite(Number(value))) {
    console.error('Could not derive "' + key + '" from /data — nothing written.');
    process.exit(1);
  }
}

const today = new Date().toISOString().slice(0, 10);

const body = `/* ==========================================================================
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
  syllabusTopics: ${counts.syllabusTopics},
  /* Mains GS + Essay questions, 2013-2026 */
  mainsQuestions: ${counts.mainsQuestions},
  /* Distinct Mains subject groups */
  mainsGroups: ${counts.mainsGroups},
  /* Geography Optional questions, 1986-2026 */
  optionalQuestions: ${counts.optionalQuestions},
  /* Prelims questions that are scorable (rows flagged "incomplete" excluded) */
  prelimsQuestions: ${counts.prelimsQuestions},
  /* Bumped by scripts/build-desk-counts.js so a stale file is easy to spot */
  generated: '${today}'
};
`;

fs.writeFileSync(path.join(dataDir, 'desk-counts.js'), body, 'utf8');
console.log('data/desk-counts.js written');
console.log(JSON.stringify(counts, null, 2));
