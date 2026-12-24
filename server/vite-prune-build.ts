/*
 * Keeps in `dist/` only what the game loads: the Blockbench sources and the
 * catalogue previews stay in the repository.
 */
import { existsSync, readdirSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Plugin } from 'vite'

/** Previews the interface shows. */
const SHOWN = ['models/weapons/previews', 'models/character/previews/worn']

export function prune(root: string) {
  const walk = (folder: string) => {
    for (const entry of readdirSync(join(root, folder), {
      withFileTypes: true,
    })) {
      const path = folder ? `${folder}/${entry.name}` : entry.name
      const shown = SHOWN.some(
        (kept) => kept === path || kept.startsWith(`${path}/`),
      )
      const unused =
        entry.name.endsWith('.bbmodel') ||
        entry.name === 'sources' ||
        (entry.name === 'previews' && !shown) ||
        (path.includes('/previews/') && !SHOWN.some((k) => path.startsWith(k)))
      if (unused && !shown) rmSync(join(root, path), { recursive: true })
      else if (entry.isDirectory()) walk(path)
    }
  }
  if (existsSync(root)) walk('')
}

export function pruneBuild(): Plugin {
  let out = 'dist'
  return {
    name: 'pixel-siege-prune-build',
    apply: 'build',
    configResolved: (config) => {
      out = resolve(config.root, config.build.outDir)
    },
    closeBundle: () => prune(join(out, 'assets')),
  }
}
