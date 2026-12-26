/* The named quarters of the kingdom, as the minimap shows them. */
import { ZONES } from '../../data/kingdom-map.ts'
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

const KINDS: readonly (readonly [RegExp, ZoneKind])[] = [
  [/^Place/, 'square'],
  [/^Château|^Arène/, 'castle'],
  [/^Cathédrale|^Cimetière/, 'cathedral'],
  [/^Marché/, 'market'],
  [/militaire|extraction/, 'military'],
  [/^Usine|^Moulins/, 'industry'],
  [/^Gare/, 'station'],
]

const QUARTERS = ZONES.map(
  ({ name, rect }) =>
    [
      zone(KINDS.find(([of]) => of.test(name))?.[1] ?? 'town', name),
      rect,
    ] as const,
)

const TOWN = zone('town', 'Centre-ville')
const FOREST = zone('forest', 'Lisière')

export function zoneAt(x: number, z: number): Zone {
  const quarter = QUARTERS.find(
    ([, [x0, z0, x1, z1]]) => x >= x0! && x <= x1! && z >= z0! && z <= z1!,
  )
  if (quarter) return quarter[0]
  return inCity(x, z) ? TOWN : FOREST
}
