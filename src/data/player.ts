import type { Notification, Owned, PlayerProfile, RunInProgress } from "@/types/profile"
import type { AttachmentLoadout } from "@/types/loadout"
import type { BestiaryRecord } from "@/types/bestiary"
import type { QuestDefinition, QuestSlot, QuestSeries } from "@/types/quests"
import { DAILY_SOFT_CAP, royCap, xpForLevel } from "@/game/data/progression"
import { WAVES } from "@/game/data/waves"
import { EXAMPLE_WAVE, QUEST_BANK, WEEKLY_BANK } from "@/data/quests"
import { ZOMBIE_ROSTER } from "@/data/bestiary/roster"
import { WARDROBE } from "@/data/wardrobe-catalogue"

const MINUTE = 60_000

/** The level of the player of the page, and the XP they hold in it. */
const LEVEL = 27
const INTO = 1240

/** The outfits the player holds, as the server writes them: `collection:number`. */
const HELD: readonly string[] = [
  ...Array.from({ length: 10 }, (_, at) => `kingdom:${at + 1}`),
  "gendarmerie:1",
  "gendarmerie:2",
  "gendarmerie:3",
  "gendarmerie:4",
]

const outfitBy = (key: string) => {
  const [collection, number] = key.split(":")
  return WARDROBE.find((entry) => entry.id === collection)?.outfits.find((outfit) => outfit.number === Number(number))
}

/** What the player holds of the shop: the pieces of its outfits, a few skins of weapons, the finishes everyone starts with. */
export const OWNED: Owned = {
  pieces: [...new Set(HELD.flatMap((key) => Object.values(outfitBy(key)?.pieces ?? {})))],
  skins: ["rifle:lion-royal", "smg:foret-ancienne", "sniper:foret-ancienne", "*:pixel-arcade"],
  finishes: ["ember", "bone", "ink"],
  attachments: ["laser", "extended-magazine", "suppressor"],
}

/** The skins worn on each weapon; a weapon left out wears the common one. */
export const SKIN_LOADOUT: Readonly<Record<string, string>> = { rifle: "lion-royal" }

/** The attachments mounted on each weapon of the classes, by weapon id and mount; a weapon left out holds none. */
export const ATTACHMENT_LOADOUT: Readonly<Record<string, AttachmentLoadout>> = {
  rifle: { sight: "red-dot-sight", side: "laser", magazine: "extended-magazine" },
}

/** The finish of shot worn on each weapon, by weapon id; a weapon left out wears none. */
export const FINISH_LOADOUT: Readonly<Record<string, string>> = { rifle: "ember" }

export const PLAYER: PlayerProfile = {
  id: "player-1",
  name: "Steellgold",
  title: "Chevalier du Royaume",
  standing: { level: LEVEL, prestige: 0, into: INTO, needed: xpForLevel(LEVEL + 1), ready: false },
  roy: 4250,
  royCap: royCap(LEVEL, 0),
  xpToday: { earned: 1850, softCap: DAILY_SOFT_CAP },
  boosts: { stock: [{ id: "xp-30", count: 2 }], running: { id: "xp-60", endsAt: Date.now() + 89 * MINUTE } },
  collection: { skins: HELD.length, pieces: OWNED.pieces.length, finishes: OWNED.finishes.length },
}

export const RUN: RunInProgress = {
  id: "run-1",
  mode: "Opération Royaume",
  difficulty: "hard",
  wave: EXAMPLE_WAVE,
  waveCount: WAVES.total,
  score: 12480,
  kills: 612,
  startedAt: Date.now() - 185 * MINUTE,
  players: [
    { name: PLAYER.name, level: PLAYER.standing.level, host: true },
    { name: "Météore", level: 19, host: false },
  ],
}

const slot = (definition: QuestDefinition, progress: number): QuestSlot => ({ ...definition, progress, claimed: false })

/** What fell of a variant by the wave 500: the further it comes into the waves, the fewer of it stood up. */
const fallen = (unlockWave: number) => Math.max(1, Math.round(12_000 / Math.pow(unlockWave, 1.1)))

/** Every zombie of the roster met, up to the wave 500; the gilded body stands up once every ten waves only. */
export const BESTIARY: BestiaryRecord = {
  bestWave: WAVES.total,
  kills: Object.fromEntries(ZOMBIE_ROSTER.map(({ id, unlockWave }) => [id, id === "zombie-gold" ? 37 : fallen(unlockWave)])),
}

/** An example quest of the page by its id; refused on a name the banks do not hold. */
const byId = (id: string): QuestDefinition => {
  const quest = [...QUEST_BANK, ...WEEKLY_BANK].find((entry) => entry.id === id)
  if (!quest) throw new RangeError(`No example quest is called "${id}"`)
  return quest
}

export const QUEST_SERIES: QuestSeries = {
  drawnAt: Date.now() - 9 * 60 * MINUTE - 34 * MINUTE,
  endsAt: Date.now() + 14 * 60 * MINUTE + 26 * MINUTE,
  slots: [
    slot(byId("kills:zombie-runner:smg:town"), 10),
    slot(byId("critical:pistol"), 40),
    slot(byId("wave-family:pistol:normal"), 0),
    slot(byId("weekly:kills:all"), 1240),
  ],
}

export const NOTIFICATIONS: readonly Notification[] = [
  {
    id: "n-1",
    kind: "release",
    title: "Nouvelle mise à jour",
    detail: "Version 0.6.0 : les caisses, les classes et les accessoires.",
    at: Date.now() - 26 * 60 * MINUTE,
    read: false,
    link: "updates",
  },
  {
    id: "n-2",
    kind: "quest",
    title: "Quête terminée",
    detail: "40 tirs à la tête avec un pistolet : la récompense vous attend.",
    at: Date.now() - 3 * 60 * MINUTE,
    read: false,
  },
  {
    id: "n-3",
    kind: "gift",
    title: "Cadeau reçu",
    detail: "Le Casque intervention à visière vous est offert.",
    at: Date.now() - 28 * 60 * MINUTE,
    read: false,
    link: "locker-room",
  },
  { id: "n-4", kind: "level-up", title: "Niveau 27 atteint", detail: "Le réglage Perçant s'ouvre à l'établi.", at: Date.now() - 52 * 60 * MINUTE, read: true },
  { id: "n-5", kind: "boost", title: "Boost terminé", detail: "Votre boost d'XP 1 heure a pris fin.", at: Date.now() - 70 * 60 * MINUTE, read: true },
]
