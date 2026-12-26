/*
 * The rest of the weapon catalogue . Each weapon behaves like one of the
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
}

const RIFLE = 'FUSIL D’ASSAUT'
const SMG = 'MITRAILLETTE'
const SHOTGUN = 'FUSIL À POMPE'
const SNIPER = 'FUSIL DE PRÉCISION'
const HEAVY = 'MITRAILLEUSE'
const PISTOL = 'PISTOLET'
const LAUNCHER = 'LANCEUR'
const MELEE = 'CORPS À CORPS'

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
    id: 'explosive-grenade-launcher',
    base: 'rocket',
    name: 'PÉTOIRE',
    type: LAUNCHER,
    cd: 1.1,
    rocket: blast(22, 6.5, 170),
    tier: 3,
  },
  {
    id: 'vector',
    base: 'smg',
    name: 'VECTOR',
    type: SMG,
    dmg: 12,
    cd: 0.055,
    mag: 33,
    ammoMax: 297,
    tier: 2,
  },
  {
    id: 'mossberg500',
    base: 'shotgun',
    name: 'MOSSBERG 500',
    type: SHOTGUN,
    dmg: 15,
    cd: 0.75,
    mag: 8,
    ammoMax: 56,
    reload: 2.2,
    tier: 1,
  },
  {
    id: 'm249',
    base: 'minigun',
    name: 'M249',
    type: HEAVY,
    dmg: 15,
    cd: 0.075,
    mag: 100,
    ammoMax: 400,
    reload: 3.4,
    moveMul: 0.78,
    tier: 3,
  },
  {
    id: 'machette',
    base: 'axe',
    name: 'MACHETTE',
    type: MELEE,
    dmg: 80,
    cd: 0.55,
    melee: { range: 3, arc: 1.5, knock: 9 },
    tier: 1,
  },
  {
    id: 'katana',
    base: 'axe',
    name: 'KATANA',
    type: MELEE,
    dmg: 110,
    cd: 0.6,
    melee: { range: 3.4, arc: 1.7, knock: 8 },
    tier: 3,
  },
  {
    id: 'hache',
    base: 'axe',
    name: 'HACHE',
    type: MELEE,
    dmg: 140,
    cd: 0.95,
    melee: { range: 3, arc: 1.4, knock: 14 },
    tier: 2,
  },
]
