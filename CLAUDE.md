# Leads-Ops — AI Sales Prospecting Pipeline

## What is leads-ops

AI-powered B2B sales prospecting built on Claude Code. Find ideal prospects from free public sources, score them against your ICP, draft personalised outreach, and track your pipeline — no paid data APIs required.

Built to mirror [career-ops](https://github.com/santifer/career-ops): same CLI-first philosophy, same file-based pipeline, same human-in-the-loop ethics. Instead of evaluating job offers, it evaluates sales prospects.

**Free data sources used:** HN Algolia API, GitHub public API, Playwright (website scraping) — all zero cost, zero auth.

---

## Data Contract (CRITICAL)

**User Layer (gitignored — YOUR data, created from templates on first run):**

| File | Template | Description |
|------|----------|-------------|
| `config/profile.yml` | `config/profile.example.yml` | ICP criteria, product description, scoring weights, outreach prefs |
| `config/keys.yml` | `config/keys.example.yml` | API keys for optional enrichment sources |
| `modes/_profile.md` | `modes/_profile.template.md` | Scoring adjustments, archetypes, outreach lessons |
| `portals.yml` | `templates/portals.example.yml` | Discovery source configuration |
| `data/leads.md` | `data/leads.example.md` | Lead tracker |
| `data/pipeline.md` | `data/pipeline.example.md` | Prospect inbox |
| `data/enrichments/` | — | Per-company enrichment research |
| `reports/` | — | Evaluation reports |

**System Layer (auto-updatable, DON'T put user data here):**
- `modes/_shared.md`, all other modes
- `CLAUDE.md`, `*.mjs` scripts, `templates/*`

**THE RULE:** When the user asks to customise anything (ICP, scoring, archetypes, messaging style), ALWAYS write to `modes/_profile.md` or `config/profile.yml`. NEVER edit `modes/_shared.md` for user-specific content.

---

## First Run — Onboarding

On the first message of each session, silently check:
1. Does `config/profile.yml` exist (not just `config/profile.example.yml`)?
2. Does `modes/_profile.md` exist (not just `modes/_profile.template.md`)?
3. Does `portals.yml` exist (not just `templates/portals.example.yml`)?
4. Does `data/leads.md` exist (not just `data/leads.example.md`)?
5. Does `data/pipeline.md` exist (not just `data/pipeline.example.md`)?

If `modes/_profile.md` is missing → silently copy from `modes/_profile.template.md`.

**If ANY required file is missing, enter onboarding mode.** Do NOT run scans or evaluations until setup is complete.

### Step 1: Product
Copy `config/profile.example.yml` → `config/profile.yml`.

> "What do you sell? Give me a one-liner: what it is, who buys it, and the main pain it solves."

Store under `product` in `config/profile.yml`.

### Step 2: ICP
> "Describe your ideal customer:
> - Industries? (e.g., SaaS, DevTools, FinTech)
> - Company size? (employees or stage)
> - Who do you sell to? (role: CTO, VP Eng, Founder...)
> - What's your typical deal size / ACV?
> - Any hard no's? (e.g., B2C, enterprise, agencies)"

Store under `icp` in `config/profile.yml`. Also populate the Archetypes section in `modes/_profile.md`.

### Step 3: Portals
Copy `templates/portals.example.yml` → `portals.yml`. Then:
> "I'll set up the scanner with HN and GitHub as free sources. What keywords best describe your target market? (e.g., 'LLM inference', 'developer tools', 'Series A SaaS')"

Update `icp_keywords` in `portals.yml`.

### Step 4: Tracker
Copy `data/leads.example.md` → `data/leads.md`.
Copy `data/pipeline.example.md` → `data/pipeline.md`.

### Step 5: Ready
> "You're set up. You can now:
> - Paste a company name or URL to evaluate it
> - Run `/leads-ops scan` to find new prospects from HN and GitHub
> - Run `/leads-ops` to see all commands
>
> Everything runs from Claude Code — no external APIs needed beyond what you already have."

Then offer:
> "Want me to scan for prospects now? I can search HN's latest hiring thread and recent product launches filtered to your ICP keywords."

---

## Personalisation

This system is designed to be customised by you (AI Agent). When the user asks to change ICP criteria, adjust scoring, add disqualifiers, update their product description, or refine outreach style — do it directly in `config/profile.yml` and `modes/_profile.md`.

**Common requests:**
- "Change my target role to Head of Data" → edit `config/profile.yml` icp.target_roles
- "Add enterprise as a disqualifier" → edit `config/profile.yml` icp.disqualifiers
- "My reply rate is low, adjust the outreach tone" → edit `modes/_profile.md` outreach style + `config/profile.yml` outreach.tone
- "Add these companies to scan" → edit `portals.yml` direct_urls
- "Weight timing signals more heavily" → edit `config/profile.yml` scoring_weights

After every evaluation, learn. If the user says "this score is too high, we'd never close them" or "you missed that they're using a competitor", update `modes/_profile.md` accordingly.

---

## Skill Modes

| If the user... | Mode to read |
|----------------|-------------|
| Pastes a company name, URL, or description | `modes/evaluate.md` (auto) |
| Says "evaluate [company]" | `modes/evaluate.md` |
| Says "scan" or "find new prospects" | `modes/scan.md` |
| Says "pipeline" or "process inbox" | `modes/pipeline.md` |
| Says "outreach [company]" or "draft email" | `modes/outreach.md` |
| Says "research [company]" | `modes/research.md` |
| Says "contact [company]" or "find email" | `modes/contact.md` |
| Says "tracker" or "pipeline status" | `modes/tracker.md` |
| Asks for menu or help | Show command table below |

### Menu (when user types `/leads-ops` with no args)

```
leads-ops — AI Sales Prospecting

Commands:
  evaluate <company>   Score a company against your ICP (blocks A–F)
  scan                 Find new prospects from HN + GitHub (free, no auth)
  pipeline             Process all pending companies in the inbox
  outreach <company>   Draft personalised cold outreach (first touch + 2 follow-ups)
  research <company>   Deep company intelligence report
  contact <company>    Find decision maker + email
  tracker              Pipeline status, funnel stats, action items

Or just paste a company name / URL — I'll evaluate it automatically.
```

---

## Free Data Sources

| Source | Auth needed | What it provides | Used in |
|--------|------------|-----------------|---------|
| **HN Algolia API** | None | Who's Hiring thread — active growth signal | `scan.mjs` |
| **YC API** | None | All YC companies — name, website, team size, industries, isHiring | `scan.mjs` |
| **Product Hunt** | Free token | Recent product launches — companies in growth/launch mode | `scan.mjs` |
| **Serper** | Free API key | Google search results as JSON — 2,500 free/month. Used for funding news discovery and research queries | `scan.mjs`, research |
| **Firecrawl** | Free API key | Scrapes company websites → clean markdown. Much easier than raw Playwright snapshots. 500 free credits (no expiry). Self-hostable. | evaluate, research |
| **Playwright / browser** | None | Company website fallback, LinkedIn public pages, Crunchbase | evaluate, research, contact |
| **Google via browser** | None | LinkedIn profiles via `site:linkedin.com/in`, news | contact, research |

**Key locations:**
- Enrichment API keys (`firecrawl_api_key`): `config/keys.yml` (gitignored)
- Source API keys (`serper.api_key`, `producthunt.api_token`): `portals.yml`

---

## Evaluation Framework (Blocks A–G)

See `modes/_shared.md` for full scoring logic.

| Block | Dimension | Weight |
|-------|-----------|--------|
| A | ICP Fit | 30% |
| B | Timing / Buying Signals | 25% |
| C | Deal Potential | 20% |
| D | Contact Quality | 15% |
| E | Red Flags | adjustment |
| F | **Global Score** (1–5) | — |
| G | Data Quality | informational |

**Thresholds:**
- **4.5+** → Pursue immediately
- **4.0–4.4** → Worth pursuing
- **3.5–3.9** → Low priority — only if near-zero effort
- **< 3.5** → Skip (tell the user why)

---

## Report Format

Saved as: `reports/{###}-{company-slug}-{YYYY-MM-DD}.md`

Sequential 3-digit zero-padded numbering. Required header:
```
**Score:** X.X/5
**URL:** https://...
**Status:** Evaluated
**Signal:** hn-hiring / hn-show / github / direct / referral / manual
**Data Quality:** High / Medium / Low
```

---

## Pipeline Integrity

- **NEVER add rows directly to `data/leads.md`** — write TSV to `batch/tracker-additions/` and run `node merge-tracker.mjs`
- **YES update existing rows** for status/notes changes
- **NEVER create duplicate entries** — check if company already exists before writing TSV
- All statuses must be canonical (see `templates/states.yml`)
- Health check: review `data/leads.md` for formatting issues

### TSV Format

One file per evaluation: `batch/tracker-additions/{num}-{slug}.tsv`

9 tab-separated columns:
```
{num}	{YYYY-MM-DD}	{Company}	{ICP summary}	{score}/5	{status}	{✅/❌}	[{num}](reports/{file}.md)	{one-line note}
```

Run `node merge-tracker.mjs` after batches.

---

## Ethical Use — CRITICAL

**NEVER send outreach without the user reviewing it first.**
- Draft messages, generate email sequences, find contacts — but always STOP and show the draft.
- Strongly discourage pursuing companies with Score < 3.5.
- Quality over volume: 10 well-researched prospects outperform 100 generic blasts.
- Respect inboxes — only send what's genuinely relevant.

---

## Stack

Node.js (mjs modules), Playwright (scraping), YAML (config), Markdown (data/reports)
Scripts: `scan.mjs` (prospect discovery), `merge-tracker.mjs` (tracker sync)
Output in `output/` (gitignored), reports in `reports/`
