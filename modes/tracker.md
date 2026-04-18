# tracker.md — Pipeline Tracker Overview

Show the current state of the prospect pipeline. Read `data/leads.md`.

---

## Step 1 — Read the Tracker

Read `data/leads.md`. Parse the markdown table.

---

## Step 2 — Compute Stats

Count leads by status (from `templates/states.yml`):
- Active pipeline: Evaluated + Outreach Sent + Follow-up 2 + Follow-up 3 + Replied + Meeting + Qualified
- Closed: Closed Won + Closed Lost
- Disqualified/Skipped: Disqualified + SKIP + Ghosted

**Funnel:**
```
Evaluated → Outreach Sent → Replied → Meeting → Qualified → Closed Won
```

Compute:
- Total leads evaluated
- Outreach sent rate (Outreach Sent + later stages / total evaluated)
- Reply rate (Replied + later / Outreach Sent)
- Meeting rate (Meeting + later / Replied)
- Average score of leads in pipeline
- Average score of leads that got a reply (learning signal)

---

## Step 3 — Identify Action Items

Scan for leads that need action:

**Needs outreach:** Status = `Evaluated`, score ≥ 3.5, no outreach sent
**Follow-up due:** Status = `Outreach Sent` or `Follow-up 2` and last activity > 4 days ago
**Re-engage:** Status = `Ghosted` and > 30 days since last touch
**Update needed:** Status = `Meeting` or `Qualified` (check if outcome recorded)

---

## Step 4 — Output Dashboard

```
## Leads Pipeline — {today's date}

### Funnel
Evaluated: {N} | Outreach: {N} | Replied: {N} | Meeting: {N} | Won: {N}

### Conversion
Outreach rate: {X}% | Reply rate: {X}% | Meeting rate: {X}%

### Score Distribution
Avg evaluated: {X.X} | Avg replied: {X.X}

---

### Action Items

**Send outreach now ({N} ready):**
{list with score and recommended action}

**Follow-up due ({N}):**
{list with last contact date}

---

### Recent Activity (last 14 days)
{list of status changes}

---

### Full Pipeline

| # | Company | Score | Status | Last Action | Notes |
|---|---------|-------|--------|-------------|-------|
{table rows, sorted by score desc within each status group}
```

---

## Step 5 — Suggest Next Action

Based on the data, suggest 1–2 high-value next actions:
- "You have {N} high-score prospects (4.0+) not yet contacted — run `/leads-ops outreach {top company}` first."
- "3 follow-ups are overdue — address those before scanning for new prospects."
- "Your reply rate is {X}% — [if low: consider adjusting outreach angle in `modes/_profile.md`]"
