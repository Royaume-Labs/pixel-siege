/* The named quarters of the kingdom, as the minimap shows them. */
import { inCity } from './ground.ts'

export type ZoneKind =
  | 'town'
  | 'square'
  | 'castle'
  | 'cathedral'
  | 'market'
  | 'military'
  | 'industry'
  | 'station'
  | 'forest'

export interface Zone {
  kind: ZoneKind
  name: string
}

const zone = (kind: ZoneKind, name: string): Zone =>
  Object.freeze({ kind, name })

/** Ground rectangles as [x0, z0, x1, z1], the ones the town plan keeps free. */
const QUARTERS: readonly (readonly [Zone, number, number, number, number])[] = [
  [zone('square', 'Place du Lion'), -48, -48, 48, 62],
  [zone('castle', 'Château'), -200, -440, 200, -135],
  [zone('cathedral', 'Cathédrale'), -210, -70, -110, 45],
  [zone('market', 'Marché royal'), 70, -20, 170, 70],
  [zone('industry', 'Usine'), -380, 230, -270, 360],
  [zone('station', 'Gare'), -170, 420, 80, 500],
  [zone('military', 'Zone militaire'), 200, 220, 330, 340],
  [zone('military', "Base d'extraction"), 380, 380, 560, 540],
]

const TOWN = zone('town', 'Centre-ville')
const FOREST = zone('forest', 'Lisière')

export function zoneAt(x: number, z: number): Zone {
  const quarter = QUARTERS.find(
    ([, x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1,
  )
  if (quarter) return quarter[0]
  return inCity(x, z) ? TOWN : FOREST
}
