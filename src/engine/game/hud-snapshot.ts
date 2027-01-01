import type { HudUpdate, WeaponRarity } from "@/shared/types/hud"
import type { HudInteract, HudSnapshot, HudWeapon } from "@/types/hud"
import type { SkinRarity } from "@/types/shop"
import { RARITIES } from "@/game/data/rarities"
import { keyLabel } from "@/engine/game/key-label"
import { formatNumber } from "@/engine/server/format"

/** What the interface adds to what the game publishes: the keys as the settings bind them, and what it knows outside the run. */
export interface HudSnapshotParts {
  /** Where the player stands among the others for the wave announced, once known. */
  standing?: string
  /** The code of the key of each action a prompt names, as the settings bind them; empty when none does. */
  keys: Readonly<Record<"interact" | "station" | "jump", string>>
  /** Whether the mouse is the game's: a run that does not hold it says how to take it back. */
  mouse: "held" | "free"
  /** Frames a second, shown when the settings ask for them; absent otherwise. */
  fps?: number
}

/** The spread of the crosshair: the game publishes none, the interface holds it still. */
const CROSSHAIR_SPREAD = 0.2

/** The rarity of a weapon as the interface says one: the five of the game fold onto the four of the skins, the uncommon one read as the rare one. */
const FOLDED: Readonly<Record<string, SkinRarity>> = { common: "common", uncommon: "rare", rare: "rare", epic: "epic", legendary: "legendary" }

const STATION_NAMES: Readonly<Record<string, string>> = {
  supply: "le ravitaillement",
  workbench: "l’établi",
  armory: "l’armurerie",
  beacon: "la balise d’appel",
}
const DROP_PROMPTS: Readonly<Record<string, string>> = { stand: "Se lever", jump: "Sauter" }

const rarityOf = ({ name }: WeaponRarity): SkinRarity => FOLDED[RARITIES.find((rarity) => rarity.name === name)?.id ?? "common"] ?? "common"

/** A carried weapon as the HUD reads it: what it is, what it wears and what is left in it. */
const weaponOf = ({ id, name, model, rarity, magazine, reserve, skin }: NonNullable<HudUpdate["weapons"]["items"][number]>): HudWeapon => ({
  id,
  name,
  model,
  rarity: rarityOf(rarity),
  magazine,
  reserve,
  skin,
})

/**
 * What the player is told they can do here. The interface shows one prompt at
 * a time: the arrival's first, then what the old HUD ordered, the station, the
 * weapon on the ground, the chest, the door, the targets; a run that lost the
 * mouse says how to take it back.
 */
export const hudInteract = (live: HudUpdate, { keys, mouse }: HudSnapshotParts): HudInteract | null => {
  const { drop, station, pickup, chestInReach, fixture, range } = live
  const on = (code: string, label: string, detail?: string): HudInteract => ({ key: code ? keyLabel(code) : "Aucune", label, ...(detail ? { detail } : {}) })

  if (drop?.prompt) return on(keys.jump, DROP_PROMPTS[drop.prompt])
  if (drop?.skip && drop.stage !== "landed") return on(keys.interact, "Passer", drop.skip.players > 1 ? `${drop.skip.votes}/${drop.skip.players}` : undefined)
  if (station) return on(keys.station, station.kind === "beacon" ? "activer" : "ouvrir", STATION_NAMES[station.kind])
  if (pickup) return on(keys.interact, live.swaps ? "échanger" : "ramasser", pickup)
  if (chestInReach) return on(keys.interact, "ouvrir", "le coffre")
  if (fixture) {
    const door = fixture.kind === "door"
    return on(keys.interact, door ? (fixture.open ? "fermer" : "ouvrir") : fixture.open ? "baisser" : "lever", door ? "la porte" : "la grille")
  }
  if (range) return on(
    keys.interact,
    range.raised ? "baisser" : "lever",
    range.score > 0 ? `les cibles · score ${formatNumber(range.score)}` : "les cibles du stand",
  )
  // The buttons of a second chance hold the mouse themselves: nothing asks for it then.
  if (mouse === "free" && !live.life.offer) return on("Mouse0", "reprendre", "la souris")

  return null
}

/** What is said at the centre while no prompt stands: the gate the first wave waits at, else what the run just told. */
export const hudNotice = (live: HudUpdate): string | undefined => {
  const { gate } = live
  if (!gate) return live.run?.notice ?? undefined

  return gate.seconds === null ? "Passez la porte" : `Passez la porte · ${formatNumber(Math.ceil(gate.seconds))} s`
}

/** The HUD of a run: only what the game publishes and what the interface adds, nothing made up. */
export const hudSnapshot = (live: HudUpdate, parts: HudSnapshotParts): HudSnapshot => {
  const { run } = live
  return {
    heading: live.heading,
    run: run ?? undefined,
    boss: run?.boss,
    announcement: run?.announcement && { ...run.announcement, ...(parts.standing ? { standing: parts.standing } : {}) },
    notice: hudNotice(live),
    vitals: { health: live.health, guard: live.guard, stamina: live.stamina },
    // A run without waves has no second winds to count.
    ...(run ? { winds: live.life.winds } : {}),
    reviveIn: live.life.reviveIn ?? undefined,
    dead: live.dead,
    credits: live.credits,
    supplies: live.supplies ?? undefined,
    weapons: { activeSlot: live.weapons.activeSlot, items: live.weapons.items.map((weapon) => (weapon ? weaponOf(weapon) : null)) },
    players: live.players,
    playersShown: live.playersShown,
    crosshair: { spread: CROSSHAIR_SPREAD },
    interact: hudInteract(live, parts),
    zone: live.zone.name,
    // The mini-carte: what the game marks around the player, as it marks it.
    minimap: live.minimap,
    hurt: live.hurt,
    ...(parts.fps !== undefined ? { fps: parts.fps } : {}),
  }
}
