#!/usr/bin/env node
/* ==========================================================================
   lint-questions.mjs — read-only checks on a question bank
   Chinmaya Patro · UPSC Study Desk

   Usage
     node tools/lint-questions.mjs <file> [--json <out.json>] [--all] [--max <n>]

   <file>   a data file in either shape the site uses:
              data/prelims-data.js   window.PRELIMS_DATA = { questions: [...] }
              data/csat-data.js      window.CSAT_DATA    = { questions: [...] }
              data/ca-quiz-data.js   window.CA_QUIZ_DATA = { questions: [...] }
            a plain JSON array, or a JSON object with a "questions" array.

   What it reports, per question id
     error  missing / empty stem, option, answer or explanation
            duplicate options (option D identical to option A)
            an answer key that matches no option label
            a placeholder explanation ("nan", ",", ".")
            a double space, a stray "nan", "1and 2" / "3only" / "Z iyarat"
            answer text leaking into an option ("Answer:" inside one)
     warn   a statement list stored flat on one line (the renderer rebuilds it,
            but the data is not what the paper printed)
            a straight apostrophe or quote where a typographic one belongs
     note   anything else worth a look, such as a missing explanation

   Exit code
     0  no errors (warnings and notes do not fail the run)
     1  at least one error
     2  the file could not be read or understood

   It never writes to the data file. The only file it writes is the JSON
   report, and only when --json asks for one.

   A third-party dataset kept OUTSIDE the repository (see tools/README.md):
     node tools/lint-questions.mjs ~/datasets/hf-prelims/questions.json --json ~/datasets/hf-prelims/report.json
   ========================================================================== */

import { readFileSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import vm from 'node:vm';

/* ── argument parsing ──────────────────────────────────────────────────── */

const argv = process.argv.slice(2);
const opts = { file: null, json: null, all: false, max: 40 };

for (let i = 0; i < argv.length; i += 1) {
  const a = argv[i];
  if (a === '--json') {
    opts.json = argv[i + 1] || null;
    i += 1;
  } else if (a === '--all') {
    opts.all = true;
  } else if (a === '--max') {
    opts.max = Number(argv[i + 1]) || 40;
    i += 1;
  } else if (a === '--help' || a === '-h') {
    printUsage();
    process.exit(0);
  } else if (!a.startsWith('--')) {
    opts.file = a;
  }
}

function printUsage() {
  console.log(
    [
      'lint-questions — read-only checks on a question bank',
      '',
      '  node tools/lint-questions.mjs <file> [--json <out.json>] [--all] [--max <n>]',
      '',
      '  <file>   data/prelims-data.js | data/csat-data.js | data/ca-quiz-data.js',
      '           | a JSON array | a JSON object with a "questions" array',
      '  --json   also write the full report as JSON to this path',
      '  --all    print every issue (default: the first 40)',
      '  --max n  change that limit',
      '',
      '  Exit code 1 when at least one error is found.'
    ].join('\n')
  );
}

if (!opts.file) {
  printUsage();
  process.exit(2);
}

/* ── loading ───────────────────────────────────────────────────────────── */

const SEVERITY_ORDER = { error: 0, warn: 1, note: 2 };

function looksLikeJson(text) {
  const first = text.trimStart().charAt(0);
  return first === '[' || first === '{';
}

function extractRecords(value) {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== 'object') return null;
  if (Array.isArray(value.questions)) return value.questions;
  for (const key of Object.keys(value)) {
    if (Array.isArray(value[key])) return value[key];
  }
  return null;
}

function loadDataset(path) {
  const text = readFileSync(path, 'utf8');

  if (looksLikeJson(text)) {
    return extractRecords(JSON.parse(text)) || [];
  }

  /* A site data file assigns window.SOMETHING = { questions: [...] }.
     It is evaluated in an empty sandbox so nothing else runs. */
  const sandbox = { window: {}, self: {}, console: { log() {}, warn() {}, error() {} } };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(text, sandbox, { filename: path, timeout: 10000 });

  const candidates = [];
  for (const key of Object.keys(sandbox.window)) {
    const value = sandbox.window[key];
    const records = extractRecords(value);
    if (records && records.length) candidates.push({ key, records });
  }
  if (!candidates.length) return null;

  candidates.sort((a, b) => b.records.length - a.records.length);
  return candidates[0].records;
}

/* ── normalising a record ──────────────────────────────────────────────── */

function asText(value) {
  return typeof value === 'string' ? value : '';
}

function normalise(raw, index) {
  const stem = asText(raw.stem) || asText(raw.question) || asText(raw.text);
  const optionsRaw = Array.isArray(raw.options) ? raw.options : [];
  const options = optionsRaw.map((o) =>
    typeof o === 'string' ? o : asText(o && o.text)
  );
  const labels = optionsRaw.map((o, k) =>
    o && typeof o === 'object' && o.key ? String(o.key) : String.fromCharCode(65 + k)
  );
  const answer =
    raw.answer != null ? String(raw.answer) : raw.key != null ? String(raw.key) : null;

  return {
    id: raw.id != null ? String(raw.id) : `#${index + 1}`,
    index,
    stem,
    options,
    labels,
    answer,
    explanation: asText(raw.explanation) || asText(raw.why),
    hasExplanationField: 'explanation' in raw
  };
}

/* ── the checks ────────────────────────────────────────────────────────── */

const PLACEHOLDER = /^(?:nan|none|null|nil|n\/a|na|-+|,|\.|\?|\.\.\.)$/i;
const DOUBLE_SPACE = /[^\S\n]{2,}/;
const STRAY_NAN = /\bnan\b/i;
const BROKEN_SPACING = /(?:\b\d(?:and|or|only)\b)|(?:\b(?:and|or|only)\d\b)/;
/* "Z iyarat": a lone capital letter followed by a lower-case fragment where a
   single word was meant. It is a LOW-CONFIDENCE check — "Option C above" has
   the same shape — so the words that legitimately follow a letter label, and
   the commonest English words, are excluded, and the finding is a warning
   rather than an error. */
const SPLIT_WORD_BEFORE = /(?:\b(?:Option|Options|Statement|Statements|Assertion|Reason|List|Lists|Answer|Code|Codes|Figure|Table|Row|Column|Passage|Case|Part|Item|Q|Question|Article|Schedule|Type|Class|Group|Section|Unit|No|Point|Step|Stage|Phase|Column|Box|Graph|Chart)\s)$/i;
const SPLIT_WORD_AFTER = /^(?:a|an|the|and|or|but|is|are|was|were|be|been|has|have|had|do|does|did|will|would|can|could|may|might|must|should|shall|of|in|on|at|to|by|for|with|from|as|than|that|this|these|those|it|its|his|her|their|our|your|he|she|they|we|you|not|no|only|all|none|both|any|some|each|every|more|most|other|such|above|below|given|stated|said|means|shows|refers|retains|institutes|believed|are|points|and|so|if|when|where|while|which|who|whom|whose|why|how|per|via|also|then|there|here|up|down|out|off|over|under|into|onto|about|after|before|during|between|among|through|across|against|along|around|because|although|though|unless|until|since|yet|still|just|very|much|many|few|little|less|least|own|same|different|new|old|first|second|third|last|next)$/i;

function findSplitWord(text) {
  const re = /(^|[\s(])([B-HJ-Z])\s([a-z]{3,})\b/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const before = text.slice(0, m.index + m[1].length);
    if (SPLIT_WORD_BEFORE.test(before)) continue;
    if (SPLIT_WORD_AFTER.test(m[3])) continue;
    return m[2] + ' ' + m[3];
  }
  return null;
}
const STRAIGHT_APOSTROPHE = /[A-Za-z]'[A-Za-z]/;
const STRAIGHT_INNER_QUOTE = /[A-Za-z]"[A-Za-z]/;
const ANSWER_LEAK = /^\s*(?:answer|ans\.?|correct\s+answer|solution|sol\.?)\s*[:\-]/i;
const MARKER = /(?:^|[\s:;])(?:[1-9]|[IVX]{1,4})[.)]\s/g;

function countMarkers(text) {
  const matches = text.match(MARKER);
  return matches ? matches.length : 0;
}

function squash(text) {
  return text
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function checkQuestion(q) {
  const issues = [];
  const add = (code, severity, field, message) => {
    issues.push({ id: q.id, index: q.index, code, severity, field, message });
  };

  /* stem ---------------------------------------------------------------- */
  if (!q.stem.trim()) {
    add('E_STEM_MISSING', 'error', 'stem', 'stem is missing or empty');
  } else {
    if (DOUBLE_SPACE.test(q.stem)) {
      add('E_DOUBLE_SPACE', 'error', 'stem', 'stem contains a double space');
    }
    if (STRAY_NAN.test(q.stem)) {
      add('E_STRAY_NAN', 'error', 'stem', 'stem contains a stray "nan"');
    }
    const broken = q.stem.match(BROKEN_SPACING);
    if (broken) {
      add(
        'E_BROKEN_SPACING',
        'error',
        'stem',
        `broken spacing in stem: "${broken[0]}" (for example "1and 2" or "3only")`
      );
    }
    const split = findSplitWord(q.stem);
    if (split) {
      add(
        'W_SPLIT_WORD',
        'warn',
        'stem',
        `a word may be split after a single capital letter: "${split}" (low confidence — check by hand)`
      );
    }
    if (!q.stem.includes('\n') && countMarkers(q.stem) >= 2) {
      add(
        'W_FLAT_STATEMENTS',
        'warn',
        'stem',
        'statement list is stored flat on one line (the renderer rebuilds it, but the data is not what the paper printed)'
      );
    }
  }

  /* options ------------------------------------------------------------- */
  if (!q.options.length) {
    add('E_OPTIONS_MISSING', 'error', 'options', 'no options');
  } else {
    q.options.forEach((text, i) => {
      const label = q.labels[i] || String.fromCharCode(65 + i);
      if (!text.trim()) {
        add('E_OPTION_EMPTY', 'error', `options.${label}`, `option ${label} is empty`);
        return;
      }
      if (DOUBLE_SPACE.test(text)) {
        add('E_DOUBLE_SPACE', 'error', `options.${label}`, `option ${label} contains a double space`);
      }
      if (ANSWER_LEAK.test(text)) {
        add(
          'E_ANSWER_LEAK',
          'error',
          `options.${label}`,
          `option ${label} starts with answer text: "${text.slice(0, 40)}"`
        );
      }
      if (STRAY_NAN.test(text)) {
        add('E_STRAY_NAN', 'error', `options.${label}`, `option ${label} contains a stray "nan"`);
      }
      const brokenOption = text.match(BROKEN_SPACING);
      if (brokenOption) {
        add(
          'E_BROKEN_SPACING',
          'error',
          `options.${label}`,
          `broken spacing in option ${label}: "${brokenOption[0]}"`
        );
      }
      const splitOption = findSplitWord(text);
      if (splitOption) {
        add(
          'W_SPLIT_WORD',
          'warn',
          `options.${label}`,
          `a word may be split after a single capital letter in option ${label}: "${splitOption}" (low confidence)`
        );
      }
    });

    if (q.options.length !== 4) {
      add('N_OPTION_COUNT', 'note', 'options', `${q.options.length} options instead of 4`);
    }

    /* duplicates: option D identical to option A, and so on */
    const seen = new Map();
    q.options.forEach((text, i) => {
      const key = squash(text);
      if (!key) return;
      if (seen.has(key)) {
        const first = q.labels[seen.get(key)] || String.fromCharCode(65 + seen.get(key));
        const label = q.labels[i] || String.fromCharCode(65 + i);
        add(
          'E_DUPLICATE_OPTION',
          'error',
          `options.${label}`,
          `option ${label} repeats option ${first}: "${text.slice(0, 40)}"`
        );
      } else {
        seen.set(key, i);
      }
    });
  }

  /* answer key ---------------------------------------------------------- */
  if (!q.answer || !q.answer.trim()) {
    add('E_ANSWER_MISSING', 'error', 'answer', 'answer key is missing or empty');
  } else {
    const key = q.answer.trim().toLowerCase();
    const known = q.labels.some((label) => String(label).toLowerCase() === key);
    if (!known) {
      add(
        'E_ANSWER_UNKNOWN',
        'error',
        'answer',
        `answer "${q.answer}" matches no option label (${q.labels.join(', ')})`
      );
    }
  }

  /* explanation --------------------------------------------------------- */
  if (!q.hasExplanationField) {
    /* A bank that carries no explanations at all is not at fault per record. */
  } else if (!q.explanation.trim()) {
    add('N_EXPLANATION_MISSING', 'note', 'explanation', 'no explanation');
  } else if (PLACEHOLDER.test(q.explanation.trim())) {
    add(
      'E_EXPLANATION_PLACEHOLDER',
      'error',
      'explanation',
      `explanation is a placeholder: "${q.explanation.trim().slice(0, 12)}"`
    );
  } else if (DOUBLE_SPACE.test(q.explanation)) {
    add('E_DOUBLE_SPACE', 'error', 'explanation', 'explanation contains a double space');
  }

  /* typography ---------------------------------------------------------- */
  const quoteIn = STRAIGHT_APOSTROPHE.test(q.stem) || STRAIGHT_INNER_QUOTE.test(q.stem);
  if (quoteIn) {
    add(
      'W_STRAIGHT_QUOTE',
      'warn',
      'stem',
      'straight quote inside a word; a typographic apostrophe (\u2019) belongs there'
    );
  }

  return issues;
}

/* ── run ───────────────────────────────────────────────────────────────── */

let records;
try {
  records = loadDataset(resolve(opts.file));
} catch (err) {
  console.error(`Could not read ${opts.file}: ${err.message}`);
  process.exit(2);
}

if (!records || !records.length) {
  console.error(
    `No questions found in ${opts.file}. Expected a "questions" array (a site data ` +
      'file assigning window.SOMETHING = { questions: [...] }) or a JSON array.'
  );
  process.exit(2);
}

const questions = records.map(normalise);
const issues = [];

for (const q of questions) {
  for (const issue of checkQuestion(q)) issues.push(issue);
}

const counts = { error: 0, warn: 0, note: 0 };
for (const issue of issues) counts[issue.severity] += 1;

const byCode = new Map();
for (const issue of issues) {
  byCode.set(issue.code, (byCode.get(issue.code) || 0) + 1);
}

/* ── readable summary ──────────────────────────────────────────────────── */

const file = opts.file;
const line = '─'.repeat(72);

console.log('');
console.log(`Question lint — ${file}`);
console.log(
  `${questions.length.toLocaleString('en-IN')} questions · ` +
    `${counts.error} errors · ${counts.warn} warnings · ${counts.note} notes`
);
console.log(line);

if (!issues.length) {
  console.log('No issues found.');
} else {
  const sorted = issues.slice().sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || a.index - b.index
  );
  const limit = opts.all ? sorted.length : Math.min(sorted.length, opts.max);

  for (let i = 0; i < limit; i += 1) {
    const issue = sorted[i];
    console.log(
      `  ${issue.severity.toUpperCase().padEnd(5)} ${issue.id.padEnd(22)} ` +
        `${issue.code.padEnd(26)} ${issue.message}`
    );
  }
  if (limit < sorted.length) {
    console.log(`  … ${sorted.length - limit} more (use --all, or --json for the full list)`);
  }

  console.log(line);
  console.log('By code');
  for (const [code, n] of [...byCode.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${String(n).padStart(6)}  ${code}`);
  }
}

console.log(line);
console.log(
  counts.error
    ? `${counts.error} error${counts.error === 1 ? '' : 's'} found — fix these before publishing.`
    : 'No errors. Warnings are presentation debt, not broken data.'
);
console.log('');

/* ── JSON report ───────────────────────────────────────────────────────── */

if (opts.json) {
  const report = {
    file,
    name: basename(file),
    generatedAt: new Date().toISOString(),
    questionCount: questions.length,
    counts,
    byCode: Object.fromEntries([...byCode.entries()].sort((a, b) => b[1] - a[1])),
    issues
  };
  writeFileSync(opts.json, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(`JSON report written to ${opts.json}`);
  console.log('');
}

process.exit(counts.error ? 1 : 0);
