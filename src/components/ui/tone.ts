export type Tone = "dim" | "steel" | "siege" | "roy" | "success" | "info" | "danger"
export type RarityTone = "common" | "uncommon" | "rare" | "epic" | "legendary" | "exclusive"
export type ColourTone = Exclude<Tone, "dim"> | RarityTone

export const TONE_TEXT: Record<Tone, string> = {
  dim: "text-text-dim",
  steel: "text-steel",
  siege: "text-siege",
  roy: "text-roy",
  success: "text-success",
  info: "text-info",
  danger: "text-danger",
}

export const TONE_COLOUR: Record<ColourTone, string> = {
  steel: "--color-steel",
  siege: "--color-siege",
  roy: "--color-roy",
  success: "--color-success",
  info: "--color-info",
  danger: "--color-danger",
  common: "--color-rarity-common",
  uncommon: "--color-rarity-uncommon",
  rare: "--color-rarity-rare",
  epic: "--color-rarity-epic",
  legendary: "--color-rarity-legendary",
  exclusive: "--color-rarity-exclusive",
}

export const TONE_CLASS: Record<ColourTone, string> = {
  steel: "bg-steel",
  siege: "bg-siege",
  roy: "bg-roy",
  success: "bg-success",
  info: "bg-info",
  danger: "bg-danger",
  common: "bg-rarity-common",
  uncommon: "bg-rarity-uncommon",
  rare: "bg-rarity-rare",
  epic: "bg-rarity-epic",
  legendary: "bg-rarity-legendary",
  exclusive: "bg-rarity-exclusive",
}

export const toneStyle = (tone: ColourTone) => ({ "--tone": `var(${TONE_COLOUR[tone]})` }) as React.CSSProperties
