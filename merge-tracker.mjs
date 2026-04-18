#!/usr/bin/env node
// merge-tracker.mjs — Merge batch/tracker-additions/*.tsv into data/leads.md
// Run after each batch of evaluations: node merge-tracker.mjs

import { readFile, writeFile, readdir, unlink } from 'fs/promises'
import { existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = __dirname
const TRACKER = join(ROOT, 'data/leads.md')
const TSV_DIR = join(ROOT, 'batch/tracker-additions')

const HEADER = `# Leads Tracker

| # | Date | Company | ICP Fit | Score | Status | Outreach | Report | Notes |
|---|------|---------|---------|-------|--------|----------|--------|-------|`

async function readTracker() {
  if (!existsSync(TRACKER)) return { header: HEADER, rows: [] }
  const content = await readFile(TRACKER, 'utf8')
  const lines = content.split('\n')
  // Find the table rows (lines starting with |, skip header and divider)
  const rows = []
  let inTable = false
  for (const line of lines) {
    if (line.startsWith('| #') || line.startsWith('|---|')) {
      inTable = true
      continue
    }
    if (inTable && line.startsWith('|')) {
      rows.push(line)
    }
  }
  return { header: HEADER, rows }
}

function parseRow(line) {
  const cells = line.split('|').map(c => c.trim()).filter((_, i) => i > 0 && i < 10)
  return {
    num: cells[0],
    date: cells[1],
    company: cells[2],
    icp_fit: cells[3],
    score: cells[4],
    status: cells[5],
    outreach: cells[6],
    report: cells[7],
    notes: cells[8]
  }
}

function rowKey(company, report) {
  // Unique key: company name + report number
  const companyNorm = company.toLowerCase().replace(/[^a-z0-9]/g, '')
  const numMatch = report?.match(/\[(\d+)\]/)
  return `${companyNorm}-${numMatch ? numMatch[1] : ''}`
}

async function readTSVAdditions() {
  if (!existsSync(TSV_DIR)) return []
  const files = (await readdir(TSV_DIR)).filter(f => f.endsWith('.tsv')).sort()
  const additions = []
  for (const file of files) {
    const content = await readFile(join(TSV_DIR, file), 'utf8')
    const line = content.trim()
    if (!line) continue
    const cols = line.split('\t')
    if (cols.length < 9) {
      process.stderr.write(`  Skipping malformed TSV: ${file} (${cols.length} columns)\n`)
      continue
    }
    additions.push({ file, cols })
  }
  return additions
}

function formatRow(cols) {
  const [num, date, company, icp_fit, score, status, outreach, report, notes] = cols
  return `| ${num} | ${date} | ${company} | ${icp_fit} | ${score} | ${status} | ${outreach} | ${report} | ${notes} |`
}

async function main() {
  const additions = await readTSVAdditions()

  if (additions.length === 0) {
    console.log(JSON.stringify({ status: 'nothing-to-merge', message: 'No TSV files found in batch/tracker-additions/' }))
    return
  }

  const { header, rows } = await readTracker()

  // Build existing lookup by key
  const existingByKey = new Map()
  const existingByCompany = new Map()
  for (const row of rows) {
    const parsed = parseRow(row)
    const key = rowKey(parsed.company, parsed.report)
    existingByKey.set(key, parsed)
    existingByCompany.set(parsed.company.toLowerCase().replace(/[^a-z0-9]/g, ''), parsed)
  }

  const merged = []
  const added = []
  const skipped = []

  for (const { file, cols } of additions) {
    const [num, date, company, icp_fit, score, status, outreach, report, notes] = cols
    const companyNorm = company.toLowerCase().replace(/[^a-z0-9]/g, '')
    const key = rowKey(company, report)

    if (existingByKey.has(key) || existingByCompany.has(companyNorm)) {
      skipped.push({ file, company, reason: 'already exists' })
      continue
    }

    merged.push(formatRow(cols))
    added.push({ file, company })
  }

  // Combine existing rows + new rows (new ones at top, after header)
  const allRows = [...merged, ...rows]

  // Write tracker
  const content = header + '\n' + allRows.join('\n') + '\n'
  await writeFile(TRACKER, content, 'utf8')

  // Delete processed TSV files
  for (const { file } of additions) {
    await unlink(join(TSV_DIR, file)).catch(() => {})
  }

  console.log(JSON.stringify({
    status: 'ok',
    added: added.length,
    skipped: skipped.length,
    details: { added, skipped }
  }, null, 2))
}

main().catch(e => {
  console.error(JSON.stringify({ error: e.message }))
  process.exit(1)
})
