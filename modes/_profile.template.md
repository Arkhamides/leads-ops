# _profile.md — Your ICP Customisation Layer
# Copy this file to _profile.md to get started.
# This file is YOURS. It will never be overwritten by system updates.
# Edit freely. Store all personal scoring preferences and ICP details here.

## ICP Summary

**Product:** [What you sell — one sentence]
**Target customer:** [Who buys it — one sentence]
**Main pain solved:** [Core problem you fix]
**Why now:** [Why is this a problem worth solving today]

## Scoring Adjustments

These override the default weights in `config/profile.yml` for edge cases.

### Positive signals that should INCREASE score
- Company just raised Series A or B → +0.3 on Block B
- Hiring aggressively (5+ open engineering roles) → +0.2 on Block B
- Just launched a new product (Show HN, Product Hunt) → +0.2 on Block B
- CTO or Founder is active on GitHub or HN → +0.2 on Block D

### Negative signals that should DECREASE score
- Competitor of your product → immediate SKIP
- Last funding round > 3 years ago → -0.3 on Block C
- Hiring freeze signals (recent layoffs, "team scaling back") → -0.3 on Block B
- Company has < 10 employees → -0.2 on Block C (too early)
- Company has > 500 employees → -0.2 on Block C (wrong motion)

## Archetypes

Define the types of companies that are your best customers. Use these in Block A scoring.

### Archetype 1: [Name, e.g. "High-Growth SaaS Startup"]
- Series A–B, 20–150 employees
- Technical co-founder, CTO is decision maker
- Fast-moving, budget for tools, pain with [X]
- Signal: hiring engineers, recently launched, HN presence

### Archetype 2: [Name, e.g. "AI-Native Company"]
- ...

### Archetype 3: [Name]
- ...

## Outreach Style Notes

What makes your outreach work:
- [e.g., "Lead with the pain, not the product"]
- [e.g., "Reference their specific stack or recent launch"]
- [e.g., "Keep it under 100 words — busy CTOs don't read long emails"]

What to avoid:
- [e.g., "Never mention pricing in first touch"]
- [e.g., "Don't cold call — email only"]

## Lessons Learned

Update this section after each outreach cycle. What worked? What didn't?

- [Date]: [Insight]
- [Date]: [Insight]
