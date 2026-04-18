#!/usr/bin/env node
// scan.mjs — Zero-cost prospect discovery from free public sources
// Sources:
//   - HN Algolia API       (free, no auth)
//   - Y Combinator API     (free, no auth — api.ycombinator.com/v0.1/companies)
//   - Product Hunt         (leaderboard pages — fetch, no auth)
// Usage: node scan.mjs [--dry-run]

import { readFile, appendFile } from 'fs/promises'
import { existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import yaml from 'js-yaml'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = __dirname
const DRY_RUN = process.argv.includes('--dry-run')

async function readYaml(relPath) {
  const content = await readFile(join(ROOT, relPath), 'utf8')
  return yaml.load(content)
}

async function fetchJSON(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'leads-ops/1.0' }
  })
  if (!res.ok) throw new Error(`HTTP ${res.status} — ${url}`)
  return res.json()
}

async function fetchHTML(url) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9'
    }
  })
  if (!res.ok) throw new Error(`HTTP ${res.status} — ${url}`)
  return res.text()
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms))
}

// ── Dedup history ─────────────────────────────────────────────────────────────

async function loadHistory() {
  const path = join(ROOT, 'data/scan-history.tsv')
  if (!existsSync(path)) return new Set()
  const content = await readFile(path, 'utf8')
  return new Set(content.split('\n').map(l => l.split('\t')[0]).filter(s => s && !s.startsWith('#')))
}

async function saveHistory(entries) {
  if (DRY_RUN || entries.length === 0) return
  const path = join(ROOT, 'data/scan-history.tsv')
  const today = new Date().toISOString().slice(0, 10)
  const lines = entries
    .map(e => `${e.id}\t${e.source}\t${e.title.replace(/\t/g, ' ').slice(0, 100)}\t${today}`)
    .join('\n') + '\n'
  await appendFile(path, lines)
}

function matchesKeywords(text, keywords) {
  if (!keywords || keywords.length === 0) return true
  const lower = text.toLowerCase()
  return keywords.some(kw => lower.includes(kw.toLowerCase()))
}

// ── Source 1: HN Who's Hiring ─────────────────────────────────────────────────

async function getLatestHiringThread() {
  const data = await fetchJSON(
    'https://hn.algolia.com/api/v1/search?query=Ask+HN%3A+Who+is+hiring&tags=ask_hn&hitsPerPage=5'
  )
  return data.hits.find(h => /who is hiring/i.test(h.title)) || data.hits[0]
}

async function searchHNHiringComments(storyId, keywords) {
  const results = []
  for (const kw of keywords) {
    await sleep(250)
    try {
      const data = await fetchJSON(
        `https://hn.algolia.com/api/v1/search?tags=comment,story_${storyId}&query=${encodeURIComponent(kw)}&hitsPerPage=15`
      )
      results.push(...(data.hits || []))
    } catch (e) {
      process.stderr.write(`  HN keyword "${kw}": ${e.message}\n`)
    }
  }
  const seen = new Set()
  return results.filter(h => { if (seen.has(h.objectID)) return false; seen.add(h.objectID); return true })
}

async function searchShowHN(keywords, daysBack = 90) {
  const cutoff = Math.floor(Date.now() / 1000) - daysBack * 86400
  const results = []
  for (const kw of keywords) {
    await sleep(250)
    try {
      const data = await fetchJSON(
        `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(kw)}&tags=show_hn&hitsPerPage=10&numericFilters=created_at_i>${cutoff}`
      )
      results.push(...(data.hits || []))
    } catch (e) {
      process.stderr.write(`  Show HN keyword "${kw}": ${e.message}\n`)
    }
  }
  const seen = new Set()
  return results.filter(h => { if (seen.has(h.objectID)) return false; seen.add(h.objectID); return true })
}

function extractCompanyFromHNHiring(commentText) {
  if (!commentText) return null
  const firstLine = commentText.split('\n')[0].replace(/<[^>]+>/g, '').trim()
  const parts = firstLine.split('|')
  if (parts.length >= 2) return parts[0].trim()
  const match = firstLine.match(/^([A-Za-z0-9][A-Za-z0-9\s\.\-]{1,40}?)(?:\s*[\|—–-]|\s+is\s+hiring|\s+\()/i)
  return match ? match[1].trim() : null
}

function extractURLFromHNComment(text) {
  if (!text) return null
  const match = text.match(/https?:\/\/(?!news\.ycombinator)[^\s"<>)]+/)
  return match ? match[0] : null
}

// ── Source 2: Y Combinator API (free, no auth) ───────────────────────────────

async function searchYC(batches, filterIndustries, isHiring) {
  const results = []
  for (const batch of batches) {
    let page = 1
    let totalPages = 1
    process.stderr.write(`  YC batch ${batch}...\n`)
    while (page <= totalPages && page <= 5) {
      await sleep(400)
      try {
        const params = new URLSearchParams({ batch, count: '20', page: String(page) })
        const data = await fetchJSON(`https://api.ycombinator.com/v0.1/companies?${params}`)
        totalPages = data.totalPages || 1

        for (const c of (data.companies || [])) {
          // isHiring filter via badges
          if (isHiring && !c.badges?.includes('isHiring')) continue

          // industry keyword filter
          if (filterIndustries.length > 0) {
            const companyText = [
              ...(c.industries || []),
              ...(c.tags || []),
              c.oneLiner || '',
              c.longDescription || ''
            ].join(' ')
            if (!matchesKeywords(companyText, filterIndustries)) continue
          }

          results.push({
            id: `yc-${c.id}`,
            source: 'yc',
            company: c.name,
            title: `${c.name} (YC ${c.batch}) — ${c.oneLiner}`,
            url: c.website || c.url,
            raw: [
              c.name,
              c.oneLiner,
              `Batch: ${c.batch}`,
              `Team: ${c.teamSize}`,
              c.industries?.join(', '),
              c.badges?.includes('isHiring') ? 'HIRING' : ''
            ].filter(Boolean).join(' | '),
            date: new Date().toISOString().slice(0, 10)
          })
        }
        page++
      } catch (e) {
        process.stderr.write(`  YC batch ${batch} page ${page}: ${e.message}\n`)
        break
      }
    }
  }
  return results
}

// ── Source 3: Product Hunt (GraphQL API — free token required) ───────────────
// Product Hunt leaderboard pages are Cloudflare-blocked for direct fetch.
// Their GraphQL API works with a free developer token:
//   1. Go to https://api.producthunt.com/v2/oauth/applications
//   2. Create an app (name it anything), copy the Developer Token
//   3. Add to portals.yml: sources.producthunt.api_token: "YOUR_TOKEN"
// Takes ~2 minutes. No payment required.

async function searchProductHunt(apiToken, daysBack = 7, keywords) {
  const results = []
  const today = new Date().toISOString().slice(0, 10)
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - daysBack)
  const postedAfter = cutoff.toISOString()

  const query = `{
    posts(order: VOTES, first: 50, postedAfter: "${postedAfter}") {
      edges {
        node {
          id
          name
          tagline
          slug
          website
          votesCount
          createdAt
          topics { name }
        }
      }
    }
  }`

  try {
    const res = await fetch('https://api.producthunt.com/v2/api/graphql', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ query })
    })

    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    const edges = data?.data?.posts?.edges || []
    process.stderr.write(`  Product Hunt: ${edges.length} posts in last ${daysBack} days\n`)

    for (const { node: p } of edges) {
      const text = `${p.name || ''} ${p.tagline || ''} ${(p.topics || []).map(t => t.name).join(' ')}`
      if (keywords.length > 0 && !matchesKeywords(text, keywords)) continue

      results.push({
        id: `ph-${p.id}`,
        source: 'producthunt',
        company: p.name || '',
        title: `${p.name} — ${p.tagline}`,
        url: p.website || `https://www.producthunt.com/posts/${p.slug}`,
        raw: [
          p.name,
          p.tagline,
          `${p.votesCount} votes`,
          p.topics?.map(t => t.name).join(', ')
        ].filter(Boolean).join(' | '),
        date: today
      })
    }
  } catch (e) {
    process.stderr.write(`  Product Hunt error: ${e.message}\n`)
  }

  return results
}

// ── Source 4: RSS feeds — free web crawl, no auth ────────────────────────────
// Fetches RSS/Atom feeds from tech news sites and filters by ICP keywords.
// Each feed = one HTTP request. No API key, no rate limits, no cost.
// Good feeds: TechCrunch, VentureBeat, SaaStr, The Batch (news from AI world), etc.

function parseRSSItems(xml) {
  const items = []
  const itemRegex = /<item>([\s\S]*?)<\/item>/g
  let m
  while ((m = itemRegex.exec(xml)) !== null) {
    const block = m[1]
    const get = (tag) => {
      const r = block.match(new RegExp(`<${tag}[^>]*>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?<\\/${tag}>`, 'i'))
      return r ? r[1].replace(/<[^>]+>/g, '').trim() : null
    }
    const title = get('title')
    const link = get('link') || block.match(/<guid[^>]*>(https?:\/\/[^<]+)<\/guid>/i)?.[1]?.trim()
    const description = get('description')?.slice(0, 300) || null
    const pubDate = get('pubDate') || get('dc:date') || null

    if (title && link) items.push({ title, link, description, pubDate })
  }
  return items
}

function parseDate(str) {
  if (!str) return null
  try { return new Date(str) } catch { return null }
}

async function crawlRSSFeeds(feeds, keywords, daysBack = 14) {
  const results = []
  const today = new Date().toISOString().slice(0, 10)
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - daysBack)

  for (const feed of feeds) {
    if (!feed.url) continue
    await sleep(500)
    try {
      const res = await fetch(feed.url, {
        headers: { 'User-Agent': 'leads-ops/1.0 (RSS reader)' }
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const xml = await res.text()
      const items = parseRSSItems(xml)

      let added = 0
      for (const item of items) {
        // Date filter
        const pub = parseDate(item.pubDate)
        if (pub && pub < cutoff) continue

        // Keyword filter
        const text = `${item.title} ${item.description || ''}`
        if (keywords.length > 0 && !matchesKeywords(text, keywords)) continue

        const urlKey = item.link.replace(/https?:\/\//, '').replace(/[^a-z0-9]/gi, '-').slice(0, 60)
        results.push({
          id: `rss-${urlKey}`,
          source: `rss:${feed.name || new URL(feed.url).hostname}`,
          company: item.title, // Claude extracts company name during evaluate
          title: item.title,
          url: item.link,
          raw: `${item.title} — ${item.description || ''}`,
          date: today
        })
        added++
      }
      process.stderr.write(`  ${feed.name || feed.url}: ${added} matching items\n`)
    } catch (e) {
      process.stderr.write(`  RSS ${feed.name || feed.url}: ${e.message}\n`)
    }
  }
  return results
}

// ── Source 5: Serper — Google search (2,500 free queries/month) ──────────────
// Sign up at serper.dev — free, no credit card required.
// Each configured query costs 1 credit. Returns Google organic results as JSON.

async function searchSerper(apiKey, queries, resultsPerQuery = 10) {
  const results = []
  const today = new Date().toISOString().slice(0, 10)

  for (const q of queries) {
    await sleep(600)
    try {
      const res = await fetch('https://google.serper.dev/search', {
        method: 'POST',
        headers: {
          'X-API-KEY': apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ q, num: resultsPerQuery })
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      const organic = data.organic || []
      process.stderr.write(`  "${q}": ${organic.length} results\n`)

      for (const item of organic) {
        // Derive a stable ID from the URL
        const urlKey = item.link.replace(/https?:\/\//, '').replace(/[^a-z0-9]/gi, '-').slice(0, 60)
        const id = `serper-${urlKey}`

        // Best-effort company name: first part of title before dash/pipe/comma
        const companyMatch = item.title?.match(/^([^|\-–—,]+)/)
        const company = companyMatch ? companyMatch[1].trim() : item.title || item.link

        results.push({
          id,
          source: 'serper',
          company,
          title: item.title || '',
          url: item.link,
          raw: `${item.title} — ${item.snippet || ''}`,
          query: q,
          date: today
        })
      }
    } catch (e) {
      process.stderr.write(`  Serper query "${q}": ${e.message}\n`)
    }
  }

  return results
}

// ── Direct URLs ───────────────────────────────────────────────────────────────

function collectDirectURLs(portals) {
  return (portals.direct_urls || [])
    .filter(Boolean)
    .map(url => ({
      id: `direct-${url}`,
      source: 'direct',
      company: url,
      title: url,
      url,
      raw: url,
      date: new Date().toISOString().slice(0, 10)
    }))
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  const portalsPath = join(ROOT, 'portals.yml')
  if (!existsSync(portalsPath)) {
    console.error(JSON.stringify({ error: 'portals.yml not found. Copy templates/portals.example.yml to portals.yml first.' }))
    process.exit(1)
  }

  const portals = await readYaml('portals.yml')
  const icpKeywords = portals.icp_keywords || []
  const history = await loadHistory()
  const results = []
  const today = new Date().toISOString().slice(0, 10)

  function dedup(entries) {
    return entries.filter(e => {
      if (history.has(e.id)) return false
      history.add(e.id) // prevent within-run duplicates too
      return true
    })
  }

  // ── RSS feeds ──────────────────────────────────────────────────────────────
  if (portals.sources?.rss?.enabled) {
    const cfg = portals.sources.rss
    const feeds = cfg.feeds || []
    const daysBack = cfg.days_back || 14
    process.stderr.write(`→ RSS feeds (${feeds.length} feeds, last ${daysBack} days)...\n`)
    try {
      const entries = await crawlRSSFeeds(feeds, icpKeywords, daysBack)
      const fresh = dedup(entries)
      process.stderr.write(`  ${fresh.length} new\n`)
      results.push(...fresh)
    } catch (e) {
      process.stderr.write(`  Error: ${e.message}\n`)
    }
  }

  // ── Serper LinkedIn ─────────────────────────────────────────────────────────
  if (portals.sources?.serper_linkedin?.enabled) {
    const cfg = portals.sources.serper_linkedin
    const apiKey = cfg.api_key || portals.sources?.serper?.api_key || process.env.SERPER_API_KEY
    if (!apiKey) {
      process.stderr.write('→ Serper (LinkedIn): SKIPPED (no api_key)\n')
    } else {
      const keywords = cfg.keywords || icpKeywords
      const queries = keywords.map(kw => `site:linkedin.com/company "${kw}"`)
      process.stderr.write(`→ Serper LinkedIn (${queries.length} queries)...\n`)
      try {
        const entries = await searchSerper(apiKey, queries, cfg.results_per_query || 10)
        // Tag these as LinkedIn source
        entries.forEach(e => { e.source = 'linkedin-serper' })
        const fresh = dedup(entries)
        process.stderr.write(`  ${fresh.length} new\n`)
        results.push(...fresh)
      } catch (e) {
        process.stderr.write(`  Error: ${e.message}\n`)
      }
    }
  }

  // ── HN Who's Hiring ────────────────────────────────────────────────────────
  if (portals.sources?.hackernews?.hiring?.enabled !== false) {
    process.stderr.write('→ HN Who\'s Hiring...\n')
    try {
      const thread = await getLatestHiringThread()
      if (thread) {
        process.stderr.write(`  Thread: "${thread.title}" (${thread.objectID})\n`)
        const comments = await searchHNHiringComments(thread.objectID, icpKeywords)
        const entries = comments.map(c => ({
          id: `hn-hiring-${c.objectID}`,
          source: 'hn-hiring',
          company: extractCompanyFromHNHiring(c.comment_text) || 'Unknown',
          title: extractCompanyFromHNHiring(c.comment_text) || c.comment_text?.slice(0, 80)?.replace(/\n/g, ' ') || '',
          url: extractURLFromHNComment(c.comment_text) || `https://news.ycombinator.com/item?id=${c.objectID}`,
          hn_url: `https://news.ycombinator.com/item?id=${c.objectID}`,
          raw: c.comment_text?.slice(0, 400)?.replace(/\n/g, ' ') || '',
          date: today
        }))
        const fresh = dedup(entries)
        process.stderr.write(`  ${fresh.length} new (${entries.length - fresh.length} already seen)\n`)
        results.push(...fresh)
      }
    } catch (e) {
      process.stderr.write(`  Error: ${e.message}\n`)
    }
  }

  // ── Show HN ────────────────────────────────────────────────────────────────
  if (portals.sources?.hackernews?.show_hn?.enabled) {
    const daysBack = portals.sources.hackernews.show_hn.days_back || 90
    process.stderr.write(`→ Show HN (last ${daysBack} days)...\n`)
    try {
      const hits = await searchShowHN(icpKeywords, daysBack)
      const entries = hits.map(h => {
        const titleMatch = h.title?.match(/^Show HN:\s+(.+?)(?:\s+[–—-]|\s+\(|$)/i)
        return {
          id: `hn-show-${h.objectID}`,
          source: 'hn-show',
          company: titleMatch ? titleMatch[1].trim() : h.title || '',
          title: h.title || '',
          url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
          hn_url: `https://news.ycombinator.com/item?id=${h.objectID}`,
          raw: h.title || '',
          date: today
        }
      })
      const fresh = dedup(entries)
      process.stderr.write(`  ${fresh.length} new\n`)
      results.push(...fresh)
    } catch (e) {
      process.stderr.write(`  Error: ${e.message}\n`)
    }
  }

  // ── Y Combinator ───────────────────────────────────────────────────────────
  if (portals.sources?.ycombinator?.enabled) {
    const cfg = portals.sources.ycombinator
    const batches = cfg.batches || ['W25']
    const filterIndustries = cfg.industries || icpKeywords
    const isHiring = cfg.is_hiring || false
    process.stderr.write(`→ YC (batches: ${batches.join(', ')}, isHiring: ${isHiring})...\n`)
    try {
      const entries = await searchYC(batches, filterIndustries, isHiring)
      const fresh = dedup(entries)
      process.stderr.write(`  ${fresh.length} new\n`)
      results.push(...fresh)
    } catch (e) {
      process.stderr.write(`  Error: ${e.message}\n`)
    }
  }

  // ── Product Hunt ───────────────────────────────────────────────────────────
  if (portals.sources?.producthunt?.enabled) {
    const cfg = portals.sources.producthunt
    const token = cfg.api_token || process.env.PH_API_TOKEN
    if (!token) {
      process.stderr.write('→ Product Hunt: SKIPPED (no api_token set)\n')
      process.stderr.write('  Setup (free, 2 min): https://api.producthunt.com/v2/oauth/applications\n')
      process.stderr.write('  Then add to portals.yml: sources.producthunt.api_token: "YOUR_TOKEN"\n')
    } else {
      const daysBack = cfg.days_back || 7
      process.stderr.write(`→ Product Hunt (last ${daysBack} days)...\n`)
      try {
        const entries = await searchProductHunt(token, daysBack, icpKeywords)
        const fresh = dedup(entries)
        process.stderr.write(`  ${fresh.length} new\n`)
        results.push(...fresh)
      } catch (e) {
        process.stderr.write(`  Error: ${e.message}\n`)
      }
    }
  }

  // ── Serper ─────────────────────────────────────────────────────────────────
  if (portals.sources?.serper?.enabled) {
    const cfg = portals.sources.serper
    const apiKey = cfg.api_key || process.env.SERPER_API_KEY
    if (!apiKey) {
      process.stderr.write('→ Serper: SKIPPED (no api_key set)\n')
      process.stderr.write('  Setup (free, 2 min): https://serper.dev — 2,500 free queries/month\n')
      process.stderr.write('  Then add to portals.yml: sources.serper.api_key: "YOUR_KEY"\n')
    } else {
      const queries = cfg.queries || []
      const resultsPerQuery = cfg.results_per_query || 10
      process.stderr.write(`→ Serper (${queries.length} queries × ${resultsPerQuery} results)...\n`)
      try {
        const entries = await searchSerper(apiKey, queries, resultsPerQuery)
        const fresh = dedup(entries)
        process.stderr.write(`  ${fresh.length} new\n`)
        results.push(...fresh)
      } catch (e) {
        process.stderr.write(`  Error: ${e.message}\n`)
      }
    }
  }

  // ── Direct URLs ────────────────────────────────────────────────────────────
  const direct = dedup(collectDirectURLs(portals))
  if (direct.length > 0) {
    process.stderr.write(`→ Direct URLs: ${direct.length}\n`)
    results.push(...direct)
  }

  // ── Save & output ──────────────────────────────────────────────────────────
  await saveHistory(results)
  console.log(JSON.stringify({ found: results.length, results }, null, 2))
}

main().catch(e => {
  console.error(JSON.stringify({ error: e.message, stack: e.stack }))
  process.exit(1)
})
