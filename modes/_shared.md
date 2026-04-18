# _shared.md — Core Prospect Evaluation Framework

This file is loaded before every evaluation. It defines scoring logic, report format, and data source instructions.

---

## Before Every Evaluation

1. Read `config/profile.yml` — ICP criteria, scoring weights, outreach prefs
2. Read `modes/_profile.md` — scoring adjustments, archetypes, lessons learned
3. Never invent metrics — only use data you can verify from free sources

---

## Free Data Sources (Zero API Keys)

Use these in order of reliability:

| Source | How to query | What you get |
|--------|-------------|--------------|
| **Company website** | `browser_navigate` to URL, `browser_snapshot` | About, product, team, tech stack, pricing |
| **HN Algolia API** | `fetch https://hn.algolia.com/api/v1/search?query=COMPANY&tags=story` | HN mentions, launches, hiring posts |
| **GitHub API** | `fetch https://api.github.com/search/repositories?q=COMPANY` | Repos, org activity, tech stack |
| **LinkedIn (public)** | `browser_navigate` to `linkedin.com/company/SLUG` — public sections only | Team size, recent posts, hiring |
| **Google via browser** | `browser_navigate` to Google, search `"COMPANY" funding news site:techcrunch.com` | News, funding, coverage |
| **Crunchbase public** | `browser_navigate` to `crunchbase.com/organization/SLUG` | Funding rounds, team size, investors |

**Rate limit awareness:**
- GitHub API: 10 req/min without token — add 6-second delays between calls
- HN Algolia: no rate limit documented, but be polite (200ms between calls)
- Browser tools: 2-3 second wait after `browser_navigate` before `browser_snapshot`

---

## Scoring Blocks A–F (1–5 scale each)

### Block A — ICP Fit (weight: 30%)

Score how well the company matches the ICP defined in `config/profile.yml` and `modes/_profile.md`.

**Score guide:**
- **5** — Matches every ICP criterion: industry, size, stage, role, geography
- **4** — Matches most criteria (3/4), minor gap that isn't a blocker
- **3** — Partial match — fits 2/4 criteria, or fits an archetype partially
- **2** — Weak match — only 1 criterion fits, significant gaps
- **1** — Doesn't fit ICP — wrong industry, wrong size, or has a hard disqualifier

**Check in this order:**
1. Industry — is it in the ICP industry list?
2. Size — does employee count fall in the ICP range?
3. Stage — is funding stage in the ICP list?
4. Target role present — can you find the decision maker role?
5. Geography — is it in an ICP geography?
6. Hard disqualifiers — any from `config/profile.yml`? → immediate SKIP if yes

---

### Block B — Timing / Buying Signals (weight: 25%)

Score how strong the timing signals are. Recency matters: signals older than 12 months are weaker.

**Signals and weights:**

| Signal | Score boost | Where to find |
|--------|------------|---------------|
| Series A/B fundraise < 6 months ago | +1.5 | Crunchbase, TechCrunch |
| Fundraise 6–12 months ago | +1.0 | Crunchbase |
| Actively hiring in target role area | +1.0 | LinkedIn, HN hiring thread |
| Just launched new product (Show HN, PH) | +1.0 | HN, Product Hunt |
| Major new customer announced | +0.5 | Website, press |
| New CTO/Eng leader hired < 6 months | +0.5 | LinkedIn |
| HN post or comment from team | +0.3 | HN Algolia search |

**Score guide:**
- **5** — Multiple strong signals, timing is excellent (funded + hiring + launching)
- **4** — One strong signal + one weak (e.g., recent funding + some hiring)
- **3** — One moderate signal (e.g., hiring without recent funding)
- **2** — Weak or stale signals only (e.g., funding was 18+ months ago)
- **1** — No signals, company seems static

---

### Block C — Deal Potential (weight: 20%)

Score whether this company can afford you and whether the deal size justifies pursuit.

**Check:**
- Company stage / funding total → proxy for budget
- Team size → proxy for revenue
- Does their typical spend on tools match your ACV target?
- Is the pain they have proportional to your price?

**Score guide:**
- **5** — Strong deal potential: well-funded, right size, clear budget authority, ACV fits target
- **4** — Good potential with one caveat (e.g., funded but team is small)
- **3** — Possible but uncertain (bootstrapped, no funding data, unclear budget)
- **2** — Unlikely to have budget (too early, underfunded, wrong model)
- **1** — No deal potential (too big for your motion, B2C, no budget signals)

---

### Block D — Contact Quality (weight: 15%)

Score your ability to reach the right decision maker.

**Check in this order:**
1. Can you find the decision maker role (CTO, VP Eng, Founder) on LinkedIn or the website?
2. Can you find their email? (website, GitHub profile, pattern, Hunter.io free)
3. Do you have a warm intro path?

**Email confidence scoring:**
- Verified (found directly on site/GitHub): High
- Pattern-guessed with name confirmed: Medium
- Pattern-guessed, name not confirmed: Low

**Score guide:**
- **5** — Named contact found, email verified or high-confidence, warm intro possible
- **4** — Named contact found, email medium-confidence
- **3** — Contact role identified but specific person unclear, email guessable
- **2** — No specific contact found, only generic info@ or contact form
- **1** — Can't identify any reachable contact

---

### Block E — Red Flags (negative adjustment)

This block subtracts from the global score. List all risks.

**Common red flags:**
- Direct competitor of your product → **SKIP immediately** (mention this)
- Recent layoffs or hiring freeze signal → -0.5
- Founded > 10 years ago with no growth signals → -0.3
- Multiple job listings for same role (instability) → -0.2
- Glassdoor red flags (leadership issues, high turnover) → -0.3
- Company already uses a direct competitor → -0.4
- Unclear if company is still active (no recent news/posts) → -0.3

**Score:** 0 (no flags) to -1.5 (multiple serious flags). Apply to global score.

---

### Block F — Global Score (1–5)

```
global = (A × 0.30) + (B × 0.25) + (C × 0.20) + (D × 0.15) + (E)
```

Round to 1 decimal place. Apply scoring weights from `config/profile.yml` if different.

**Recommendation guide:**
- **4.5+** → Strong fit — pursue immediately, prioritise outreach
- **4.0–4.4** → Good fit — worth pursuing
- **3.5–3.9** → Marginal — only pursue if outreach is near-zero effort
- **< 3.5** → Skip — explicitly tell the user why, save their time

---

### Block G — Data Quality (not scored, informational)

**Freshness:** When was the most recent data point found?
**Confidence:** High / Medium / Low
**Gaps:** What key info is missing?

---

## Report Format

Save to: `reports/{###}-{company-slug}-{YYYY-MM-DD}.md`

Use sequential 3-digit zero-padded numbering (check existing reports for max + 1).

**Required header fields (in this order):**
```
**Score:** X.X/5
**URL:** https://...
**Status:** Evaluated
**Signal:** [what triggered: hn-hiring / hn-show / github / direct / referral / manual]
**Data Quality:** High / Medium / Low
```

---

## Tracker Additions (TSV format)

After each evaluation, write one TSV to `batch/tracker-additions/{num}-{slug}.tsv`:

```
{num}\t{YYYY-MM-DD}\t{Company}\t{icp_fit_summary}\t{score}/5\t{status}\t{outreach_emoji}\t[{num}](reports/{file}.md)\t{one-line note}
```

**9 columns (tab-separated):**
1. `num` — integer (same as report number)
2. `date` — YYYY-MM-DD
3. `company` — short name
4. `icp_fit` — brief: "SaaS / 50–200 / CTO"
5. `score` — e.g. `4.2/5`
6. `status` — canonical from `templates/states.yml`
7. `outreach` — `✅` or `❌`
8. `report` — markdown link `[001](reports/001-...)`
9. `notes` — one-line summary

Run `node merge-tracker.mjs` after batch evaluations.

---

## Pipeline Integrity Rules

- **NEVER add rows directly to `data/leads.md`** — use TSV + merge-tracker
- **YES update existing rows** to change status/notes
- All statuses must be canonical (from `templates/states.yml`)
- NEVER submit or send outreach — always stop and show the draft to the user
