#!/usr/bin/env node
// Syncs the environmental 3D model tracking state with the files on this
// branch.
//
// - Reads the canonical checklist `docs/environment-catalogue.md`.
// - Checks every listed model in `public/assets/models/environment/`: the GLB
//   export (magic, glTF version 2, declared length, JSON chunk), the editable
//   Blockbench source (`sources/<slug>.bbmodel`, valid JSON object with
//   Blockbench metadata) and the 256x256 px PNG preview in `previews/`, which
//   are the only source of truth for "done".
// - Rewrites the catalogue checkboxes and the progress table to match.
// - Regenerates `public/assets/models/environment/manifest.json` (generated
//   metadata consumed by the game and tooling).
// - Regenerates the body of the tracking issue (#111): progress table, then a
//   task list with one checkbox per subcategory (so GitHub reports the task
//   count on the issue and its pull requests), then one block per
//   category with its subcategories, every entry listed with its preview
//   (produced items only), its name, its status and its short use case.
// - With `--issue`, pushes the generated body to the issue with `gh issue
//   edit` and keeps the continuation comments in sync.
//
// Usage: node scripts/sync-environment-issue.ts [--check] [--issue] [--plan]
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

interface Item {
  mark: string
  label: string
  path: string
  directory: string
  file: string
  slug: string
  subcategory: string
  useCase: string
  /** Set from the files on disk, after parsing. */
  done: boolean
}

interface Category {
  code: string
  name: string
  directory: string | null
  items: Item[]
  /** Number of done items, set with `Item.done`. */
  done: number
}

interface Problem {
  path: string
  issues: string[]
}

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CATALOGUE_PATH = join(ROOT, 'docs', 'environment-catalogue.md')
const MODELS_DIR = join(ROOT, 'public', 'assets', 'models', 'environment')
const MANIFEST_PATH = join(MODELS_DIR, 'manifest.json')
const ISSUE_NUMBER = 111
const REPO = 'Royaume-Labs/pixel-siege'
// Previews are read from the production branch while the tracking PR is open,
// like the texture catalogue issue does, so the dashboard shows them before
// the merge.
const PREVIEW_REF = 'agent/feat/environment-production'
const RAW_BASE = `https://raw.githubusercontent.com/${REPO}/${PREVIEW_REF}/public/assets/models/environment/previews/`
const BODY_PATH = `/tmp/environment-issue-${ISSUE_NUMBER}.md`
// GitHub caps issue bodies at 65536 characters. The body carries the task
// list (the only place GitHub counts tasks), so the safety margin is kept
// small.
const BODY_LIMIT = 65000
const PREVIEW_SIZE = 256

const CHECKBOX = /^- \[( |x)\] (.+?) — `([^`]+)`(?: — (.+))?$/
const CATEGORY_HEADING = /^## (\d+)\. (.+)$/
const SUBCATEGORY_HEADING = /^### (.+)$/
const SKIPPED_HEADINGS = new Set(['Progress', 'Production notes'])

const missingUseCases: string[] = []
const problems: Problem[] = []
const checkMode = process.argv.includes('--check')
const pushIssue = process.argv.includes('--issue')

function fail(message: string): never {
  console.error(`sync-environment-issue: ${message}`)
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

function readPng(path: string): FileCheck | null {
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
  if (width !== PREVIEW_SIZE || height !== PREVIEW_SIZE) {
    return {
      valid: false,
      reason: `${width}x${height} instead of ${PREVIEW_SIZE}x${PREVIEW_SIZE}`,
    }
  }
  return { valid: true }
}

function parseCatalogue(text: string) {
  const lines = text.split('\n')
  const categories: Category[] = []
  const seenPaths = new Set<string>()
  const seenLabels = new Map<string, string>()
  let current: Category | null = null
  let subcategory = ''
  for (const line of lines) {
    const categoryMatch = CATEGORY_HEADING.exec(line)
    if (categoryMatch) {
      current = {
        code: categoryMatch[1]!,
        name: categoryMatch[2]!.trim(),
        directory: null,
        items: [],
        done: 0,
      }
      categories.push(current)
      subcategory = ''
      continue
    }
    const subcategoryMatch = SUBCATEGORY_HEADING.exec(line)
    if (subcategoryMatch) {
      if (current && !SKIPPED_HEADINGS.has(subcategoryMatch[1]!)) {
        subcategory = subcategoryMatch[1]!.trim()
      }
      continue
    }
    if (line.startsWith('## ')) {
      current = null
      subcategory = ''
      continue
    }
    const item = CHECKBOX.exec(line)
    if (item && current) {
      const [, mark, label, path, useCase] = item as string[] as [
        string,
        string,
        string,
        string,
        string?,
      ]
      if (!useCase || !useCase.trim()) missingUseCases.push(path)
      if (!path.endsWith('.glb')) {
        fail(`${path}: catalogue entries must point to a .glb file`)
      }
      const directory = path.includes('/')
        ? path.slice(0, path.indexOf('/'))
        : ''
      if (!directory.startsWith(`${current.code}-`)) {
        fail(
          `${path}: directory does not match category ${current.code} ${current.name}`,
        )
      }
      if (current.directory === null) current.directory = directory
      if (current.directory !== directory) {
        fail(
          `mixed directories in ${current.code} ${current.name}: ${current.directory} and ${directory}`,
        )
      }
      if (seenPaths.has(path)) fail(`duplicate catalogue path: ${path}`)
      seenPaths.add(path)
      const labelKey = label.trim().toLowerCase()
      if (seenLabels.has(labelKey)) {
        fail(
          `duplicate catalogue name: ${label} (${path} and ${seenLabels.get(labelKey)})`,
        )
      }
      seenLabels.set(labelKey, path)
      const file = path.slice(path.indexOf('/') + 1)
      current.items.push({
        mark,
        label,
        path,
        directory,
        file,
        slug: file.slice(0, -'.glb'.length),
        subcategory,
        useCase: useCase ? useCase.trim() : '',
        done: false,
      })
    }
  }
  for (const category of categories) {
    if (category.items.length === 0) {
      fail(`category ${category.code} ${category.name} has no entries`)
    }
  }
  return categories
}

function sourcePath(item: Item) {
  return `${item.directory}/sources/${item.slug}.bbmodel`
}

function previewPath(item: Item) {
  return `previews/${item.directory}/${item.slug}.png`
}

function statusOf(item: Item) {
  const model = readGlb(join(MODELS_DIR, item.path))
  const source = readSource(join(MODELS_DIR, sourcePath(item)))
  const preview = readPng(join(MODELS_DIR, previewPath(item)))
  const exists = Boolean(model || source || preview)
  const issues: string[] = []
  if (exists) {
    if (!model) issues.push(`missing model file ${item.path}`)
    else if (!model.valid) issues.push(`model ${item.path}: ${model.reason}`)
    if (!source) issues.push(`missing source ${sourcePath(item)}`)
    else if (!source.valid) {
      issues.push(`source ${sourcePath(item)}: ${source.reason}`)
    }
    if (!preview) issues.push(`missing preview ${previewPath(item)}`)
    else if (!preview.valid) {
      issues.push(`preview ${previewPath(item)}: ${preview.reason}`)
    }
  }
  return { done: exists && issues.length === 0, issues }
}

function pad(value: string | number, width: number) {
  return String(value).padEnd(width, ' ')
}

function categoryLabel(category: Category) {
  return `${category.code}. ${category.name}`
}

function percent(done: number, total: number) {
  if (!total) return '0.0%'
  return `${((done / total) * 100).toFixed(1)}%`
}

function progressTable(categories: Category[]) {
  const rows: (string | number)[][] = [
    ['Category', 'Done', 'Total', 'Progress'],
  ]
  for (const category of categories) {
    rows.push([
      categoryLabel(category),
      category.done,
      category.items.length,
      percent(category.done, category.items.length),
    ])
  }
  const widths = [0, 1, 2, 3].map((i) =>
    Math.max(...rows.map((r) => String(r[i]).length)),
  )
  const format = (cells: (string | number)[]) =>
    `| ${cells.map((cell, i) => pad(cell, widths[i]!)).join(' | ')} |`
  return [
    format(rows[0]!),
    `| ${widths.map((w) => '-'.repeat(w)).join(' | ')} |`,
    ...rows.slice(1).map(format),
  ].join('\n')
}

function rewriteCatalogue(text: string, categories: Category[]) {
  const lines = text.split('\n')
  const items = new Map<string, boolean>()
  for (const category of categories) {
    for (const item of category.items) items.set(item.path, item.done)
  }
  const output = lines.map((line) => {
    const match = CHECKBOX.exec(line)
    if (!match) return line
    const [, , label, path, useCase] = match
    const done = items.get(path!)
    if (done === undefined) return line
    return `- [${done ? 'x' : ' '}] ${label} — \`${path}\`${useCase ? ` — ${useCase}` : ''}`
  })
  const table = progressTable(categories)
  const start = output.indexOf('## Progress')
  if (start === -1) fail('no "## Progress" section in the catalogue')
  let index = start + 1
  while (index < output.length && output[index]!.trim() === '') index += 1
  if (!output[index] || !output[index]!.startsWith('|')) {
    fail('no progress table under "## Progress"')
  }
  let end = index
  while (end < output.length && output[end]!.startsWith('|')) end += 1
  output.splice(index, end - index, ...table.split('\n'))
  return output.join('\n')
}

function buildManifest(categories: Category[]) {
  const assets: ({ status: string } & Record<string, string>)[] = []
  for (const category of categories) {
    for (const item of category.items) {
      assets.push({
        id: `${item.directory}/${item.slug}`,
        name: item.label,
        category: category.name,
        categoryCode: category.code,
        subcategory: item.subcategory,
        status: item.done ? 'done' : 'todo',
        model: item.path,
        source: sourcePath(item),
        preview: previewPath(item),
        useCase: item.useCase,
      })
    }
  }
  const manifest = {
    generatedBy: 'npm run environment:issue',
    catalogue: 'docs/environment-catalogue.md',
    total: assets.length,
    completed: assets.filter((asset) => asset.status === 'done').length,
    categories: categories.map((category) => ({
      code: category.code,
      name: category.name,
      directory: category.directory,
      done: category.done,
      total: category.items.length,
    })),
    assets,
  }
  return `${JSON.stringify(manifest, null, 2)}\n`
}

function nextItem(categories: Category[]) {
  for (const category of categories) {
    for (const item of category.items) {
      if (!item.done) return item
    }
  }
  return null
}

function normalize(text: string[]) {
  return (
    text
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trimEnd() + '\n'
  )
}

function issuePreamble(categories: Category[]) {
  const done = categories.reduce((sum, c) => sum + c.done, 0)
  const total = categories.reduce((sum, c) => sum + c.items.length, 0)
  const next = nextItem(categories)
  const completed = categories
    .filter((c) => c.done === c.items.length)
    .map((c) => `${c.name} ${c.done}/${c.items.length}`)
    .join(', ')
  const lines: string[] = []

  lines.push(
    '> **Active tracking list.** This body is generated by `npm run environment:issue`',
    `> **[All previews on one page](https://github.com/Royaume-Labs/pixel-siege/blob/${PREVIEW_REF}/docs/environment-previews/README.md)** (one contact sheet per category).`,
    '> from `docs/environment-catalogue.md` and the verified files pushed on',
    `> \`${PREVIEW_REF}\`; do not edit it by hand. Every row lists the preview, the`,
    '> model name, its status and a one-line use case (what the model is for and',
    '> where it is used). An item is marked done only when its verified `.glb`',
    '> export, editable `.bbmodel` source and 256×256 px PNG preview exist at the',
    '> listed paths. Production rules: `docs/environment-production-rules.md`.',
    `> **${done} / ${total} environmental models produced (${percent(done, total)})**` +
      (completed ? ` (${completed})` : '') +
      (next
        ? `; next: ${next.label} (\`${next.path}\`)`
        : '; catalogue complete') +
      '.',
    '',
  )

  lines.push(
    '## Context',
    '',
    'Tracking dashboard for the complete environmental 3D model library of',
    'Pixel Siege 3D. Environmental assets only: no weapons, no character models.',
    '',
    '- art direction: **Pixelated Military Realism**',
    '- export format: **GLB** (`.glb`), editable source: **Blockbench** (`.bbmodel`)',
    `- previews: **${PREVIEW_SIZE}×${PREVIEW_SIZE} px PNG**, generated from the exported model`,
    `- **${total}** catalogue entries in ${categories.length} categories`,
    '- target directory: `public/assets/models/environment/`, one sub-directory per category',
    '',
    '## Rules',
    '',
    '1. Follow `docs/environment-production-rules.md`: Blockbench-native production through the MCP server, one model at a time, in category order.',
    '2. A model is done only after its verified `.glb` export, `.bbmodel` source and 256×256 px preview exist at their target paths.',
    '3. Variants listed separately are distinct models. Produce them one by one.',
    '4. Reuse the completed texture library (`docs/textures-catalogue.md`) whenever a matching material exists; never modify existing texture files unnecessarily.',
    '5. Every catalogue entry carries a short use case (one line, English), kept up to date in `docs/environment-catalogue.md` and shown in this issue.',
    '6. Do not include weapons or character models in this catalogue, and never modify `legacy/`.',
    '',
    '## Progress',
    '',
    progressTable(categories),
    '',
    ...taskList(categories),
  )

  return normalize(lines)
}

// One GitHub task list item per subcategory, grouped by category. GitHub only
// counts task lists found in the issue body (not in the continuation
// comments), and an issue body is capped at 65536 characters: a checkbox per
// catalogue entry filled the whole body by extension part 9 (~60k chars for
// the list alone) and no longer fits 2603 entries. Subcategories keep the
// body small while still reporting a useful task count; a box is ticked once
// every entry of its subcategory is done. The per-entry checklist lives in
// `docs/environment-catalogue.md`.
function taskList(categories: Category[]) {
  const lines = [
    '## Tasks',
    '',
    'One task per subcategory; a box is ticked once every entry of that subcategory has its verified `.glb` export, `.bbmodel` source and preview. The per-entry checklist lives in `docs/environment-catalogue.md`; detailed entries with their preview and use case follow below and in the continuation comments.',
    '',
  ]
  for (const category of categories) {
    lines.push(
      `### ${categoryLabel(category)} — ${category.done} / ${category.items.length}`,
      '',
    )
    let subcategory: string | null = null
    let group: { name: string; items: Item[] } | null = null
    const flush = () => {
      if (!group) return
      const done = group.items.filter((item) => item.done).length
      const mark = done === group.items.length ? 'x' : ' '
      const count =
        group.items.length > 1 ? ` — ${done} / ${group.items.length}` : ''
      lines.push(`- [${mark}] ${group.name}${count}`)
      group = null
    }
    for (const item of category.items) {
      if (item.subcategory !== subcategory) {
        flush()
        subcategory = item.subcategory
        group = { name: subcategory || 'General', items: [] }
      }
      group!.items.push(item)
    }
    flush()
    lines.push('')
  }
  return lines
}

function categoryBlock(category: Category) {
  const lines = [
    `## ${category.code}. ${category.name} — ${category.done} / ${category.items.length}` +
      ` · \`public/assets/models/environment/${category.directory}/\``,
    '',
  ]
  let subcategory: string | null = null
  let tableOpen = false
  for (const item of category.items) {
    if (item.subcategory !== subcategory) {
      if (tableOpen) lines.push('')
      subcategory = item.subcategory
      if (subcategory) {
        lines.push(`### ${subcategory}`, '')
      }
      lines.push(
        '| Preview | Model | Status | Use case |',
        '| --- | --- | --- | --- |',
      )
      tableOpen = true
    }
    const preview = item.done
      ? `<img src="${RAW_BASE}${previewPath(item).slice('previews/'.length)}" width="128">`
      : '—'
    const status = item.done ? 'Done' : 'To do'
    lines.push(`| ${preview} | ${item.label} | ${status} | ${item.useCase} |`)
  }
  return normalize(lines)
}

function partMarker(part: number) {
  return `<!-- environment-catalogue-part:${part} -->`
}

// Splits the generated catalogue into the issue body plus continuation
// comments when the whole document would not fit in one GitHub body.
function issueParts(categories: Category[]) {
  const limit = BODY_LIMIT - 40
  const parts: string[] = []
  let current = issuePreamble(categories)
  for (const category of categories) {
    const block = categoryBlock(category)
    if (current.length + block.length + 1 <= limit) {
      current += '\n' + block
      continue
    }
    parts.push(current)
    current = block
  }
  parts.push(current)
  return parts.map((text, index) =>
    index === 0 ? text : `${partMarker(index + 1)}\n${text}`,
  )
}

const original = readFileSync(CATALOGUE_PATH, 'utf8')
const categories = parseCatalogue(original)
if (!categories.length) fail('no catalogue items found')

for (const category of categories) {
  category.done = 0
  for (const item of category.items) {
    const status = statusOf(item)
    item.done = status.done
    if (status.done) category.done += 1
    if (status.issues.length) {
      problems.push({ path: item.path, issues: status.issues })
    }
  }
}

for (const entry of problems) {
  for (const issue of entry.issues) {
    console.error(`sync-environment-issue: ${issue}`)
  }
}

if (missingUseCases.length) {
  for (const path of missingUseCases) {
    console.error(
      `sync-environment-issue: missing use case for ${path} — add " — <short use case>" after the path in docs/environment-catalogue.md`,
    )
  }
  fail(`${missingUseCases.length} catalogue entries have no use case`)
}

const updated = rewriteCatalogue(original, categories)
const manifest = buildManifest(categories)
const manifestOriginal = existsSync(MANIFEST_PATH)
  ? readFileSync(MANIFEST_PATH, 'utf8')
  : null
const parts = issueParts(categories)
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

const done = categories.reduce((sum, c) => sum + c.done, 0)
const total = categories.reduce((sum, c) => sum + c.items.length, 0)
const next = nextItem(categories)

if (checkMode) {
  const catalogueDrift = updated !== original
  const manifestDrift = manifest !== manifestOriginal
  if (catalogueDrift || manifestDrift || problems.length) {
    fail(
      'catalogue or manifest is out of sync with the model files, run `npm run environment:issue`',
    )
  }
  console.log(
    `environment-in-sync: ${done}/${total}, next: ${next?.label ?? 'none'}`,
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
    if (parts.length === 1) return 1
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
      const match = /<!-- environment-catalogue-part:(\d+) -->/.exec(
        comment.body ?? '',
      )
      if (match) existing.set(Number(match[1]), comment.id)
    }
    for (let index = 1; index < parts.length; index += 1) {
      const number = index + 1
      const payload = join(
        dirname(BODY_PATH),
        `environment-issue-${ISSUE_NUMBER}-part-${number}.json`,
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
      // Continuation comments are numbered from 2 (part 1 is the issue body).
      if (number > parts.length) {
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
  `environment models: ${done}/${total} done, ${total - done} remaining, ` +
    `next: ${next?.label ?? 'none'} (${next?.path ?? '-'})`,
)
console.log(
  `catalogue: ${updated === original ? 'unchanged' : 'updated'}; ` +
    `manifest: ${manifest === manifestOriginal ? 'unchanged' : 'updated'}; ` +
    `issue body: ${body.length} chars${pushIssue ? `, issue #${ISSUE_NUMBER} updated` : `, written to ${BODY_PATH}`}`,
)
if (problems.length) fail(`${problems.length} model files need attention`)
