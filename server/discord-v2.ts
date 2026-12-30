/*
 * The pieces a card of the Discord bot is built of, in Components V2: the flag
 * that turns the old embeds off, containers with an accent colour, text
 * displays carrying the markdown of Discord (headings, `-#` small grey lines,
 * emoji, command mentions), sections with a picture or a button on their
 * right, rows of pictures, separators and rows of buttons.
 */

/** The Discord flag that switches a message to Components V2. */
export const IS_COMPONENTS_V2 = 1 << 15
/** The Discord flag that makes an answer visible to its runner alone. */
export const EPHEMERAL = 1 << 6

/** A line of text; markdown of Discord lives in it. */
export const text = (content: string) => ({ type: 10, content })

/** A small grey line, the `-#` of Discord, for a caption under a title. */
export const caption = (content: string) => text(`-# ${content}`)

/** A rule between two parts of a card. */
export const divider = () => ({ type: 14, divider: true, spacing: 1 })

/**
 * Text with a picture or a button on its right, when it has one: Discord
 * refuses a section shown with nothing beside it. Without an accessory the
 * texts are given as they are.
 */
export const block = (components: object[], accessory?: object): object[] => (accessory ? [{ type: 9, components, accessory }] : components)

/** A picture on the right of a section. */
export const thumbnail = (url: string, description: string) => ({
  type: 11,
  media: { url },
  description,
})

/** A row of pictures, ten at most: the cap Discord gives a gallery. */
export const gallery = (urls: readonly string[]) => ({
  type: 12,
  items: urls.map((url) => ({
    media: { url },
  })),
})

/** A row of buttons, five at most. */
export const row = (components: object[]) => ({ type: 1, components })

/** A button that does something: 1 primary, 2 secondary, 3 success, 4 danger. */
export const button = (
  label: string,
  customId: string,
  style: 1 | 2 | 3 | 4 = 2,
  {
    emoji,
    disabled = false,
  }: {
    emoji?: string
    disabled?: boolean
  } = {},
) => ({ type: 2, style, label, custom_id: customId, ...(emoji ? { emoji: { name: emoji } } : {}), disabled })

/** A button that opens an address. */
export const link = (label: string, url: string, emoji?: string) => ({ type: 2, style: 5, label, url, ...(emoji ? { emoji: { name: emoji } } : {}) })

/** A block of a card, with its accent colour on the left. */
export const container = (accentColor: number, components: object[]) => ({ type: 17, accent_color: accentColor, components })

/** A whole message of the bot: one container, the flag of Components V2, and no mention that pings. */
export interface DiscordCard {
  flags: number
  components: object[]
  allowed_mentions: { parse: [] }
}

export const card = (accentColor: number, components: object[], flags = IS_COMPONENTS_V2): DiscordCard => ({
  flags,
  components: [container(accentColor, components)],
  allowed_mentions: {
    parse: [],
  },
})

/** How a card names a command of the bot: its clickable mention when its id is known, its name otherwise. */
export type CommandRef = (name: string) => string

export const plainCommand: CommandRef = (name) => `/${name}`
