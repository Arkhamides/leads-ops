# evaluate.md — Prospect Evaluation Mode

Triggered when the user pastes a company name, URL, or description, or explicitly asks to evaluate a company.

---

## Step 1 — Parse Input

Identify:
- **Company name** (always extract this)
- **Website URL** (use if provided, else find it)
- **Source signal** (HN, GitHub, direct, referral, manual)
- **Any additional context** the user provided

If only a company name with no URL, search for the website:
- Try `https://www.{slug}.com` and `https://{slug}.io` via browser
- Or Google: `browser_navigate` → search `{company name} official site`

---

## Step 2 — Load Profile

Read these files before scoring:
1. `config/profile.yml` — ICP, weights, outreach prefs
2. `modes/_profile.md` — archetypes, scoring adjustments, lessons learned
3. `modes/_shared.md` — scoring framework

---

## Step 3 — Research the Company

Run these checks. See `modes/_shared.md` for source details.

### 3a. Company website

**Check if Firecrawl is configured first** — read `config/keys.yml`. If `firecrawl_api_key` is set and non-empty:

```
POST https://api.firecrawl.dev/v1/scrape
Authorization: Bearer {firecrawl_api_key}
Content-Type: application/json

{"url": "{company_url}", "formats": ["markdown"]}
```

Returns clean markdown — easier to parse than raw HTML. Also scrape key subpages:
- `{url}/about` or `{url}/company`
- `{url}/pricing`
- `{url}/customers` or `{url}/case-studies`

Each page costs 1 Firecrawl credit (500 free, no expiry). Limit to 3–4 pages per evaluation.

**If no Firecrawl key** — fall back to:
- `browser_navigate` to homepage → `browser_snapshot`
- Navigate to `/about`, `/pricing`, `/team` manually

Look for: founding year, team size, product description, tech stack clues, customers, pricing tier.

### 3b. HN presence
```
GET https://hn.algolia.com/api/v1/search?query={company_name}&tags=story&hitsPerPage=10
```
- Any "Show HN" or "Ask HN" posts by the company?
- Any comments from employees?
- How many upvotes / community reception?

### 3c. GitHub presence
```
GET https://api.github.com/search/repositories?q={company_name}+org:{slug}&per_page=5
GET https://api.github.com/orgs/{slug}
```
- Org exists? How many repos, members, recent activity?
- Tech stack signals from repo languages

### 3d. Funding / news (pick 1–2)
- `browser_navigate` to `crunchbase.com/organization/{slug}` → funding rounds, investors, team size
- Google: `"{company}" funding announcement site:techcrunch.com OR site:venturebeat.com`

### 3e. LinkedIn company page
- `browser_navigate` to `linkedin.com/company/{slug}`
- Read: employee count, recent posts, open jobs count

### 3f. Find the decision maker
- Check team/about page for CTO / VP Eng / Co-Founder
- Search: `site:linkedin.com/in "{target_role}" "{company_name}"` via browser
- Check GitHub org members for founders/engineers

---

## Step 4 — Score Each Block

Follow the scoring rubric in `modes/_shared.md` precisely.

For each block:
- Cite the specific evidence you found
- Give a score with a one-line justification
- Note any gaps in data

---

## Step 5 — Write the Report

**Determine report number:** Check `reports/` directory for the highest existing number. Add 1.

Save to: `reports/{###}-{company-slug}-{YYYY-MM-DD}.md`

Use this exact format:

```markdown
# {Company Name} — Prospect Evaluation

**Score:** X.X/5
**URL:** https://...
**Status:** Evaluated
**Signal:** {source}
**Data Quality:** High / Medium / Low

---

## Block A — ICP Fit (X/5)

| Criterion | Match | Evidence |
|-----------|-------|----------|
| Industry | ✅/⚠️/❌ | ... |
| Company size | ✅/⚠️/❌ | ... |
| Funding stage | ✅/⚠️/❌ | ... |
| Target role present | ✅/⚠️/❌ | ... |
| Geography | ✅/⚠️/❌ | ... |
| Hard disqualifiers | ✅ none / ❌ {flag} | ... |

**Score: X/5** — [one-line justification]

---

## Block B — Timing / Buying Signals (X/5)

| Signal | Strength | Evidence |
|--------|----------|----------|
| [Signal] | High/Med/Low | [source + date] |

**Score: X/5** — [one-line justification]

---

## Block C — Deal Potential (X/5)

- **Stage:** [Seed / Series A / Bootstrap / etc.]
- **Team size:** [estimate + source]
- **Funding total:** [amount + date, if found]
- **ACV fit:** [matches / below / above target range]

**Score: X/5** — [one-line justification]

---

## Block D — Contact Quality (X/5)

| Name | Role | Source | Email | Confidence |
|------|------|--------|-------|------------|
| [name or "not found"] | [role] | [website/LI/GitHub] | [email or pattern] | High/Med/Low |

**Score: X/5** — [one-line justification]

---

## Block E — Red Flags

- [Flag or "None identified"]

**Adjustment:** 0 (or -X.X)

---

## Block F — Global Score: X.X/5

**Recommendation:** Pursue immediately / Worth pursuing / Low priority / Skip

---

## Block G — Data Quality

- **Freshness:** [most recent data point date]
- **Confidence:** High / Medium / Low
- **Gaps:** [what's missing]

---

## Suggested Next Step

[Specific action: "Run /leads-ops outreach {company}" / "Research more before outreach" / "Skip — below threshold"]
```

---

## Step 6 — Write Tracker TSV

Write `batch/tracker-additions/{num}-{slug}.tsv` per the format in `modes/_shared.md`.

---

## Step 7 — Show Summary

Output to user:

```
## {Company Name} — X.X/5

**ICP Fit:** X/5 | **Timing:** X/5 | **Deal:** X/5 | **Contact:** X/5

[2-sentence summary of why this score]

**Contact:** {name}, {role} — {email or "email guessed: x@y.com (medium confidence)"}

**Recommendation:** [Pursue / Low priority / Skip]
→ Run `/leads-ops outreach {company}` to draft the first touch
```

---

## If Score < 3.5

Tell the user:
> "Score is {X.X}/5 — below the recommended threshold. Main reasons: [1–2 reasons]. Recommend skipping unless you have a specific reason to override."

Do not auto-generate outreach for sub-3.5 prospects.
