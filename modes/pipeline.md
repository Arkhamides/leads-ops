# pipeline.md — Batch Pipeline Processing Mode

Process all pending companies in `data/pipeline.md` one by one.

---

## Step 1 — Read the Inbox

Read `data/pipeline.md`. Find all rows/items with status `[ ]` (pending).

If no pending items:
> "Pipeline is empty. Run `/leads-ops scan` to find new prospects, or paste a company URL to evaluate it directly."

---

## Step 2 — Confirm with User

Show the user what's pending:
```
## Pipeline — {N} companies pending

{list of company names + sources}

Evaluate all {N} now? This will generate {N} reports. [y/n or pick specific ones]
```

Wait for confirmation before proceeding.

---

## Step 3 — Evaluate Each Company

For each pending company, run the full evaluation flow from `modes/evaluate.md`.

Between companies:
- Mark the item in `data/pipeline.md` as `[x]` after evaluation completes
- Show a brief status line: `✅ {Company} — {score}/5 | {recommendation}`
- Continue to next

---

## Step 4 — Merge Tracker

After all evaluations complete:
```bash
node merge-tracker.mjs
```

This merges all TSV files in `batch/tracker-additions/` into `data/leads.md`.

---

## Step 5 — Pipeline Summary

```
## Pipeline Complete — {N} evaluated

| Company | Score | Recommendation |
|---------|-------|----------------|
| Acme Corp | 4.3/5 | Pursue |
| FrameworkX | 3.1/5 | Skip |
| BuilderY | 4.7/5 | Pursue immediately |

Top prospects to contact:
1. {Company} (4.7/5) — {one-line reason}
2. {Company} (4.3/5) — {one-line reason}

Run `/leads-ops outreach {company}` to draft the first touch.
```
