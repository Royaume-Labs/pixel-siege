/*
 * The finishes of a shot, won in the crates of the shop: the colours a shot
 * takes, and nothing else. A finish is for every weapon that shoots; it never
 * changes the shape of a flash or of a tracer, a kick, a casing nor a timing,
 * so `finishedEffects` only recolours what has a colour.
 */
import { deepFreeze } from "@/shared/utils/deep-freeze"
import type { ShotEffects } from "@/game/data/shot-effects"
import type { SkinRarity } from "@/game/data/skins"

export interface ShotFinish {
  id: string
  /** Display name (French). */
  name: string
  rarity: SkinRarity
  /** Core and outer of the flash, and the line of the tracer: 0xRRGGBB. */
  flashCore: number
  flashOuter: number
  tracer: number
}

export const SHOT_FINISHES: readonly ShotFinish[] = deepFreeze([
  { id: "ember", name: "Braise", rarity: "common", flashCore: 0xffd08a, flashOuter: 0xd9481c, tracer: 0xff7a2a },
  { id: "bone", name: "Os", rarity: "common", flashCore: 0xfffdf2, flashOuter: 0xcfc3a6, tracer: 0xe6dcc2 },
  { id: "ink", name: "Encre", rarity: "common", flashCore: 0xd6ddff, flashOuter: 0x24307a, tracer: 0x4a5fe0 },
  { id: "frost", name: "Givre", rarity: "rare", flashCore: 0xffffff, flashOuter: 0x9ae2ff, tracer: 0xd2f3ff },
  { id: "blood", name: "Sang", rarity: "rare", flashCore: 0xffdada, flashOuter: 0xc2102a, tracer: 0xe3122e },
  { id: "jade", name: "Jade", rarity: "rare", flashCore: 0xeafff4, flashOuter: 0x27b878, tracer: 0x5ee6a6 },
  { id: "gold", name: "Or", rarity: "epic", flashCore: 0xfff8dc, flashOuter: 0xf0ad16, tracer: 0xffd34d },
  { id: "water-lily", name: "Nénuphar", rarity: "epic", flashCore: 0xfff0f6, flashOuter: 0xf06aa8, tracer: 0xff8fc4 },
  { id: "brimstone", name: "Soufre", rarity: "epic", flashCore: 0xfaffb0, flashOuter: 0xb4cc14, tracer: 0xdcf22a },
  { id: "aurora", name: "Aurore", rarity: "legendary", flashCore: 0xeafff6, flashOuter: 0x2ad8a6, tracer: 0xff8fd0 },
  { id: "storm", name: "Tempête", rarity: "legendary", flashCore: 0xffffff, flashOuter: 0x8f9cff, tracer: 0xd6dcff },
  { id: "abyss", name: "Abîme", rarity: "legendary", flashCore: 0xe4d2ff, flashOuter: 0x4a0d8f, tracer: 0xa43bff },
])

const BY_RARITY: Readonly<Record<SkinRarity, readonly ShotFinish[]>> = deepFreeze({
  common: SHOT_FINISHES.filter(({ rarity }) => rarity === "common"),
  rare: SHOT_FINISHES.filter(({ rarity }) => rarity === "rare"),
  epic: SHOT_FINISHES.filter(({ rarity }) => rarity === "epic"),
  legendary: SHOT_FINISHES.filter(({ rarity }) => rarity === "legendary"),
})

/** The finish an id names, `undefined` for any other name. */
export const finishOf = (id: string): ShotFinish | undefined => SHOT_FINISHES.find((finish) => finish.id === id)

/** The finishes of a rarity, commonest first. */
export const finishesOf = (rarity: SkinRarity): readonly ShotFinish[] => BY_RARITY[rarity]

/** The looks made so far, by effects and by finish. */
const FINISHED = new WeakMap<ShotEffects, Map<ShotFinish, ShotEffects>>()

/**
 * The look of `effects` with the colours of `finish`: a flash or a tracer
 * that is `null` stays `null`, everything else is untouched. A weapon with
 * neither, a blade or a thrown weapon, gets its effects back as they are.
 * A look is made once for a pair of effects and finish, then kept and frozen:
 * a shot in the loop draws nothing new.
 */
export const finishedEffects = (effects: ShotEffects, finish: ShotFinish): ShotEffects => {
  if (!effects.flash && !effects.tracer) return effects

  let looks = FINISHED.get(effects)

  if (!looks) {
    looks = new Map()
    FINISHED.set(effects, looks)
  }

  const known = looks.get(finish)

  if (known) return known

  const look = Object.freeze({
    ...effects,
    flash: effects.flash && Object.freeze({ ...effects.flash, core: finish.flashCore, outer: finish.flashOuter }),
    tracer: effects.tracer && Object.freeze({ ...effects.tracer, colour: finish.tracer }),
  })

  looks.set(finish, look)

  return look
}
