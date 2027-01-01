export interface ClassWeapon {
  id: string
  name: string
  rarity: "common" | "uncommon" | "rare" | "epic" | "legendary"
  tunes: number
}

export interface ClassKit {
  slot: number
  name: string
  main: ClassWeapon
  side: ClassWeapon
}

/** The level at which each slot opens: the second at 10, the third at 20. */
export const SLOT_LEVELS: readonly number[] = [0, 10, 20]

export const CLASSES: readonly ClassKit[] = [
  {
    slot: 1,
    name: "Assaut",
    main: { id: "rifle", name: "M4A1", rarity: "rare", tunes: 5 },
    side: { id: "pistol", name: "GLOCK 17", rarity: "common", tunes: 1 },
  },
  {
    slot: 2,
    name: "Poings",
    main: { id: "smg", name: "MP5", rarity: "uncommon", tunes: 3 },
    side: { id: "compact-pistol", name: "P226", rarity: "common", tunes: 0 },
  },
  {
    slot: 3,
    name: "Prairie",
    main: { id: "shotgun", name: "REMINGTON 870", rarity: "common", tunes: 1 },
    side: { id: "machette", name: "MACHETTE", rarity: "common", tunes: 0 },
  },
]
