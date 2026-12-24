#!/usr/bin/env node
// Presents the weapon production tracking as a dashboard with previews, the
// same way `scripts/sync-environment-issue.ts` does for environment models.
//
// - Reads the canonical checklist `docs/weapons-catalogue.md`.
// - Checks the deliverables of every weapon in
//   `public/assets/models/weapons/` (GLB export, Blockbench source, texture
//   atlas) and `public/assets/textures/weapons/` (atlas PNG) plus its 256x256
//   px PNG preview in `public/assets/models/weapons/previews/`.
// - Rewrites the weapon completion marks and the progress table of the
//   catalogue to match the files and the checklist items.
// - Regenerates `public/assets/models/weapons/manifest.json` (generated
//   metadata consumed by the game and tooling).
// - Regenerates the body of the tracking issue (#105): a progress table, then
//   one block per catalogue section with its weapons listed in a table showing
//   the preview, the name and slug, the status, the role, the pull request and
//   the checklist progress, followed by the detailed checklist of each weapon
//   in a collapsible block.
// - With `--issue`, pushes the generated body to the issue with `gh issue
//   edit` and keeps the continuation comments in sync.
//
// A weapon is Done when every applicable checklist item is ticked and its
// verified deliverables exist; it is In progress as soon as one deliverable,
// one ticked item or an open pull request exists; it is To do otherwise.
//
// Usage: node scripts/sync-weapon-issue.ts [--check] [--issue] [--plan]
//   --check  do not write anything, exit 1 if a file disagrees with its state
//   --issue  update the GitHub issue body from the generated markdown
//   --plan   print the generated issue parts and their sizes, then exit

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Verdict on one deliverable file. */
type FileCheck = { valid: true } | { valid: false; reason: string }

interface IssueComment {
  id: number
  body?: string
}

interface ChecklistItem {
  mark: string
  text: string
}

interface Weapon {
  mark: string
  number: number
  label: string
  slug: string
  role: string
  pr: string
  /** The `Status:` line, then the computed state once analysed. */
  status: string | null
  items: ChecklistItem[]
  // Computed from the files and the checklist, after parsing.
  statusLine: string | null
  complete: boolean
  itemsDone: number
  itemsTotal: number
  hasPreview: boolean
}

interface Section {
  kind: 'section'
  code: string
  name: string
  weapons: Weapon[]
  complete: number
  itemsDone: number
  itemsTotal: number
}

interface TextBlock<Kind extends string> {
  kind: Kind
  lines: string[]
}

type Block =
  Section | TextBlock<'header'> | TextBlock<'static'> | TextBlock<'progress'>

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CATALOGUE_PATH = join(ROOT, 'docs', 'weapons-catalogue.md')
const MODELS_DIR = join(ROOT, 'public', 'assets', 'models', 'weapons')
const TEXTURES_DIR = join(ROOT, 'public', 'assets', 'textures', 'weapons')
const MANIFEST_PATH = join(MODELS_DIR, 'manifest.json')
const ISSUE_NUMBER = 105
const REPO = 'Royaume-Labs/pixel-siege'
// Previews are read from the shared weapons branch while its pull request is
// open, like the environment catalogue issue does, so the dashboard shows them
// before the merge.
const PREVIEW_REF = 'agent/feat/weapons'
const RAW_BASE =
  `https://raw.githubusercontent.com/${REPO}/${PREVIEW_REF}/` +
  'public/assets/models/weapons/previews/'
const BODY_PATH = `/tmp/weapon-issue-${ISSUE_NUMBER}.md`
const BODY_LIMIT = 62000 // GitHub caps issue bodies at 65536 characters
const PREVIEW_SIZE = 256
const TEXTURE_SIZE = 128

const WEAPON_CHECKBOX = /^- \[( |x)\] \*\*(\d+)\. (.+?)\*\* — `([^`]+)` — (.+)$/
const SECTION_HEADING = /^## ([A-Z])\. (.+)$/
const PROGRESS_HEADING = '## Progress'
const PART_MARKER = /<!-- weapons-catalogue-part:(\d+) -->/

const problems: string[] = []
const warnings: string[] = []
const checkMode = process.argv.includes('--check')
const pushIssue = process.argv.includes('--issue')

function fail(message: string): never {
  console.error(`sync-weapon-issue: ${message}`)
  process.exit(1)
}

function readGlb(path: string): FileCheck | null {
  if (!existsSync(path)) return null
  const buffer = readFileSync(path)
  if (buffer.length < 20) {
    return { valid: false, reason: 'truncated GLB file' }
  }
  if (buffer.readUInt32LE(0) !== 0x46546c67) {
    return { valid: false, reason: 'not a GLB file' }
  }
  const version = buffer.readUInt32LE(4)
  if (version !== 2) {
    return { valid: false, reason: `glTF version ${version} instead of 2` }
  }
  const declared = buffer.readUInt32LE(8)
  if (declared !== buffer.length) {
    return {
      valid: false,
      reason: `declared length ${declared} does not match file size ${buffer.length}`,
    }
  }
  const chunkLength = buffer.readUInt32LE(12)
  const chunkType = buffer.readUInt32LE(16)
  if (chunkType !== 0x4e4f534a) {
    return { valid: false, reason: 'first GLB chunk is not JSON' }
  }
  if (20 + chunkLength > buffer.length) {
    return { valid: false, reason: 'GLB JSON chunk is truncated' }
  }
  try {
    const json = JSON.parse(
      buffer.subarray(20, 20 + chunkLength).toString('utf8'),
    )
    if (!json || typeof json !== 'object' || !json.asset) {
      return { valid: false, reason: 'GLB JSON chunk has no asset block' }
    }
  } catch {
    return { valid: false, reason: 'GLB JSON chunk is not valid JSON' }
  }
  return { valid: true }
}

function readSource(path: string): FileCheck | null {
  if (!existsSync(path)) return null
  let parsed
  try {
    parsed = JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return { valid: false, reason: 'not valid JSON' }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { valid: false, reason: 'not a Blockbench project object' }
  }
  if (!parsed.meta || typeof parsed.meta !== 'object') {
    return { valid: false, reason: 'missing Blockbench meta block' }
  }
  return { valid: true }
}

function readPng(path: string, size: number): FileCheck | null {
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
  if (size && (width !== size || height !== size)) {
    return {
      valid: false,
      reason: `${width}x${height} instead of ${size}x${size}`,
    }
  }
  return { valid: true }
}

function parseCatalogue(text: string) {
  const lines = text.split('\n')
  const blocks: Block[] = []
  const header: TextBlock<'header'> = { kind: 'header', lines: [] }
  blocks.push(header)
  let current: Block = header
  let weapon: Weapon | null = null

  for (const line of lines) {
    const sectionMatch = SECTION_HEADING.exec(line)
    if (sectionMatch) {
      current = {
        kind: 'section',
        code: sectionMatch[1]!,
        name: sectionMatch[2]!.trim(),
        weapons: [],
        complete: 0,
        itemsDone: 0,
        itemsTotal: 0,
      }
      blocks.push(current)
      weapon = null
      continue
    }
    if (line === PROGRESS_HEADING) {
      current = { kind: 'progress', lines: [line] }
      blocks.push(current)
      weapon = null
      continue
    }
    if (line.startsWith('## ')) {
      current = { kind: 'static', lines: [line] }
      blocks.push(current)
      weapon = null
      continue
    }
    if (current.kind !== 'section') {
      current.lines.push(line)
      continue
    }
    const weaponMatch = WEAPON_CHECKBOX.exec(line)
    if (weaponMatch) {
      const [, mark, number, label, slug, role] = weaponMatch as string[] as [
        string,
        string,
        string,
        string,
        string,
        string,
      ]
      weapon = {
        mark,
        number: Number(number),
        label: label.trim(),
        slug,
        role: role.trim(),
        // Empty until the `PR:` line; a missing one is rejected below.
        pr: '',
        status: null,
        items: [],
        statusLine: null,
        complete: false,
        itemsDone: 0,
        itemsTotal: 0,
        hasPreview: false,
      }
      current.weapons.push(weapon)
      continue
    }
    if (line.startsWith('  - ') && weapon) {
      const body = line.slice(4)
      if (body.startsWith('PR: ')) {
        weapon.pr = body.slice(4).trim()
        continue
      }
      if (body.startsWith('Status: ')) {
        weapon.status = body.slice(8).trim()
        continue
      }
      const itemMatch = /^\[( |x)\] (.+)$/.exec(body)
      if (itemMatch) {
        weapon.items.push({
          mark: itemMatch[1]!,
          text: itemMatch[2]!.trim(),
        })
        continue
      }
    }
    if (line.trim() === '') continue
    fail(`unexpected line in section ${current.code}: ${line}`)
  }

  const sections = blocks.filter((block) => block.kind === 'section')
  if (!sections.length) fail('no weapon section found in the catalogue')
  const seen = new Set<string>()
  for (const section of sections) {
    if (!section.weapons.length) {
      fail(`section ${section.code} ${section.name} has no weapon`)
    }
    for (const weapon of section.weapons) {
      if (seen.has(weapon.slug)) fail(`duplicate slug: ${weapon.slug}`)
      seen.add(weapon.slug)
      if (!weapon.pr) fail(`${weapon.slug}: missing PR line`)
      if (!weapon.items.length) fail(`${weapon.slug}: no checklist item`)
    }
  }
  return { blocks, sections }
}

function deliverablesOf(weapon: Weapon) {
  const modelPath = join(MODELS_DIR, `${weapon.slug}.glb`)
  const sourcePath = join(MODELS_DIR, 'sources', `${weapon.slug}.bbmodel`)
  const texturePath = join(TEXTURES_DIR, weapon.slug, `${weapon.slug}.png`)
  const previewPath = join(MODELS_DIR, 'previews', `${weapon.slug}.png`)
  return {
    model: {
      relative: `public/assets/models/weapons/${weapon.slug}.glb`,
      status: readGlb(modelPath),
    },
    source: {
      relative: `public/assets/models/weapons/sources/${weapon.slug}.bbmodel`,
      status: readSource(sourcePath),
    },
    texture: {
      relative: `public/assets/textures/weapons/${weapon.slug}/${weapon.slug}.png`,
      status: readPng(texturePath, TEXTURE_SIZE),
    },
    preview: {
      relative: `public/assets/models/weapons/previews/${weapon.slug}.png`,
      status: readPng(previewPath, PREVIEW_SIZE),
    },
  }
}

function analyse(section: Section, weapon: Weapon) {
  const deliverables = deliverablesOf(weapon)
  const entries = Object.entries(deliverables)
  const present = entries.filter(([, entry]) => entry.status !== null)
  const invalid = entries.filter(
    ([, entry]) => entry.status && !entry.status.valid,
  )
  for (const [name, entry] of invalid) {
    problems.push(
      `${weapon.slug}: ${name} ${entry.relative}: ${(entry.status as { reason: string }).reason}`,
    )
  }
  const filesDone = present.length === entries.length && !invalid.length
  const applicable = weapon.items.filter((item) => !/^N\/A\b/.test(item.text))
  const ticked = applicable.filter((item) => item.mark === 'x')
  const complete = filesDone && ticked.length === applicable.length
  if (ticked.length === applicable.length && !filesDone) {
    const missing = entries
      .filter(([, entry]) => entry.status === null)
      .map(([name, entry]) => `${name} (${entry.relative})`)
    warnings.push(
      `${weapon.slug}: every checklist item is ticked but missing ${missing.join(', ')}`,
    )
  }
  const started = present.length > 0 || ticked.length > 0
  const status = complete ? 'done' : started ? 'in-progress' : 'todo'
  return {
    deliverables,
    complete,
    status,
    itemsDone: ticked.length,
    itemsTotal: applicable.length,
    hasPreview:
      deliverables.preview.status !== null &&
      deliverables.preview.status.valid === true,
  }
}

function pad(value: string | number, width: number) {
  return String(value).padEnd(width, ' ')
}

function percent(done: number, total: number) {
  if (!total) return '0.0%'
  return `${((done / total) * 100).toFixed(1)}%`
}

function sectionLabel(section: Section) {
  return `${section.code}. ${section.name}`
}

function progressTable(sections: Section[]) {
  const rows: (string | number)[][] = [
    ['Section', 'Done', 'Weapons', 'Checklist', 'Progress'],
  ]
  for (const section of sections) {
    rows.push([
      sectionLabel(section),
      `${section.complete}/${section.weapons.length}`,
      section.weapons.length,
      `${section.itemsDone} / ${section.itemsTotal}`,
      percent(section.complete, section.weapons.length),
    ])
  }
  const widths = [0, 1, 2, 3, 4].map((index) =>
    Math.max(...rows.map((row) => String(row[index]).length)),
  )
  const format = (cells: (string | number)[]) =>
    `| ${cells.map((cell, index) => pad(cell, widths[index]!)).join(' | ')} |`
  return [
    format(rows[0]!),
    `| ${widths.map((width) => '-'.repeat(width)).join(' | ')} |`,
    ...rows.slice(1).map(format),
  ].join('\n')
}

function shortPr(weapon: Weapon) {
  const pr = weapon.pr.trim()
  const numbered = /^#(\d+)\s*\(([^)]+)\)/.exec(pr)
  if (numbered) {
    return `[#${numbered[1]}](https://github.com/${REPO}/pull/${numbered[1]}) (${numbered[2]})`
  }
  const branch = /branch `([^`]+)`/.exec(pr)
  if (branch) return `WIP \`${branch[1]}\``
  if (pr === 'none yet') return '—'
  return pr.length > 40 ? `${pr.slice(0, 37)}...` : pr
}

function rewriteCatalogue(text: string, blocks: Block[]) {
  const sections = blocks.filter((block) => block.kind === 'section')
  const output: string[] = []
  for (const block of blocks) {
    if (block.kind === 'header' || block.kind === 'static') {
      output.push(...block.lines)
      continue
    }
    if (block.kind === 'progress') {
      output.push(
        PROGRESS_HEADING,
        '',
        ...progressTable(sections).split('\n'),
        '',
      )
      continue
    }
    output.push('', `## ${block.code}. ${block.name}`, '')
    for (const weapon of block.weapons) {
      output.push(
        `- [${weapon.complete ? 'x' : ' '}] **${weapon.number}. ${weapon.label}** — ` +
          `\`${weapon.slug}\` — ${weapon.role}`,
      )
      output.push(`  - PR: ${weapon.pr}`)
      if (weapon.statusLine) output.push(`  - Status: ${weapon.statusLine}`)
      for (const item of weapon.items) {
        output.push(`  - [${item.mark}] ${item.text}`)
      }
    }
    output.push('')
  }
  return `${output
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trimEnd()}\n`
}

function buildManifest(sections: Section[]) {
  const weapons: ({ status: string | null } & Record<string, unknown>)[] = []
  for (const section of sections) {
    for (const weapon of section.weapons) {
      weapons.push({
        number: weapon.number,
        name: weapon.label,
        slug: weapon.slug,
        section: section.code,
        role: weapon.role,
        status: weapon.status,
        model: `public/assets/models/weapons/${weapon.slug}.glb`,
        source: `public/assets/models/weapons/sources/${weapon.slug}.bbmodel`,
        textures: `public/assets/textures/weapons/${weapon.slug}/${weapon.slug}.png`,
        preview: `public/assets/models/weapons/previews/${weapon.slug}.png`,
        pullRequest: shortPr(weapon),
        checklist: { done: weapon.itemsDone, total: weapon.itemsTotal },
      })
    }
  }
  return `${JSON.stringify(
    {
      generatedBy: 'npm run weapons:issue',
      catalogue: 'docs/weapons-catalogue.md',
      total: weapons.length,
      completed: weapons.filter((weapon) => weapon.status === 'done').length,
      sections: sections.map((section) => ({
        code: section.code,
        name: section.name,
        complete: section.complete,
        weapons: section.weapons.length,
        checklist: {
          done: section.itemsDone,
          total: section.itemsTotal,
        },
      })),
      weapons,
    },
    null,
    2,
  )}\n`
}

function normalize(lines: string[]) {
  return (
    lines
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trimEnd() + '\n'
  )
}

function totals(sections: Section[]) {
  return {
    complete: sections.reduce((sum, section) => sum + section.complete, 0),
    weapons: sections.reduce((sum, section) => sum + section.weapons.length, 0),
    itemsDone: sections.reduce((sum, section) => sum + section.itemsDone, 0),
    itemsTotal: sections.reduce((sum, section) => sum + section.itemsTotal, 0),
  }
}

function nextWeapon(sections: Section[]) {
  for (const section of sections) {
    for (const weapon of section.weapons) {
      if (!weapon.complete) return weapon
    }
  }
  return null
}

function issuePreamble(sections: Section[]) {
  const { complete, weapons, itemsDone, itemsTotal } = totals(sections)
  const next = nextWeapon(sections)
  const lines: string[] = []

  lines.push(
    '> **Active tracking list.** This body is generated by `npm run weapons:issue`',
    '> from `docs/weapons-catalogue.md` and the verified files pushed on',
    `> \`${PREVIEW_REF}\`; do not edit it by hand. Every row lists the preview, the`,
    '> weapon name and slug, its status, its role, its pull request and its',
    '> checklist progress; the detailed checklist of each weapon sits in a',
    '> collapsible block below its table. A weapon is marked done only when its',
    '> verified `.glb` export, editable `.bbmodel` source, texture atlas and',
    '> 256×256 px PNG preview exist at the listed paths and every applicable',
    '> checklist item is ticked. Production rules: `docs/weapons-production-rules.md`.',
    `> **${complete} / ${weapons} weapons complete (${percent(complete, weapons)})**` +
      ` — ${itemsDone} / ${itemsTotal} checklist items ticked` +
      (next
        ? `; next: ${next.number}. ${next.label} (\`${next.slug}\`)`
        : '; arsenal complete') +
      '.',
    '',
  )
  return normalize(lines)
}

function statusLabel(weapon: Weapon) {
  if (weapon.status === 'done') return 'Done'
  if (weapon.status === 'in-progress') return 'In progress'
  return 'To do'
}

function sectionBlock(section: Section) {
  const lines = [
    `## ${section.code}. ${section.name} — ${section.complete} / ${section.weapons.length}` +
      ` · ${section.itemsDone} / ${section.itemsTotal} checklist items`,
    '',
    '| Preview | Weapon | Status | Role | PR | Checklist |',
    '| --- | --- | --- | --- | --- | --- |',
  ]
  for (const weapon of section.weapons) {
    const preview = weapon.hasPreview
      ? `<img src="${RAW_BASE}${weapon.slug}.png" width="128">`
      : '—'
    lines.push(
      `| ${preview} | **${weapon.number}. ${weapon.label}**<br>\`${weapon.slug}\` | ` +
        `${statusLabel(weapon)} | ${weapon.role} | ${shortPr(weapon)} | ` +
        `${weapon.itemsDone} / ${weapon.itemsTotal} |`,
    )
  }
  lines.push('')
  for (const weapon of section.weapons) {
    lines.push(
      '<details>',
      `<summary>${weapon.number}. ${weapon.label} — checklist ` +
        `${weapon.itemsDone} / ${weapon.itemsTotal}</summary>`,
      '',
      `- PR: ${weapon.pr}`,
    )
    if (weapon.statusLine) lines.push(`- Status: ${weapon.statusLine}`)
    lines.push('')
    for (const item of weapon.items) {
      lines.push(`- [${item.mark}] ${item.text}`)
    }
    lines.push('', '</details>', '')
  }
  return normalize(lines)
}

function partMarker(part: number) {
  return `<!-- weapons-catalogue-part:${part} -->`
}

// Splits the generated catalogue into the issue body plus continuation
// comments when the whole document would not fit in one GitHub body.
function issueParts(blocks: Block[], sections: Section[]) {
  const limit = BODY_LIMIT - 40
  const parts: string[] = []
  let current = issuePreamble(sections)
  const append = (block: string) => {
    if (current.length + block.length + 1 <= limit) {
      current += (current.endsWith('\n') ? '' : '\n') + block
      return
    }
    parts.push(current)
    current = block
  }
  for (const block of blocks) {
    if (block.kind === 'header') {
      continue
    } else if (block.kind === 'static') {
      append(normalize(block.lines))
    } else if (block.kind === 'progress') {
      append(
        normalize(['## Progress', '', ...progressTable(sections).split('\n')]),
      )
    } else {
      append(sectionBlock(block))
    }
  }
  parts.push(current)
  return parts.map((text, index) =>
    index === 0 ? text : `${partMarker(index + 1)}\n${text}`,
  )
}

const original = readFileSync(CATALOGUE_PATH, 'utf8')
const { blocks, sections } = parseCatalogue(original)

for (const section of sections) {
  section.complete = 0
  section.itemsDone = 0
  section.itemsTotal = 0
  for (const weapon of section.weapons) {
    const analysis = analyse(section, weapon)
    weapon.statusLine = weapon.status
    weapon.complete = analysis.complete
    weapon.status = analysis.status
    weapon.itemsDone = analysis.itemsDone
    weapon.itemsTotal = analysis.itemsTotal
    weapon.hasPreview = analysis.hasPreview
    if (analysis.complete) section.complete += 1
    section.itemsDone += analysis.itemsDone
    section.itemsTotal += analysis.itemsTotal
  }
}

for (const warning of warnings) {
  console.error(`sync-weapon-issue: warning: ${warning}`)
}
for (const problem of problems) {
  console.error(`sync-weapon-issue: ${problem}`)
}

const updated = rewriteCatalogue(original, blocks)
const manifest = buildManifest(sections)
const manifestOriginal = existsSync(MANIFEST_PATH)
  ? readFileSync(MANIFEST_PATH, 'utf8')
  : null
const parts = issueParts(blocks, sections)
const body = parts[0]!
for (const [index, part] of parts.entries()) {
  if (part.length > BODY_LIMIT) {
    fail(
      `generated issue part ${index + 1} is ${part.length} chars, limit ${BODY_LIMIT}`,
    )
  }
}

if (process.argv.includes('--plan')) {
  console.log(
    parts
      .map((part, index) => `part ${index + 1}: ${part.length} chars`)
      .join('\n'),
  )
  process.exit(0)
}

const { complete, weapons, itemsDone, itemsTotal } = totals(sections)
const next = nextWeapon(sections)

if (checkMode) {
  const catalogueDrift = updated !== original
  const manifestDrift = manifest !== manifestOriginal
  if (catalogueDrift || manifestDrift || problems.length) {
    fail(
      'catalogue or manifest is out of sync with the weapon files, run `npm run weapons:issue`',
    )
  }
  console.log(
    `weapons-in-sync: ${complete}/${weapons} complete, ` +
      `${itemsDone}/${itemsTotal} checklist items, ` +
      `next: ${next ? next.label : 'none'}`,
  )
  process.exit(0)
}

if (updated !== original || manifest !== manifestOriginal) {
  writeFileSync(CATALOGUE_PATH, updated)
  writeFileSync(MANIFEST_PATH, manifest)
}
writeFileSync(BODY_PATH, body)

function gh(args: string[]) {
  return execFileSync('gh', args, { cwd: ROOT, encoding: 'utf8' })
}

function pushParts(parts: string[]) {
  try {
    gh([
      'issue',
      'edit',
      String(ISSUE_NUMBER),
      '-R',
      REPO,
      '--body-file',
      BODY_PATH,
    ])
    // `--slurp` yields one array of comments per page.
    const pages: IssueComment[][] = JSON.parse(
      gh([
        'api',
        `repos/${REPO}/issues/${ISSUE_NUMBER}/comments?per_page=100`,
        '--paginate',
        '--slurp',
      ]) || '[]',
    )
    const existing = new Map<number, number>()
    for (const comment of pages.flat()) {
      const match = PART_MARKER.exec(comment.body ?? '')
      if (match) existing.set(Number(match[1]), comment.id)
    }
    for (let index = 1; index < parts.length; index += 1) {
      const number = index + 1
      const payload = join(
        dirname(BODY_PATH),
        `weapon-issue-${ISSUE_NUMBER}-part-${number}.json`,
      )
      writeFileSync(payload, JSON.stringify({ body: parts[index] }))
      if (existing.has(number)) {
        gh([
          'api',
          '-X',
          'PATCH',
          `repos/${REPO}/issues/comments/${existing.get(number)}`,
          '--input',
          payload,
        ])
      } else {
        gh([
          'api',
          '-X',
          'POST',
          `repos/${REPO}/issues/${ISSUE_NUMBER}/comments`,
          '--input',
          payload,
        ])
      }
    }
    for (const [number, id] of existing) {
      if (number >= parts.length) {
        gh(['api', '-X', 'DELETE', `repos/${REPO}/issues/comments/${id}`])
      }
    }
    return parts.length
  } catch (error) {
    fail(
      `gh issue edit failed (${(error as { status?: number }).status ?? 'unknown'}); body kept at ${BODY_PATH}`,
    )
  }
}

if (pushIssue) {
  const count = pushParts(parts)
  console.log(
    `issue #${ISSUE_NUMBER} updated (${count} part${count > 1 ? 's' : ''})`,
  )
}

console.log(
  `weapons: ${complete}/${weapons} complete, ${itemsDone}/${itemsTotal} checklist items, ` +
    `next: ${next ? next.label : 'none'} (${next ? next.slug : '-'})`,
)
console.log(
  `catalogue: ${updated === original ? 'unchanged' : 'updated'}; ` +
    `manifest: ${manifest === manifestOriginal ? 'unchanged' : 'updated'}; ` +
    `issue body: ${body.length} chars${pushIssue ? `, issue #${ISSUE_NUMBER} updated` : `, written to ${BODY_PATH}`}`,
)
if (problems.length) fail(`${problems.length} weapon files need attention`)
