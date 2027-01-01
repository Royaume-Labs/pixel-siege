import type { HudZone } from "@/types/hud"

export type HudPreset = "minimal" | "classic" | "full"

export interface HudPresetDefinition {
  label: string
  line: string
  /** The zones the preset shows; the crosshair, what is announced and what is asked always show. */
  zones: readonly HudZone[]
}

/** The dispositions of the HUD offered at the first launch: what each keeps on the scene. */
export const HUD_PRESETS: Readonly<Record<HudPreset, HudPresetDefinition>> = {
  minimal: { label: "Minimal", line: "La vie, l'arme, la vague. Rien d'autre, que la scène.", zones: ["wave", "vitals", "weapons"] },
  classic: {
    label: "Classique",
    line: "Ce qu'il faut pour tenir : la mini-carte, la boussole, les soins, le boost, la zone.",
    zones: ["minimap", "wave", "vitals", "weapons", "supplies", "compass", "boost", "zone"],
  },
  full: {
    label: "Complet",
    line: "Tout, tout le temps : les joueurs, les images par seconde.",
    zones: ["minimap", "wave", "vitals", "weapons", "supplies", "compass", "boost", "zone", "players", "fps", "boss"],
  },
}

export const HUD_PRESET_ORDER: readonly HudPreset[] = ["minimal", "classic", "full"]

export const DEFAULT_HUD_PRESET: HudPreset = "classic"

/** What the pause calls a zone, for whoever moves it. */
export const HUD_ZONE_LABELS: Readonly<Record<HudZone, string>> = {
  minimap: "Mini-carte",
  wave: "Vague et score",
  compass: "Boussole",
  boss: "Boss",
  boost: "Boost",
  players: "Joueurs",
  vitals: "Vie et ROY",
  supplies: "Soins et grenades",
  weapons: "Armes",
  zone: "Zone de combat",
  fps: "Images par seconde",
}

export const HUD_ZONES: readonly HudZone[] = ["minimap", "wave", "compass", "boss", "boost", "players", "vitals", "supplies", "weapons", "zone", "fps"]

/** The zones a preset hides: every zone but its own; the boss bar always shows when a boss is fought. */
export const hudHiddenZones = (preset: string): readonly HudZone[] => {
  const shown = HUD_PRESETS[preset as HudPreset] ?? HUD_PRESETS[DEFAULT_HUD_PRESET]
  return HUD_ZONES.filter((zone) => zone !== "boss" && !shown.zones.includes(zone))
}
