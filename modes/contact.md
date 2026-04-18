# contact.md — Contact Finding Mode

Find the right decision maker at a target company and locate their email.

---

## Step 1 — Identify Target Role

Read `config/profile.yml` → `icp.target_roles` for the primary and secondary roles to look for.

If the user specified a role, use that instead.

---

## Step 2 — Check Company Website

- `browser_navigate` to `{company_url}/team` or `{company_url}/about`
- `browser_snapshot` — scan for people matching target roles
- Also check: `/founders`, `/leadership`, `/company`

For each person found:
- Name, title, any listed email, LinkedIn URL, GitHub handle

---

## Step 3 — LinkedIn Search via Google

For each target role, search:
```
browser_navigate → Google
search: site:linkedin.com/in "{target_role}" "{company_name}"
```

Examples:
- `site:linkedin.com/in "CTO" "Acme Corp"`
- `site:linkedin.com/in "Co-Founder" "Acme"`
- `site:linkedin.com/in "VP Engineering" "Acme Corp"`

From Google results, extract:
- Full name (from search snippet)
- Title (from snippet)
- LinkedIn URL

Then `browser_navigate` to the LinkedIn profile (public sections are visible without login):
- Confirm: name, current role, location, time at company
- Check: recent activity / posts (engagement signals)

---

## Step 4 — GitHub Search

```
GET https://api.github.com/orgs/{slug}/members?per_page=20
```

For each member:
- Check their profile: name, bio, email (if public)
- Technical founders often list email in GitHub bio

Also try:
```
GET https://api.github.com/users/{username}
```
→ `email` field (if public)

---

## Step 5 — Email Discovery

Try in this order:

### A. Direct find
- Company website contact/team pages sometimes list emails
- GitHub profile bio
- Personal website linked from LinkedIn or GitHub

### B. Pattern guessing
Common patterns (in order of frequency):
1. `firstname@domain.com`
2. `firstname.lastname@domain.com`
3. `f.lastname@domain.com`
4. `flastname@domain.com`
5. `firstname_lastname@domain.com`

Check the domain from the company website. If the company uses Google Workspace or similar, patterns 1 and 2 are most common.

### C. Confidence scoring
- **High** — email found directly on website, GitHub, or personal page
- **Medium** — pattern-guessed with first + last name confirmed from LinkedIn
- **Low** — pattern-guessed but only first name or only last name confirmed

### D. Verification (lightweight)
Check if the email bounces before sending by looking for mail exchange records:
```bash
# Can suggest user runs:
nslookup -type=MX domain.com
```
(Only for confidence improvement — don't block on this)

---

## Step 6 — Output

```
## Contacts — {Company Name}

| # | Name | Role | LinkedIn | Email | Confidence | Source |
|---|------|------|---------|-------|------------|--------|
| 1 | {name} | {role} | {url} | {email} | High/Med/Low | website/LI/GitHub |
| 2 | {name} | {role} | {url} | {email} | High/Med/Low | ... |

**Recommended contact:** #{1} — {name}, {role}
**Reason:** {why this person over others}

**Email to use:** {email} ({confidence} confidence)
{if guessed: "Pattern used: firstname@domain — verify before sending to avoid bounce"}

---
Next: Run `/leads-ops outreach {company}` to draft the message.
```

---

## If No Contact Found

> "I couldn't find a named contact at {company} for {target_role}. Options:
> 1. Try LinkedIn directly (requires login) — search '{company}' + '{role}'
> 2. Email the generic contact: {info@ or contact@} — lower response rate
> 3. Find via Hunter.io free tier (25 searches/month): hunter.io/search/{domain}
> 4. Engage via their HN posts or GitHub issues if they're active there"
