# research.md — Deep Company Research Mode

Produce a comprehensive company intelligence report. Used before outreach or when evaluate isn't enough.

---

## Step 1 — Parse Input

Accept: company name, website URL, LinkedIn URL, GitHub org, or any combination.
Resolve missing pieces before proceeding.

---

## Step 2 — Run Research Stack

### Website deep-read

**Check `config/keys.yml` for `firecrawl_api_key` first.** If set, use Firecrawl for clean markdown output:

```
POST https://api.firecrawl.dev/v1/scrape
Authorization: Bearer {firecrawl_api_key}
Content-Type: application/json

{"url": "{page_url}", "formats": ["markdown"]}
```

Scrape these pages (each = 1 credit from 500 free):
1. `{url}` — homepage
2. `{url}/about` — founding story, mission, team
3. `{url}/pricing` — pricing tiers, deal size signals
4. `{url}/customers` or `/case-studies` — who they sell to
5. `{url}/blog` — thought leadership, product direction

**If no Firecrawl key:** `browser_navigate` + `browser_snapshot` on each page manually.

Extract: founding story, mission, product description, customer logos, pricing tier, tech stack signals.

### Job listings (strong signal source)
- Scrape (or navigate to) `{url}/jobs` or `{url}/careers`
- How many open roles? Which teams are growing?
- Engineering listings reveal: tech stack, team size, growth areas
- Sales/marketing listings reveal: GTM motion, target customer

### News and funding — Serper (if configured)

**Check `config/keys.yml` or `portals.yml` for `serper_api_key`.** If set, run targeted searches:

```
POST https://google.serper.dev/search
X-API-KEY: {serper_api_key}
Content-Type: application/json

{"q": "\"{company_name}\" funding OR raises OR investment 2024 OR 2025", "num": 5}
```

Run 2–3 queries (each costs 1 Serper credit):
1. `"{company}" funding OR raised OR "Series A" OR "Series B"`
2. `"{company}" news 2025` — recent coverage
3. `"{company}" site:linkedin.com/company` — LinkedIn page URL discovery

**If no Serper key:** use `browser_navigate` for Google search instead.

### HN intelligence
```
GET https://hn.algolia.com/api/v1/search?query={company_name}&hitsPerPage=20
```
- Founder posts? Community sentiment? Show HN upvotes?

### GitHub intelligence
```
GET https://api.github.com/orgs/{slug}
GET https://api.github.com/orgs/{slug}/repos?sort=updated&per_page=10
```
- Languages → tech stack. Activity → team health. Public members → find founders.

### Funding and growth
- `browser_navigate` → `crunchbase.com/organization/{slug}`
- Funding rounds, investors, team size over time

### News and press
- Google: `"{company_name}" site:techcrunch.com OR site:venturebeat.com OR site:theregister.com`
- Recent coverage → what's the public narrative?
- Any controversy, layoffs, legal issues?

### LinkedIn
- `browser_navigate` → `linkedin.com/company/{slug}`
- Employee count (and change indicator if visible)
- Recent company posts (growth signals, product announcements)
- Open roles count

---

## Step 3 — Find Key People

For each role in `config/profile.yml icp.target_roles`:

1. Check team/about page — is {role} listed?
2. `browser_navigate` → Google search: `site:linkedin.com/in "{role}" "{company_name}"`
3. Check GitHub org members for founders/CTOs
4. Check "Built by" or "About the founders" sections on website

For each person found:
- Name, role, LinkedIn URL
- Any public writing (blog posts, HN comments, Twitter/X)
- Email: found directly or pattern-guessed

---

## Step 4 — Technology Stack

Infer from:
- Job listings ("Experience with React, Node.js, PostgreSQL required")
- GitHub repo languages
- Website tech (inspect page source or use Playwright to check headers/scripts)
- Open source contributions
- Blog posts about their tech

---

## Step 5 — Competitive Landscape

- Who else do they use / have they mentioned?
- Are they a current user of a competing product? (check integrations page, job listings mentioning tools)
- What's their build-vs-buy philosophy? (open source presence suggests build-leaning)

---

## Step 6 — Output the Report

Show to user:

```
## {Company Name} — Research Report

**Website:** https://...
**Founded:** {year or "unknown"}
**Team size:** {estimate + source}
**Funding:** {total raised} ({last round}: {amount}, {date}, led by {investor})
**Stage:** {Seed / Series A / etc.}

### Product
{2–3 sentences on what they build and who for}

### Tech Stack
{list of inferred technologies}

### Growth Signals
- {signal + evidence + date}

### Key People
| Name | Role | LinkedIn | Email | Confidence |
|------|------|---------|-------|------------|
| {name} | {role} | {url} | {email} | High/Med/Low |

### HN Presence
{summary of HN activity, or "No HN presence found"}

### Competitive Considerations
{any tools they already use that might conflict or complement}

### Research Gaps
{what couldn't be found}

---
**Research quality:** High / Medium / Low
**Last updated:** {today's date}
```

---

## After Research

Suggest next step:
> "Research complete. Run `/leads-ops evaluate {company}` to score it against your ICP, or `/leads-ops outreach {company}` if you already know it's a fit."
