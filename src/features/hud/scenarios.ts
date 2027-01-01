import type { HudSnapshot } from "@/types/hud"

const player = (
  seat: number,
  name: string | null,
  current: number,
  state: HudSnapshot["players"] extends readonly (infer P)[] | null ? (P extends { state: infer S } ? S : never) : never,
) => ({ seat, name, health: { current, max: 100 }, state })

/** The snapshot of a run in full swing: the figures the game will give, in its own shape. */
const FIGHT: HudSnapshot = {
  heading: 137,
  run: { wave: 47, waveCount: 500, score: 12480, kills: 612, ownKills: 388, remaining: 32, difficulty: "Difficile", breakSeconds: null },
  vitals: { health: { current: 82, max: 100 }, guard: 25, stamina: { current: 64, max: 100 } },
  winds: 2,
  credits: 4250,
  supplies: { grenade: 3, medkit: 1 },
  weapons: {
    activeSlot: 0,
    items: [
      { id: "rifle", name: "M4A1", model: "m4a1", rarity: "rare", magazine: 24, reserve: 120, skin: "Lion Royal" },
      { id: "pistol", name: "GLOCK 17", model: "glock17", rarity: "common", magazine: 17, reserve: 51, skin: "Classique" },
    ],
  },
  players: [player(0, "Steellgold", 82, "up"), player(1, "Météore", 46, "up"), player(2, null, 0, "down")],
  playersShown: true,
  crosshair: { spread: 14 },
  interact: null,
  boost: null,
  fps: 142,
  zone: "Remparts",
  hurt: 0,
  minimap: {
    range: 60,
    blips: [
      { x: 34, z: -18, kind: "player" },
      { x: 12, z: -44, kind: "player" },
      { x: -52, z: 20, kind: "enemy" },
      { x: -40, z: 34, kind: "enemy" },
      { x: 48, z: 52, kind: "enemy" },
      { x: -70, z: -90, kind: "objective" },
      { x: 25, z: 70, kind: "station" },
    ],
  },
}

/** The states the mock shows, each built on the fight: what the HUD says when things go wrong, when a boss comes, when a wave starts, when the squad plays. */
export const SCENARIOS: Readonly<Record<string, { label: string; line: string; snapshot: HudSnapshot }>> = {
  fight: { label: "Combat", line: "Le milieu d'une vague : tout est en place.", snapshot: FIGHT },
  hurt: {
    label: "Blessé",
    line: "Sous les 30 % de santé, chargeur presque vide, plus de grenade : ce qui s'allume.",
    snapshot: {
      ...FIGHT,
      vitals: { health: { current: 18, max: 100 }, guard: 0, stamina: { current: 12, max: 100 } },
      winds: 1,
      hurt: 3,
      supplies: { grenade: 0, medkit: 1 },
      weapons: { ...FIGHT.weapons!, items: [{ ...FIGHT.weapons!.items[0]!, magazine: 7 }, FIGHT.weapons!.items[1]!] },
      players: [player(0, "Steellgold", 18, "up"), player(1, "Météore", 46, "up"), player(2, null, 0, "out")],
    },
  },
  down: {
    label: "À terre",
    line: "Le joueur est tombé : le décompte avant de se relever.",
    snapshot: {
      ...FIGHT,
      vitals: { health: { current: 0, max: 100 }, guard: 0 },
      winds: 1,
      reviveIn: 12,
      players: [player(0, "Steellgold", 0, "down"), ...(FIGHT.players ?? []).slice(1)],
    },
  },
  dead: {
    label: "Mort",
    line: "Plus aucun second souffle.",
    snapshot: { ...FIGHT, vitals: { health: { current: 0, max: 100 }, guard: 0 }, winds: 0, dead: true },
  },
  boss: {
    label: "Boss",
    line: "Un méga boss en pleine vague, au deuxième palier.",
    snapshot: {
      ...FIGHT,
      run: { ...FIGHT.run!, remaining: 1 },
      boss: { name: "Le Roi putride", health: 12400, maxHealth: 18000, stage: 2, stages: 3, guarded: false },
    },
  },
  wave: {
    label: "Annonce",
    line: "Une vague qui commence, et où le joueur se tient.",
    snapshot: {
      ...FIGHT,
      run: { ...FIGHT.run!, wave: 48, remaining: 60, breakSeconds: null },
      announcement: {
        wave: 48,
        total: 500,
        headline: "Méga boss en fin de vague",
        standing: "Vous faites partie des 1 % de joueurs à avoir atteint cette vague",
      },
      players: [player(0, "Steellgold", 82, "up")],
    },
  },
  squad: {
    label: "Escouade",
    line: "Quatre joueurs, un boost, une arme à ramasser, une nouvelle.",
    snapshot: {
      ...FIGHT,
      players: [player(0, "Steellgold", 82, "up"), player(1, "Météore", 46, "up"), player(2, "Chasseur de vague", 100, "up"), player(3, "NovaKid", 0, "out")],
      boost: { multiplier: 2, seconds: 1981 },
      interact: { key: "F", label: "ramasser", detail: "AK-47 · Forêt ancienne" },
      notice: "Météore a relevé Chasseur de vague",
    },
  },
}

/** What can be added to any state, one at a time. */
export const EXTRAS = [
  { id: "hit", label: "Tir qui touche" },
  { id: "break", label: "Pause entre deux vagues" },
] as const
