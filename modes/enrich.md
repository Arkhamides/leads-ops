# enrich.md — Enriching a Lead

Enrichment happens after a lead passes Quick Evaluation but before Final Evaluation.

## Pipeline Flow

```
Found → Quick Evaluated → Enriching → Evaluated → Outreach Sent → ...
```

Step 1: **Found** - Lead discovered
Step 2: **Quick Evaluated** - Brief check: is this ICP-aligned? (industry, size, geography)
Step 3: **Enriching** - Deep dive: find decision-maker, email, phone
Step 4: **Evaluated** - Final score + ready for outreach

## Enrichment Goal

Find contact information and company details so outreach can be personalized and sent.

## What to Find

### Decision Maker (Required)
- Name
- Role (CEO, Founder, GM, Operations Manager)
- Email address (personal preferred, company as fallback)
- Phone number
- LinkedIn URL

### Company Details (Required)
- Number of locations
- Employee count
- Revenue (if available)
- Founded year
- HQ location

### Additional Signals (Nice to Have)
- Recent news (expansions, funding, acquisitions)
- Tech stack (what tools they use)
- Hiring plans

## Data Sources

### Web Search Strategy
Search for:
- `"[Company Name]" founder CEO contact email`
- `"[Person Name]" email [company domain]`
- `[Company] LinkedIn`
- `[Company] contact page`

### Public Sources
- Company website (contact page, team page)
- LinkedIn (company page + personal profiles)
- RocketReach, Lusha, FinalScout (email patterns)
- societe.com / INPI (France company info)
- Crunchbase, PitchBook (funding data)

### Pattern Finding
If you find email patterns like `***@company.com`, note the pattern found. Do NOT guess the actual characters — mark as `(pattern: ***@domain.com)`.

## Output Format

Save enrichment as `data/enrichments/{###}-{slug}.md`:

```markdown
# {Company Name} — Enrichment

**Company:** {Company}
**Date Enriched:** {YYYY-MM-DD}

## Company Info
- **Locations:** #
- **Employees:** #
- **Revenue:** #
- **Founded:** #
- **Headquarters:** #

## Decision Maker
- **Name:** {Name}
- **Role:** {Role}
- **LinkedIn:** {URL}

## Contact
- **Phone:** {phone}
- **Decision Maker Email:** {email or pattern}
- **Company Email:** {general contact}
- **Website:** {URL}

## Recent News
-

## Notes
-

## Status: Enriching | Score: -
```

## Enrichment Priority

1. Founder / CEO email (highest value)
2. Company general email
3. Phone number
4. LinkedIn profile
5. Employee count / locations

## Scoring Threshold

If after enrichment you cannot find ANY contact information (not even a website), deprioritize the lead or mark as low quality (skip).