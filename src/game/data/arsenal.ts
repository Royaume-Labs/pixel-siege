/*
 * The rest of the weapon catalogue (#105). Each weapon behaves like one of the
 * `base` weapons of `weapons.ts`, with its own numbers: its delivery, trigger,
 * sounds and recoil pose are those of the base.
 */
export interface ArsenalEntry {
  /** Slug of the catalogue, which is also the name of its model. */
  id: string
  base: string
  name: string
  type: string
  dmg?: number
  cd?: number
  mag?: number
  ammoMax?: number
  reload?: number
  spread?: number
  pellets?: number
  tier?: number
  moveMul?: number
  zoom?: number
  pierce?: number
  color?: string
  /** Blast of a launcher. */
  rocket?: { speed: number; radius: number; dmg: number }
  melee?: { range: number; arc: number; knock: number }
  thrown?: { radius: number }
  /** Its hits wrap the target and slow it down. */
  binds?: boolean
  /** What its hits do on top of the damage of its base. */
  effects?: readonly { type: string; [setting: string]: unknown }[]
  /** How its projectile behaves on contact, instead of bursting. */
  projectile?: {
    stick?: number
    remote?: boolean
    bounces?: number
    /** A charge that waits bursts when a monster comes this close. */
    proximity?: number
    /** Seconds it stays planted after its hit. */
    lodge?: number
    /** Replaces the delivery of its base, for a round that flies. */
    type?: string
    speed?: number
    gravity?: number
    life?: number
    minY?: number
  }
  /** Rounds found at once; the clip holds them all. */
  pack?: number
}

const RIFLE = 'FUSIL D’ASSAUT'
const SMG = 'MITRAILLETTE'
const SHOTGUN = 'FUSIL À POMPE'
const SNIPER = 'FUSIL DE PRÉCISION'
const HEAVY = 'MITRAILLEUSE'
const PISTOL = 'PISTOLET'
const LAUNCHER = 'LANCEUR'
const MELEE = 'CORPS À CORPS'
const THROWN = 'ARME DE JET'
const ODD = 'ARME INSOLITE'

const blast = (speed: number, radius: number, dmg: number) => ({
  speed,
  radius,
  dmg,
})

export const ARSENAL: readonly ArsenalEntry[] = [
  {
    id: 'heavy-assault-rifle',
    base: 'rifle',
    name: 'MASTODONTE',
    type: RIFLE,
    dmg: 29,
    cd: 0.13,
    mag: 40,
    reload: 2.1,
    moveMul: 0.92,
    tier: 2,
  },
  {
    id: 'burst-rifle',
    base: 'rifle',
    name: 'TRIPLETTE',
    type: RIFLE,
    dmg: 24,
    cd: 0.09,
    spread: 0.008,
    tier: 2,
  },
  {
    id: 'battle-rifle',
    base: 'sniper',
    name: 'VÉTÉRAN',
    type: RIFLE,
    dmg: 70,
    cd: 0.32,
    mag: 20,
    ammoMax: 120,
    zoom: 1.6,
    pierce: 1,
    tier: 2,
  },
  {
    id: 'tactical-carbine',
    base: 'rifle',
    name: 'BELETTE',
    type: RIFLE,
    dmg: 19,
    cd: 0.09,
    reload: 1.3,
    tier: 1,
  },
  {
    id: 'high-capacity-machine-gun',
    base: 'smg',
    name: 'FRELON',
    type: SMG,
    mag: 60,
    ammoMax: 360,
    reload: 2.2,
    tier: 2,
  },
  {
    id: 'suppressed-machine-gun',
    base: 'smg',
    name: 'CHUCHOTEUSE',
    type: SMG,
    dmg: 16,
    cd: 0.085,
    spread: 0.014,
    tier: 2,
  },
  {
    id: 'double-barrel-shotgun',
    base: 'shotgun',
    name: 'JUMELLE',
    type: SHOTGUN,
    dmg: 16,
    cd: 0.3,
    mag: 2,
    pellets: 12,
    reload: 1.6,
    tier: 1,
  },
  {
    id: 'semi-automatic-shotgun',
    base: 'shotgun',
    name: 'CASTOR',
    type: SHOTGUN,
    cd: 0.4,
    mag: 7,
    tier: 2,
  },
  {
    id: 'automatic-shotgun',
    base: 'shotgun',
    name: 'TAMBOUR',
    type: SHOTGUN,
    dmg: 11,
    cd: 0.28,
    mag: 20,
    ammoMax: 80,
    reload: 2.6,
    moveMul: 0.9,
    tier: 3,
  },
  {
    id: 'semi-automatic-sniper-rifle',
    base: 'sniper',
    name: 'MILAN',
    type: SNIPER,
    dmg: 110,
    cd: 0.45,
    mag: 10,
    tier: 3,
  },
  {
    id: 'anti-materiel-rifle',
    base: 'sniper',
    name: 'ENCLUME',
    type: SNIPER,
    dmg: 320,
    cd: 1.4,
    mag: 5,
    ammoMax: 25,
    reload: 3,
    pierce: 5,
    moveMul: 0.75,
    tier: 4,
  },
  {
    id: 'heavy-sniper-rifle',
    base: 'sniper',
    name: 'CONDOR',
    type: SNIPER,
    dmg: 240,
    cd: 1.2,
    mag: 5,
    moveMul: 0.82,
    zoom: 3,
    tier: 4,
  },
  {
    id: 'high-rate-machine-gun',
    base: 'minigun',
    name: 'CIGALE',
    type: HEAVY,
    dmg: 11,
    cd: 0.045,
    mag: 120,
    ammoMax: 360,
    spread: 0.05,
    moveMul: 0.85,
    tier: 2,
  },
  {
    id: 'belt-fed-machine-gun',
    base: 'minigun',
    name: 'CHENILLE',
    type: HEAVY,
    dmg: 17,
    cd: 0.075,
    mag: 150,
    ammoMax: 450,
    reload: 4,
    moveMul: 0.75,
    tier: 3,
  },
  {
    id: 'heavy-machine-gun',
    base: 'minigun',
    name: 'BUFFLE',
    type: HEAVY,
    dmg: 30,
    cd: 0.12,
    mag: 80,
    ammoMax: 240,
    reload: 3.6,
    spread: 0.02,
    moveMul: 0.65,
    tier: 3,
  },
  {
    id: 'semi-automatic-pistol',
    base: 'pistol',
    name: 'PIC-VERT',
    type: PISTOL,
    dmg: 22,
    cd: 0.18,
    mag: 17,
    ammoMax: 119,
    tier: 1,
  },
  {
    id: 'magnum-revolver',
    base: 'pistol',
    name: 'GROS SIX',
    type: 'REVOLVER',
    dmg: 90,
    cd: 0.6,
    mag: 6,
    ammoMax: 48,
    reload: 2,
    pierce: 1,
    tier: 2,
  },
  {
    id: 'compact-pistol',
    base: 'pistol',
    name: 'PUCE',
    type: PISTOL,
    dmg: 18,
    cd: 0.2,
    mag: 8,
    reload: 0.6,
    tier: 0,
  },
  {
    id: 'rotary-grenade-launcher',
    base: 'rocket',
    name: 'BARILLET',
    type: LAUNCHER,
    cd: 0.7,
    mag: 6,
    ammoMax: 18,
    reload: 3,
    rocket: blast(24, 4, 100),
    tier: 3,
  },
  {
    id: 'explosive-grenade-launcher',
    base: 'rocket',
    name: 'PÉTOIRE',
    type: LAUNCHER,
    cd: 1.1,
    rocket: blast(22, 6.5, 170),
    tier: 3,
  },
  {
    id: 'baseball-bat',
    base: 'axe',
    name: 'BATTE',
    type: MELEE,
    dmg: 70,
    cd: 0.7,
    melee: { range: 3, arc: 1.6, knock: 14 },
    tier: 1,
  },
  {
    id: 'fly-swatter',
    base: 'axe',
    name: 'TAPETTE',
    type: MELEE,
    dmg: 25,
    cd: 0.3,
    melee: { range: 2.6, arc: 1.4, knock: 5 },
    tier: 0,
  },
  {
    id: 'toilet-paper-roller',
    base: 'axe',
    name: 'ROULEAU',
    type: MELEE,
    dmg: 12,
    cd: 0.4,
    melee: { range: 3.2, arc: 1.8, knock: 2 },
    binds: true,
    tier: 1,
  },
  {
    id: 'smoke-grenade',
    effects: [{ type: 'area', status: 'blind', radius: 6, duration: 6 }],
    base: 'grenade',
    name: 'BROUILLARD',
    type: THROWN,
    dmg: 20,
    thrown: { radius: 6 },
    tier: 1,
  },
  {
    id: 'sticky-bomb',
    projectile: { stick: 2 },
    base: 'grenade',
    name: 'VENTOUSE',
    type: THROWN,
    dmg: 180,
    ammoMax: 4,
    thrown: { radius: 4 },
    tier: 3,
  },
  {
    id: 'remote-explosive',
    projectile: { stick: 120, remote: true },
    base: 'grenade',
    name: 'PÉTARD',
    type: THROWN,
    dmg: 240,
    ammoMax: 3,
    thrown: { radius: 5.5 },
    tier: 3,
  },
  {
    id: 'shuriken',
    projectile: {
      type: 'projectile',
      speed: 45,
      gravity: 8,
      life: 3,
      minY: 0.05,
      lodge: 20,
    },
    base: 'pistol',
    name: 'ÉTOILE',
    type: THROWN,
    dmg: 34,
    cd: 0.3,
    mag: 16,
    ammoMax: 64,
    pack: 16,
    tier: 1,
  },
  {
    id: 'toilet-paper-launcher',
    base: 'rocket',
    name: 'MOMIE',
    type: ODD,
    dmg: 15,
    cd: 0.6,
    mag: 6,
    ammoMax: 30,
    rocket: blast(30, 2.5, 20),
    binds: true,
    tier: 2,
  },
  {
    id: 'plunger-launcher',
    base: 'rocket',
    name: 'DÉBOUCHEUR',
    type: ODD,
    cd: 0.7,
    mag: 4,
    ammoMax: 24,
    rocket: blast(30, 1.2, 110),
    tier: 1,
  },
  {
    id: 'water-balloon-launcher',
    effects: [
      { type: 'area', radius: 3.5, status: 'bind', buildup: 0.5, duration: 3 },
    ],
    base: 'rocket',
    name: 'SPLASH',
    type: ODD,
    cd: 0.5,
    mag: 6,
    ammoMax: 36,
    rocket: blast(22, 3, 45),
    tier: 1,
  },
  {
    id: 'magic-wand',
    base: 'tesla',
    name: 'BAGUETTE',
    type: ODD,
    dmg: 24,
    tier: 2,
  },
  {
    id: 'banana-launcher',
    projectile: { stick: 20, proximity: 1.4 },
    effects: [{ type: 'area', status: 'slip', radius: 2.5, duration: 5 }],
    base: 'rocket',
    name: 'RÉGIME',
    type: ODD,
    cd: 0.6,
    mag: 5,
    ammoMax: 30,
    rocket: blast(26, 2.5, 80),
    tier: 1,
  },
  {
    id: 'drain-unclogger-cannon',
    base: 'rocket',
    name: 'PLOMBIER',
    type: ODD,
    cd: 1,
    rocket: blast(28, 3, 130),
    tier: 2,
  },
  {
    id: 'sauce-launcher',
    base: 'flamer',
    name: 'SAUCIÈRE',
    type: ODD,
    dmg: 9,
    color: '#e8b820',
    tier: 1,
  },
  {
    id: 'ketchup-launcher',
    effects: [{ type: 'area', radius: 2, damageFactor: 0.5 }],
    base: 'flamer',
    name: 'KETCHUP',
    type: ODD,
    dmg: 9,
    color: '#d02818',
    tier: 1,
  },
  {
    id: 'snowball-launcher',
    base: 'rocket',
    name: 'AVALANCHE',
    type: ODD,
    cd: 0.35,
    mag: 10,
    ammoMax: 60,
    rocket: blast(34, 1.8, 40),
    binds: true,
    tier: 1,
  },
  {
    id: 'confetti-cannon',
    base: 'shotgun',
    name: 'KERMESSE',
    type: ODD,
    dmg: 8,
    pellets: 18,
    spread: 0.12,
    tier: 1,
  },
  {
    id: 'fart-cannon',
    base: 'rocket',
    name: 'PROUT-X',
    type: ODD,
    cd: 0.9,
    rocket: blast(16, 5, 60),
    tier: 2,
  },
  {
    id: 'duck-launcher',
    projectile: { bounces: 2, stick: 8, proximity: 1.4 },
    base: 'rocket',
    name: 'COIN-COIN',
    type: ODD,
    cd: 0.45,
    mag: 8,
    ammoMax: 40,
    rocket: blast(20, 2, 55),
    tier: 1,
  },
  {
    id: 'shrink-ray-cannon',
    effects: [
      { type: 'bind', buildup: 0.3, duration: 6, status: 'bind' },
      { type: 'area', status: 'shrink', radius: 0.5, duration: 8 },
    ],
    base: 'railgun',
    name: 'RIKIKI',
    type: ODD,
    dmg: 120,
    tier: 3,
  },
  {
    id: 'propulsion-cannon',
    effects: [{ type: 'push', radius: 7, strength: 16 }],
    base: 'rocket',
    name: 'BOURRASQUE',
    type: ODD,
    cd: 0.8,
    rocket: blast(40, 7, 50),
    tier: 2,
  },
  {
    id: 'disco-ray',
    effects: [{ type: 'area', status: 'dance', radius: 0.2, duration: 2.5 }],
    base: 'tesla',
    name: 'BOULE À FACETTES',
    type: ODD,
    dmg: 20,
    color: '#ff4ad0',
    tier: 3,
  },
  {
    id: 'bubble-gun',
    effects: [{ type: 'area', status: 'float', radius: 0.2, duration: 1 }],
    base: 'smg',
    name: 'BULLE',
    type: ODD,
    dmg: 9,
    cd: 0.1,
    spread: 0.06,
    color: '#7ad8ff',
    tier: 0,
  },
]
