# tools

Small, dependency-free Node scripts that check the question bank. Nothing here
runs on the site: these are local tools, and none of them writes to a data file.

## lint-questions.mjs

Reads a question bank and reports malformed records. Read-only.

```bash
node tools/lint-questions.mjs data/prelims-data.js
node tools/lint-questions.mjs data/csat-data.js --json /tmp/csat-report.json
node tools/lint-questions.mjs data/ca-quiz-data.js --all
node tools/lint-questions.mjs tools/sample-messy.json      # every check, on purpose
```

Flags: `--json <path>` also writes the full report as JSON, `--all` prints every
issue (default is the first 40), `--max <n>` changes that limit.

**Exit code.** `1` when at least one *error* is found, `0` when only warnings and
notes are found, `2` when the file cannot be read or holds no questions. So it
drops straight into a pre-commit hook or a CI step:

```bash
node tools/lint-questions.mjs data/prelims-data.js || echo "fix the bank first"
```

**What it accepts.** A site data file (`window.PRELIMS_DATA = { questions: [...] }`
and the two others), a plain JSON array, or a JSON object with a `questions`
array. A `.js` file is evaluated in an empty Node `vm` sandbox — it cannot touch
the network, the filesystem or the page.

**Severities.**

| Severity | Meaning | Fails the run |
| --- | --- | --- |
| `error` | the record is broken: empty stem/option/answer, duplicate options, an answer key that matches no option, a placeholder explanation (`nan`, `,`, `.`), double spaces, `1and 2` / `3only` / `Z iyarat`, answer text inside an option | yes |
| `warn` | presentation debt: a statement list stored flat on one line (the renderer rebuilds it, but the data is not what the paper printed), a straight apostrophe, a possible split word | no |
| `note` | worth a look: no explanation, an option count other than four | no |

`W_FLAT_STATEMENTS` is the noisy one on purpose. The bank stores every stem as
one flat string, so the check fires on most statement questions; it is a
warning, not an error, because `assets/js/prelims-format.js` rebuilds the list at
render time.

## Checking a third-party dataset kept OUTSIDE the repository

A downloaded dataset must never be committed. Keep it beside the repository, not
in it, and point the linter at the absolute path:

```bash
mkdir -p ~/upsc-datasets/hf-prelims
# …download the file there…

node tools/lint-questions.mjs ~/upsc-datasets/hf-prelims/questions.json \
     --json ~/upsc-datasets/hf-prelims/report.json
```

The report lands next to the data, outside the repository, and nothing is written
into the site. `.gitignore` also blocks the common local names (`local-data/`,
`*.ndjson`, `*.parquet`, `datasets/`), so an accidental copy stays untracked.

If a third-party file is not JSON but a `.js` assignment, it works the same way.
If it is CSV, convert it outside the repository first, for example:

```bash
python3 - <<'PY'
import csv, json, pathlib
rows = list(csv.DictReader(open(pathlib.Path.home() / "upsc-datasets/raw.csv")))
out = [{"id": r.get("id"), "stem": r.get("Question"),
        "options": [r.get("Option_A"), r.get("Option_B"), r.get("Option_C"), r.get("Option_D")],
        "answer": r.get("Answer"), "explanation": r.get("Explanation")} for r in rows]
pathlib.Path(pathlib.Path.home() / "upsc-datasets/hf-prelims/questions.json").write_text(
    json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
PY
```

Nothing from such a dataset belongs in this repository: the fixtures in
`qa/fixtures.json` are original text written for the test page.

## sample-messy.json

Six deliberately broken records (original text) that trip every check, used to
prove the linter still catches what it claims to. Run it any time the checks are
edited:

```bash
node tools/lint-questions.mjs tools/sample-messy.json   # expect exit 1
```
