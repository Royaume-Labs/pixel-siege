/*
 * What a quest says, in French: the only place the quests speak. A sentence
 * is built from what a quest names and from its goal, as the server counts it.
 */

import { DIFFICULTIES } from "@/game/data/difficulties"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { WEAPON_FAMILY } from "@/game/data/quests/bank"
import type { Quest, QuestTier, WeaponFamily } from "@/game/data/quests/quests"
import { TUNES, type TuneStat } from "@/game/data/stations"
import { WEAPONS } from "@/game/data/weapons"
import { ZOMBIE_ROSTER } from "@/game/data/zombies/roster"
import type { ZoneKind } from "@/shared/types/telemetry"

/** The share of its kills a wave quest asks for: the sentence says it in percent. */
export const WAVE_SHARE = 0.8

/** The name of a tier, as the player reads it. */
export const TIER_NAMES: Readonly<Record<QuestTier, string>> = { easy: "Facile", medium: "Moyenne", hard: "Difficile" }

/** A family, as a sentence names it with its article. */
const FAMILY: Readonly<Record<WeaponFamily, string>> = {
  pistol: "un pistolet",
  smg: "une mitraillette",
  shotgun: "un fusil à pompe",
  rifle: "un fusil d'assaut",
  sniper: "un fusil de précision",
  heavy: "une mitrailleuse",
  launcher: "un lanceur",
  melee: "une arme de mêlée",
}

/** A family, as a sentence says a wave was cleaned with it. */
const FAMILY_WITH: Readonly<Record<WeaponFamily, string>> = {
  pistol: "au pistolet",
  smg: "à la mitraillette",
  shotgun: "au fusil à pompe",
  rifle: "au fusil d'assaut",
  sniper: "au fusil de précision",
  heavy: "à la mitrailleuse",
  launcher: "au lanceur",
  melee: "à l'arme de mêlée",
}

/** A quarter, as a sentence says where. */
const ZONE: Readonly<Record<ZoneKind, string>> = {
  town: "en centre-ville",
  square: "sur la place",
  castle: "au château",
  cathedral: "à la cathédrale",
  market: "au marché",
  military: "dans la zone militaire",
  industry: "dans la zone industrielle",
  station: "à la gare",
  forest: "dans la lisière",
}

/** The name of a weapon as the player reads it: that of its model. */
const weaponName = (id: string): string => KINGDOM_ARMS[id]?.name ?? WEAPONS.find(({ id: held }) => held === id)?.name ?? id

/** A weapon with its article, `un` or `une` by the family of its model. */
const weaponWithArticle = (id: string): string => `${FAMILY[WEAPON_FAMILY[id] ?? "pistol"].startsWith("une") ? "une" : "un"} ${weaponName(id)}`

/** A characteristic of workbench, in lower case: the game writes it in capitals. */
const statName = (stat: TuneStat): string => TUNES[stat].name.toLowerCase()

/** The name of a zombie as the bestiary writes it. */
const zombieName = (kind: string): string => ZOMBIE_ROSTER.find(({ id }) => id === kind)?.name ?? kind

const plural = (count: number, word: string): string => `${count} ${word}${count > 1 ? "s" : ""}`

/**
 * The sentence of a quest: what to do, how many times, with what, where.
 * `goal` is the number the server counts to.
 */
export const questLabel = (quest: Quest, goal: number): string => {
  const where = quest.zone ? ` ${ZONE[quest.zone]}` : ""
  const weapon = quest.weapon ? ` avec ${weaponWithArticle(quest.weapon)}` : quest.family ? ` avec ${FAMILY[quest.family]}` : ""
  const difficulty = quest.difficulty ? `, en ${DIFFICULTIES[quest.difficulty].label}` : ""
  const share = `${Math.round(WAVE_SHARE * 100)} %`

  switch (quest.kind) {
    case "kills":
      return quest.zombie ? `Éliminer ${goal} fois le ${zombieName(quest.zombie)}${withWeaponOf(quest)}${where}` : `Éliminer ${goal} zombies${weapon}${where}`
    case "critical-kills":
      return quest.zombie
        ? `Éliminer ${goal} fois le ${zombieName(quest.zombie)} d'un coup critique${withWeaponOf(quest)}${where}`
        : `Éliminer ${goal} zombies d'un coup critique${weapon}${where}`
    case "wave-family":
      return `Nettoyer ${plural(goal, "vague")} avec ${share} de ses éliminations ${FAMILY_WITH[quest.family!]}${difficulty}`
    case "wave-tuned":
      return `Nettoyer ${plural(goal, "vague")} avec ${share} de ses éliminations d'une arme dont les ${statName(quest.stat!)} sont montés deux fois${difficulty}`
    case "tune-level":
      return `Monter les ${statName(quest.stat!)} d'une arme au niveau ${goal}`
    default:
      return ""
  }
}

/** ` avec …`, the weapon or the family the quest names. */
const withWeaponOf = (quest: Quest): string => (quest.weapon ? ` avec ${weaponWithArticle(quest.weapon)}` : quest.family ? ` avec ${FAMILY[quest.family]}` : "")
