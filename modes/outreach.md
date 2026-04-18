# outreach.md — Outreach Drafting Mode

Generate personalised cold outreach for a prospect. Always stop before sending — the user reviews everything.

---

## Step 1 — Load Context

Read:
1. `config/profile.yml` — sender info, product, proof points, outreach prefs (tone, max words, CTA, avoid list)
2. `modes/_profile.md` — outreach style notes, lessons learned
3. The prospect's evaluation report in `reports/` (search by company name or slug)

If no evaluation report exists for this company:
> "I don't have an evaluation report for {company} yet. Run `/leads-ops evaluate {company}` first so I can personalise the outreach."

---

## Step 2 — Identify Personalisation Hooks

From the evaluation report, extract the strongest personalisation hooks:
- Recent funding round → reference their growth
- Recent product launch → reference their momentum
- HN post / Show HN → reference their public work
- Specific tech stack → reference stack fit
- Active hiring in relevant area → reference their scaling challenge

Pick the **single strongest hook** for the first touch. Don't stack multiple hooks — it reads as researched-to-death.

---

## Step 3 — Draft First Touch

**Rules (from `config/profile.yml` outreach.avoid plus these defaults):**
- Max words: respect `outreach.max_words` (default 120)
- Tone: match `outreach.tone`
- No generic openers ("Hope this finds you well", "My name is X and I work at Y")
- Lead with THEIR situation, not your product
- One clear CTA — match `outreach.cta`
- No feature lists
- No exclamation marks
- No em dashes

**Structure:**
1. **Hook** (1 sentence) — reference the specific signal you found
2. **Bridge** (1–2 sentences) — connect their situation to the pain you solve
3. **Proof** (1 sentence) — one concrete result from `product.proof_points`
4. **CTA** (1 sentence) — low-friction ask, match `outreach.cta`

**Example structure:**
> Saw you just raised your Series A and are scaling the engineering team — congrats.
>
> Companies at that stage often hit [pain] as the team grows past 20. We helped [similar company] cut [X] by [Y%] in [timeframe].
>
> Worth a 15-minute call to see if it's relevant?

---

## Step 4 — Draft Follow-up Sequence

### Follow-up 1 (send 3–5 days after no reply)
- Different angle — highlight a different pain point or proof point
- Even shorter (2–3 sentences max)
- Don't re-explain the product
- CTA: softer than first touch ("any thoughts?" or "happy to share more")

### Follow-up 2 — Breakup (send 5–7 days after FU1 with no reply)
- 2 sentences max
- Zero pressure: leave the door open
- Example: "Figured the timing might not be right. If [pain] becomes a priority, I'm here."
- No product mention — just close the loop gracefully

---

## Step 5 — Generate Subject Lines

Provide 3 subject line options, ordered by recommended:
1. **Specific** — references their company or recent event
2. **Pain-forward** — leads with the problem
3. **Curiosity** — intriguing but not clickbait

Subject line rules:
- < 8 words
- No "Quick question" (overused)
- No all-caps
- No emoji unless their brand uses it

---

## Step 6 — STOP AND SHOW

**NEVER send.** Always output the full draft for user review:

```
## Outreach Draft — {Company Name}

**To:** {name}, {role} <{email or "TBD — email not found"}>
**Score:** {X.X}/5 | **Primary hook:** {signal used}

---

### First Touch

**Subject (recommended):** {subject 1}
**Alt subjects:** {subject 2} | {subject 3}

{email body}

---

### Follow-up 1 (send day 4 if no reply)

**Subject:** Re: [same thread]

{FU1 body}

---

### Follow-up 2 — Breakup (send day 9 if no reply)

**Subject:** Re: [same thread]

{FU2 body}

---

Review and send when ready. Update status to `Outreach Sent` in `data/leads.md` after sending.
```

---

## If Email Not Found

If no email was found during evaluation:
> "I couldn't find a verified email for {name} at {company}. Options:
> 1. Try pattern: `{firstname}@{domain}` (confidence: medium)
> 2. Use LinkedIn InMail instead
> 3. Find them via Hunter.io free tier (25/month)
>
> Want me to draft a LinkedIn message instead?"

If drafting LinkedIn message: keep it under 300 characters for a connection request note, or under 1000 for an InMail. Same personalisation rules apply.
