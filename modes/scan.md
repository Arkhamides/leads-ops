# scan.md — Portal Scanning Mode

Find new prospects from free public sources. Zero API keys required.

---

## What the Scanner Does

`scan.mjs` queries:
1. **HN "Who's Hiring"** — extracts companies from the monthly hiring thread (strong growth signal)
2. **HN "Show HN"** — recent product launches filtered by ICP keywords (launch mode = buying tools)
3. **GitHub search** — open-source orgs with relevant repos (tech-forward companies)

It deduplicates against `data/scan-history.tsv` so you never see the same result twice.

---

## Step 1 — Run the Scanner

```bash
node scan.mjs
```

This outputs JSON:
```json
{
  "found": 12,
  "results": [
    {
      "id": "hn-hiring-12345",
      "source": "hn-hiring",
      "title": "Acme Corp | Remote | AI engineer...",
      "url": "https://news.ycombinator.com/item?id=12345",
      "raw": "..."
    }
  ]
}
```

Parse the JSON output. If `found: 0`, tell the user:
> "No new prospects found in this scan. Try widening your `icp_keywords` in `portals.yml`."

---

## Step 2 — Quick ICP Filter

For each result, do a fast pre-screen before adding to pipeline:

- Does the title/raw text contain any ICP keywords from `config/profile.yml`?
- Does it mention a company name (not just a freelancer or individual)?
- Is it likely B2B / tech (not consumer app, retail, food, etc.)?

Discard obvious mismatches silently.

---

## Step 3 — Extract Company Identity

For each qualifying result:

**For HN hiring comments:**
- Parse the comment text to extract: company name, website URL, role types, remote/location
- Most hiring comments start with: `Company Name | Location | Role | ...`
- Extract the company URL if present (usually in the first line or first paragraph)

**For Show HN:**
- Title usually says "Show HN: {Product Name} — {description}"
- Extract product/company name and any linked URL

**For GitHub:**
- Company = org name
- URL = org homepage or `github.com/{org}`

---

## Step 4 — Add to Pipeline

For each company that passed the ICP pre-screen, append to `data/pipeline.md`:

```markdown
- [ ] {Company Name} | {URL} | {source} | {date}
```

Example:
```markdown
- [ ] Acme Corp | https://acme.io | hn-hiring | 2025-01-15
- [ ] FrameworkX | https://github.com/frameworkx | github | 2025-01-15
```

If `data/pipeline.md` doesn't exist yet, create it with a header:
```markdown
# Prospect Pipeline — Inbox

Pending companies to evaluate. Run `/leads-ops pipeline` to process them.

| Status | Company | URL | Source | Added |
|--------|---------|-----|--------|-------|
```

Then append rows.

---

## Step 5 — Report to User

```
## Scan Complete

Sources scanned: HN Hiring (latest thread), Show HN (last 60 days), GitHub (3 queries)
Raw results: {N}
After ICP pre-screen: {M} added to pipeline

New companies queued:
- {Company 1} ({source})
- {Company 2} ({source})
...

Run `/leads-ops pipeline` to evaluate them, or paste a specific company name to evaluate it now.
```

---

## Troubleshooting

**"HN hiring error: ..."** — HN Algolia API may be temporarily down. Try again in a few minutes.

**"GitHub error: ..."** — Rate limit hit (10 req/min). Wait 60 seconds and retry.

**"Found 0 after filter"** — ICP keywords may be too narrow. Edit `portals.yml` → `icp_keywords` to add broader terms.
