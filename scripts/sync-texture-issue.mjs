#!/usr/bin/env node
// Syncs the texture tracking state with the files on this branch.
//
// - Reads the canonical checklist `docs/textures-catalogue.md`.
// - Checks every listed PNG in `public/assets/textures/` (PNG signature and
//   128x128 px dimensions), which is the only source of truth for "done".
// - Rewrites the catalogue checkboxes and the progress table to match.
// - Regenerates the body of the tracking issue (#27): progress table plus one
//   table per category with a 64x64 preview next to every produced texture,
//   and the remaining items as a task list.
// - With `--issue`, pushes the generated body to the issue with `gh issue edit`.
//
// Usage: node scripts/sync-texture-issue.mjs [--check] [--issue]
//   --check  do not write anything, exit 1 if a file disagrees with its state
//   --issue  update the GitHub issue body from the generated markdown

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CATALOGUE_PATH = join(ROOT, 'docs', 'textures-catalogue.md')
const TEXTURES_DIR = join(ROOT, 'public', 'assets', 'textures')
const ISSUE_NUMBER = 27
const REPO = 'Steellgold/pixel-siege'
const BRANCH = 'agent/chore/textures-catalogue'
const RAW_BASE = `https://raw.githubusercontent.com/${REPO}/${BRANCH}/public/assets/textures/`
const TECHNICAL_MAPS = 'TECHNICAL MAPS'
const BODY_PATH = '/tmp/texture-issue-27.md'
const BODY_LIMIT = 62000 // GitHub caps issue bodies at 65536 characters

const CHECKBOX = /^- \[( |x)\] (.+?) — `([^`]+)`$/

const checkMode = process.argv.includes('--check')
const pushIssue = process.argv.includes('--issue')

function fail(message) {
  console.error(`sync-texture-issue: ${message}`)
  process.exit(1)
}

function readPng(path) {
  if (!existsSync(path)) return null
  const buffer = readFileSync(path)
  const signature = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ])
  if (buffer.length < 24 || !buffer.subarray(0, 8).equals(signature)) {
    return { valid: false, reason: 'not a PNG file' }
  }
  const width = buffer.readUInt32BE(16)
  const height = buffer.readUInt32BE(20)
  if (width !== 128 || height !== 128) {
    return { valid: false, reason: `${width}x${height} instead of 128x128` }
  }
  return { valid: true }
}

function parseCatalogue(text) {
  const lines = text.split('\n')
  const categories = []
  let current = null
  for (const line of lines) {
    const heading = /^## (.+)$/.exec(line)
    if (heading) {
      const name = heading[1]
      current =
        name === 'Progress' || name === 'Production notes'
          ? null
          : { name, items: [] }
      if (current) categories.push(current)
      continue
    }
    const item = CHECKBOX.exec(line)
    if (item && current) {
      const [, mark, label, path] = item
      const directory = path.includes('/')
        ? path.slice(0, path.indexOf('/'))
        : ''
      const existing = current.items.length
        ? current.items[0].directory
        : directory
      if (existing !== directory) {
        fail(
          `mixed directories in ${current.name}: ${existing} and ${directory}`,
        )
      }
      current.items.push({ mark, label, path, directory })
    }
  }
  return categories
}

function statusOf(item) {
  const png = readPng(join(TEXTURES_DIR, item.path))
  if (!png) return { done: false, problem: null }
  if (!png.valid) return { done: false, problem: png.reason }
  return { done: true, problem: null }
}

function pad(value, width) {
  return String(value).padEnd(width, ' ')
}

function progressTable(categories) {
  const rows = [['Category', 'Done', 'Total']]
  for (const category of categories) {
    rows.push([category.name, category.done, category.items.length])
  }
  const widths = [0, 1, 2].map((i) =>
    Math.max(...rows.map((r) => String(r[i]).length)),
  )
  const format = (cells) =>
    `| ${cells.map((cell, i) => pad(cell, widths[i])).join(' | ')} |`
  return [
    format(rows[0]),
    `| ${widths.map((w) => '-'.repeat(w)).join(' | ')} |`,
    ...rows.slice(1).map(format),
  ].join('\n')
}

function rewriteCatalogue(text, categories) {
  const lines = text.split('\n')
  const items = new Map()
  for (const category of categories) {
    for (const item of category.items) items.set(item.path, item.done)
  }
  const output = lines.map((line) => {
    const match = CHECKBOX.exec(line)
    if (!match) return line
    const [, , label, path] = match
    const done = items.get(path)
    if (done === undefined) return line
    return `- [${done ? 'x' : ' '}] ${label} — \`${path}\``
  })
  const table = progressTable(categories)
  const start = output.indexOf('## Progress')
  if (start === -1) fail('no "## Progress" section in the catalogue')
  let index = start + 1
  while (index < output.length && output[index].trim() === '') index += 1
  if (!output[index] || !output[index].startsWith('|')) {
    fail('no progress table under "## Progress"')
  }
  let end = index
  while (end < output.length && output[end].startsWith('|')) end += 1
  output.splice(index, end - index, ...table.split('\n'))
  return output.join('\n')
}

function nextItem(categories) {
  for (const category of categories) {
    for (const item of category.items) {
      if (!item.done) return item
    }
  }
  return null
}

function issueBody(categories) {
  const done = categories.reduce((sum, c) => sum + c.done, 0)
  const total = categories.reduce((sum, c) => sum + c.items.length, 0)
  const technical = categories.find((c) => c.name === TECHNICAL_MAPS)
  const technicalTotal = technical ? technical.items.length : 0
  const technicalDone = technical ? technical.done : 0
  const next = nextItem(categories)
  const completed = categories
    .filter((c) => c.items.length > 0 && c.done === c.items.length)
    .map((c) => `${c.name} ${c.done}/${c.items.length}`)
    .join(', ')
  const lines = []

  lines.push(
    '> **Active tracking list.** This body is generated by `npm run textures:issue`',
    '> from `docs/textures-catalogue.md` and the PNG files pushed on',
    `> \`${BRANCH}\`; do not edit it by hand. An item is marked done only when`,
    '> its verified 128×128 px PNG exists on the branch. Production rules:',
    '> `docs/texture-production-rules.md`.',
    `> **${done - technicalDone} / ${total - technicalTotal} textures produced**` +
      (completed ? ` (${completed})` : '') +
      `; technical maps: ${technicalDone} / ${technicalTotal}` +
      (next ? `; next: ${next.label}` : '; catalogue complete') +
      '.',
    '',
  )

  lines.push(
    '## Context',
    '',
    'The project owner supplied the production catalogue for the whole texture set:',
    '',
    '- art direction: **Pixelated Military Realism**',
    '- resolution: **128×128 px**, format **PNG**',
    `- **${total}** catalogue entries in ${categories.length} categories`,
    '- target directory: `public/assets/textures/`, one sub-directory per category',
    '',
    '## Rules',
    '',
    '1. Follow `docs/texture-production-rules.md`: Blockbench-native production, one texture at a time, 128×128 px PNG, seamless for repeating materials.',
    '2. A texture is done only after its file exists at its target path and has been verified (resolution, format, readability).',
    '3. Variants listed separately are distinct textures. Produce them in category order.',
    '4. Technical maps are produced only if the rendering pipeline supports them and they bring a real benefit.',
    '',
    '## Progress',
    '',
    progressTable(categories.map((c) => ({ ...c, done: c.done }))),
    '',
  )

  for (const category of categories) {
    const dir = category.items.length ? category.items[0].directory : ''
    lines.push(
      `## ${category.name} — ${category.done} / ${category.items.length}` +
        (dir ? ` · \`public/assets/textures/${dir}/\`` : ''),
      '',
    )
    const produced = category.items.filter((item) => item.done)
    const remaining = category.items.filter((item) => !item.done)
    if (produced.length) {
      lines.push('| Preview | Texture |', '| --- | --- |')
      for (const item of produced) {
        lines.push(
          `| <img src="${RAW_BASE}${item.path}" width="64"> | ${item.label} |`,
        )
      }
      lines.push('')
    }
    if (remaining.length) {
      lines.push(`To do (${remaining.length}):`, '')
      for (const item of remaining) lines.push(`- [ ] ${item.label}`)
      lines.push('')
    }
  }

  return (
    lines
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trimEnd() + '\n'
  )
}

const original = readFileSync(CATALOGUE_PATH, 'utf8')
const categories = parseCatalogue(original)
if (!categories.length) fail('no catalogue items found')

const problems = []
for (const category of categories) {
  category.done = 0
  for (const item of category.items) {
    const status = statusOf(item)
    item.done = status.done
    if (status.problem) problems.push(`${item.path}: ${status.problem}`)
    if (item.done) category.done += 1
  }
}

for (const problem of problems) {
  console.error(`sync-texture-issue: invalid texture file, ${problem}`)
}

const updated = rewriteCatalogue(original, categories)
const body = issueBody(categories)

if (body.length > BODY_LIMIT) {
  fail(`generated issue body is ${body.length} chars, limit ${BODY_LIMIT}`)
}

const done = categories.reduce((sum, c) => sum + c.done, 0)
const total = categories.reduce((sum, c) => sum + c.items.length, 0)
const next = nextItem(categories)

if (checkMode) {
  const catalogueDrift = updated !== original
  if (catalogueDrift || problems.length) {
    fail(
      'catalogue is out of sync with the texture files, run `npm run textures:issue`',
    )
  }
  console.log(
    `textures-in-sync: ${done}/${total}, next: ${next?.label ?? 'none'}`,
  )
  process.exit(0)
}

if (updated !== original) writeFileSync(CATALOGUE_PATH, updated)
writeFileSync(BODY_PATH, body)

if (pushIssue) {
  try {
    execFileSync(
      'gh',
      [
        'issue',
        'edit',
        String(ISSUE_NUMBER),
        '-R',
        REPO,
        '--body-file',
        BODY_PATH,
      ],
      { cwd: ROOT, stdio: 'inherit' },
    )
  } catch (error) {
    fail(
      `gh issue edit failed (${error.status ?? 'unknown'}); body kept at ${BODY_PATH}`,
    )
  }
}

console.log(
  `textures: ${done}/${total} done, ${total - done} remaining, ` +
    `next: ${next?.label ?? 'none'} (${next?.path ?? '-'})`,
)
console.log(
  `catalogue: ${updated === original ? 'unchanged' : 'updated'}; ` +
    `issue body: ${body.length} chars${pushIssue ? ', issue #27 updated' : `, written to ${BODY_PATH}`}`,
)
if (problems.length) fail(`${problems.length} texture files need attention`)
