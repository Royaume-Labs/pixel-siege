import type { HudSnapshot } from './hud-types.ts'

const COMMON = { name: 'COMMUN', color: '#cfc7e6' }
const RARE = { name: 'RARE', color: '#5aa9ff' }
const EPIC = { name: 'ÉPIQUE', color: '#c07dff' }

/**
 * Placeholder HUD snapshot shown until the game-facing HUD bridge publishes
 * live data. Every value is display copy or a neutral sample: no gameplay
 * rule is computed here.
 */
export const HUD_PLACEHOLDER_SNAPSHOT: Readonly<HudSnapshot> =
  Object.freeze<HudSnapshot>({
    heading: 345,
    run: {
      wave: 4,
      waveCount: 10,
      score: 12460,
      kills: 37,
      difficulty: 'NORMAL',
      seed: 'ROYAUME',
    },
    objectives: [
      { label: 'Éliminer la vague (7 restants)', done: false },
      { label: 'Ouvrir un coffre', done: true },
    ],
    vitals: {
      health: { current: 72, max: 100 },
      shield: { active: false, cooldown: 0, charge: 1 },
    },
    abilities: [
      { key: 'MAJ', label: 'BOOST', cooldown: 1.4 },
      { key: 'E', label: 'BOUCLIER', cooldown: 0 },
      { key: 'ESPACE', label: '×2 SUPER SAUT', cooldown: 0 },
    ],
    weapons: {
      activeSlot: 0,
      items: [
        {
          name: 'PULSE-R',
          type: "FUSIL D'ASSAUT",
          model: 'assault-rifle',
          rarity: RARE,
          magazine: 24,
          reserve: 120,
        },
        {
          name: 'ÉCLATEUR',
          type: 'FUSIL À POMPE',
          model: 'shotgun',
          rarity: EPIC,
          magazine: 6,
          reserve: 18,
        },
        { name: 'TRANCHOIR', type: 'MÊLÉE', model: 'knife', rarity: COMMON },
      ],
    },
    minimap: {
      walls: [
        { x: 20, y: 18, width: 26, height: 3 },
        { x: 20, y: 18, width: 3, height: 22 },
        { x: 86, y: 24, width: 22, height: 18 },
        { x: 26, y: 86, width: 18, height: 24 },
        { x: 84, y: 92, width: 30, height: 3 },
      ],
      chests: [
        { x: 34, y: 30, content: 'weapon' },
        { x: 100, y: 104, content: 'supply' },
      ],
      enemies: [
        { x: 92, y: 62, type: 'grunt' },
        { x: 70, y: 34, type: 'spitter' },
        { x: 46, y: 74, type: 'drone' },
      ],
    },
    crosshair: { spread: 0.2 },
  })
