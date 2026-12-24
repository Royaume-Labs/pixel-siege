import { CIVIC_INTERIORS } from './civic.ts'
import { HOME_INTERIORS } from './homes.ts'
import type { InteriorPlan } from './plan.ts'
import { SHOP_INTERIORS } from './shops.ts'
import { WORK_INTERIORS } from './works.ts'

/** The scene of every building the player can walk into, by building id. */
export const INTERIORS: Readonly<Record<string, InteriorPlan>> = {
  ...HOME_INTERIORS,
  ...SHOP_INTERIORS,
  ...CIVIC_INTERIORS,
  ...WORK_INTERIORS,
}
