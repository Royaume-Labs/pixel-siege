/*
 * What the Discord bot says of a new version: the latest release of
 * `CHANGELOG.md`, as one short card with its highlights, the full release
 * being read in the game on the « Mises à jour » page. A release is announced
 * once, the first start that sees its heading.
 */
import { HIGHLIGHTS_TITLE, isHighlights, type Release } from "@/shared/changelog"
import type { GameStore } from "./game-store.ts"

/** Discord refuses a longer message. */
export const MESSAGE_MAX = 2000
/** Discord limits of an embed and its fields. */
export const FIELD_MAX = 1024
export const FIELDS_MAX = 25
const EMBED_MAX = 6000
const TITLE_MAX = 256
const NAME_MAX = 256
/** Most bullets the card of a release keeps: the rest is on the page of the game. */
export const HIGHLIGHTS_MAX = 6
/** The colour of the card of a release. */
export const RELEASE_COLOR = 0xbf1722
/** How a sentence ends, in French as in English. */
const SENTENCE_END = /[.!?…](?=\s)/g

export interface ChangelogField {
  name: string
  value: string
}

export interface ChangelogEmbed {
  title: string
  description: string
  color: number
  fields: ChangelogField[]
}

export interface LinkButton {
  type: 2
  style: 5
  label: string
  url: string
}

export interface ActionRow {
  type: 1
  components: LinkButton[]
}

/** What is posted to Discord for one release: one compact card. */
export interface ChangelogMessage {
  embeds: ChangelogEmbed[]
  components?: ActionRow[]
  allowed_mentions: { parse: [] }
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
    const word = window.lastIndexOf(" ") + 1
    const cut = sentence > 0 ? sentence : word > 0 ? word : max

    messages.push(rest.slice(0, cut).trimEnd())
    rest = rest.slice(cut).trimStart()
  }

  if (rest) messages.push(rest)
  return messages
}

/** The important bullets of a release: its « À retenir » section, or a first bullet per section. */
export function highlightsOf({ sections }: Release): string[] {
  const marked = sections.find(isHighlights)

  if (marked) return marked.bullets.slice(0, HIGHLIGHTS_MAX)

  const picked = sections.length > 1 ? sections.flatMap(({ bullets }) => (bullets[0] ? [bullets[0]] : [])) : (sections[0]?.bullets ?? [])
  return picked.slice(0, HIGHLIGHTS_MAX)
}

/** `2026-12-27` as a player reads it: « 27 décembre 2026 ». */
const dayFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" })

/** The fields of a section, split when its bullets pass the limit of one field. */
function sectionFields(title: string, bullets: string[]): ChangelogField[] {
  const base = title.trim() || "Nouveautés"
  const lines = bullets.flatMap((bullet) => messagesOf(bullet, FIELD_MAX - 2).map((part) => `• ${part}`))

  const chunks: string[][] = []
  let chunk: string[] = []
  let size = 0

  for (const line of lines) {
    const added = chunk.length ? 1 : 0

    if (chunk.length && size + added + line.length > FIELD_MAX) {
      chunks.push(chunk)
      chunk = []
      size = 0
    }

    size += (chunk.length ? 1 : 0) + line.length
    chunk.push(line)
  }

  if (chunk.length) chunks.push(chunk)

  return chunks.map((value, at) => {
    const suffix = chunks.length > 1 ? ` (${at + 1}/${chunks.length})` : ""
    return {
      name: `${base.slice(0, NAME_MAX - suffix.length)}${suffix}`,
      value: value.join("\n"),
    }
  })
}

/** What is said of a release: its date, the highlights, and where to read the rest. */
export function messagesOfRelease(release: Release, changelogUrl?: string): ChangelogMessage[] {
  const highlights = highlightsOf(release)
  const fields = sectionFields(HIGHLIGHTS_TITLE, highlights).slice(0, FIELDS_MAX)
  const title = `🆕 Pixel Siege ${release.version}`.slice(0, TITLE_MAX)
  const date = `En ligne le ${dayFormat.format(new Date(`${release.date}T00:00:00Z`))} — toutes les nouveautés dans le jeu, page « Mises à jour ».`
  // A release with nothing to highlight still says its version and date.
  if (!fields.length) fields.push({ name: HIGHLIGHTS_TITLE, value: "Toutes les nouveautés dans le jeu." })

  let used = title.length + date.length
  const kept: ChangelogField[] = []

  for (const field of fields) {
    const cost = field.name.length + field.value.length

    if (kept.length > 0 && used + cost > EMBED_MAX) break

    kept.push(field)
    used += cost
  }

  return [
    {
      embeds: [{ title, description: date, color: RELEASE_COLOR, fields: kept }],
      ...(changelogUrl && {
        components: [
          {
            type: 1 as const,
            components: [{ type: 2 as const, style: 5 as const, label: "Voir le changelog complet", url: changelogUrl }],
          },
        ],
      }),
      allowed_mentions: {
        parse: [],
      },
    },
  ]
}

/** The channels named by `CHANGELOG_CHANNEL_ID`: several are separated by commas or spaces. */
export const channelsOf = (value: string | undefined): string[] => (value ?? "").split(/[\s,;]+/).filter(Boolean)

/** The mark of a release on a channel: while it is there, the release was said there. */
export const announcedKey = (version: string, channel?: string) => `announced:${version}${channel ? `:${channel}` : ""}`

/**
 * Says a release once on `channel`, unless it was said there already. A
 * message Discord refuses stops the rest and nothing is remembered: the
 * next start says it again.
 * @returns How many messages went out.
 */
export async function announceRelease(
  store: GameStore,
  release: Release | null,
  post: (message: ChangelogMessage) => Promise<boolean>,
  changelogUrl?: string,
  channel?: string,
): Promise<number> {
  if (!release) return 0

  const key = announcedKey(release.version, channel)

  if ((await store.meta(key)) !== null) return 0

  const messages = messagesOfRelease(release, changelogUrl)
  let sent = 0

  for (const message of messages) {
    if (!(await post(message))) return sent

    sent += 1
  }

  if (sent === messages.length) await store.remember(key, release.date)
  return sent
}
