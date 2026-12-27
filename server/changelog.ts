/*
 * What the Discord bot says of a new version: the latest release of
 * `CHANGELOG.md`, written for the players, one message per bullet. A release
 * is announced once, the first start that sees its heading.
 */
import type { GameStore } from './game-store.ts'

/** Discord refuses a longer message. */
export const MESSAGE_MAX = 2000
/** The heading of a release: `## [0.2.0] - 2026-12-27`. */
const HEADING = /^## \[([^\]\n]+)\] - (\d{4}-\d{2}-\d{2})\s*$/
/** How a sentence ends, in French as in English. */
const SENTENCE_END = /[.!?…](?=\s)/g

export interface Release {
  version: string
  /** `YYYY-MM-DD`. */
  date: string
  /** Each bullet of the release, its wrapped lines joined. */
  bullets: string[]
}

/** The first release of the file; `null` until a heading is there. */
export function latestRelease(markdown: string): Release | null {
  const lines = markdown.split(/\r?\n/)
  const at = lines.findIndex((line) => HEADING.test(line))
  const heading = at < 0 ? null : HEADING.exec(lines.at(at)!)

  if (!heading) return null

  const bullets: string[] = []

  // Up to the release before: the rest of the file is history.
  for (const line of lines.slice(at + 1)) {
    if (/^## /.test(line)) break

    if (line.startsWith('- ')) bullets.push(line.slice(2).trim())
    // A bullet wrapped over several lines carries on indented.
    else if (/^\s+\S/.test(line) && bullets.length) bullets[bullets.length - 1] += ` ${line.trim()}`
  }

  return { version: heading[1], date: heading[2], bullets }
}

/** `text` in messages of at most `max` characters: cut after a sentence, else after a word. */
export function messagesOf(text: string, max = MESSAGE_MAX): string[] {
  if (text.length <= max) return [text]

  const messages: string[] = []
  let rest = text

  while (rest.length > max) {
    const window = rest.slice(0, max)
    const ends = [...window.matchAll(SENTENCE_END)]
    const sentence = ends.length ? (ends.at(-1)!.index ?? 0) + 1 : -1
    const word = window.lastIndexOf(' ') + 1
    const cut = sentence > 0 ? sentence : word > 0 ? word : max

    messages.push(rest.slice(0, cut).trimEnd())
    rest = rest.slice(cut).trimStart()
  }

  if (rest) messages.push(rest)
  return messages
}

/** `2026-12-27` as a player reads it: « 27 décembre 2026 ». */
const dayFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' })

/** What is said of a release: the version and its date, then each bullet. */
export function messagesOfRelease({ version, date, bullets }: Release): string[] {
  return [`🆕 **Pixel Siege ${version}** est en ligne — ${dayFormat.format(new Date(`${date}T00:00:00Z`))}`, ...bullets.flatMap((bullet) => messagesOf(bullet))]
}

/** The mark of a release in the store: while it is there, the release was said. */
export const announcedKey = (version: string) => `announced:${version}`

/**
 * Says a release once, unless it was said already. A message Discord refuses
 * stops the rest and nothing is remembered: the next start says the release
 * again, whole.
 * @returns How many messages went out.
 */
export async function announceRelease(store: GameStore, release: Release | null, post: (content: string) => Promise<boolean>): Promise<number> {
  if (!release) return 0
  if ((await store.meta(announcedKey(release.version))) !== null) return 0

  const messages = messagesOfRelease(release)
  let sent = 0

  for (const content of messages) {
    if (!(await post(content))) break

    sent += 1
  }

  if (sent === messages.length) await store.remember(announcedKey(release.version), release.date)
  return sent
}
