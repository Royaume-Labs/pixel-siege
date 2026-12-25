import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

/** One load a weapon can switch to, with what its hits add. */
export interface WeaponMode {
  id: string
  /** Display name (French). */
  name: string
  /** Colour of its jet. */
  colour: number
  effects: readonly { type: string; [setting: string]: unknown }[]
}

/** The sauces of the sauce launcher; a new one is one more entry. */
const SAUCES: readonly WeaponMode[] = [
  {
    id: 'mustard',
    name: 'MOUTARDE',
    colour: 0xe8b820,
    effects: [{ type: 'bind', buildup: 0.25, duration: 7 }],
  },
  {
    id: 'ketchup',
    name: 'KETCHUP',
    colour: 0xd02818,
    effects: [{ type: 'area', radius: 2, damageFactor: 0.5 }],
  },
  {
    id: 'cheese',
    name: 'FROMAGE',
    colour: 0xffd25a,
    effects: [{ type: 'bind', buildup: 0.6, duration: 3 }],
  },
  {
    id: 'mayonnaise',
    name: 'MAYONNAISE',
    colour: 0xf4efd8,
    effects: [{ type: 'area', status: 'slip', radius: 0.5, duration: 4 }],
  },
  {
    id: 'barbecue',
    name: 'BARBECUE',
    colour: 0x6b3b24,
    effects: [{ type: 'area', status: 'blind', radius: 2.5, duration: 1.5 }],
  },
  {
    id: 'hot',
    name: 'PIQUANTE',
    colour: 0xff5a14,
    effects: [
      { type: 'area', status: 'burn', radius: 0.5, duration: 3, damage: 4 },
    ],
  },
  {
    id: 'green',
    name: 'VERTE',
    colour: 0x4fc43a,
    effects: [{ type: 'area', status: 'blind', radius: 0.5, duration: 2 }],
  },
]

/** Loads of the weapons that have several, by weapon id. */
export const WEAPON_MODES: Readonly<Record<string, readonly WeaponMode[]>> =
  deepFreeze({ 'sauce-launcher': SAUCES })

/** Colours that burst where the shots of the festive weapons land. */
export const WEAPON_SPARKS: Readonly<Record<string, readonly number[]>> =
  deepFreeze({
    'confetti-cannon': [0xff4fa0, 0xffe14a, 0x3ad8ff, 0x62e04a],
    'magic-wand': [0xc58bff, 0xffffff, 0xffd86b],
  })
