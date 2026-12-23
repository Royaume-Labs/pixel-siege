import type {
  BuildingSpec,
  Furniture,
  InteriorPlan,
  ScenarioSpec,
} from './types.ts'

/*
 * Buildings and scenarios of the generated maps. Sizes are real metres. A
 * building whose model is not produced yet is drawn as a grey box of the same
 * size, so adding the model later never moves a wall.
 */

const item = (
  kind: string,
  [width, depth, height]: [number, number, number],
  u: number,
  v: number,
): Furniture => ({ kind, width, depth, height, u, v })

const BED: [number, number, number] = [1, 2, 0.6]
const SHELF: [number, number, number] = [2.4, 0.6, 1.9]
const DESK: [number, number, number] = [1.6, 0.8, 0.8]
const CRATE: [number, number, number] = [1.2, 1.2, 1.2]

const SOFA: [number, number, number] = [2.1, 0.9, 0.95]
const COUNTER: [number, number, number] = [2, 0.6, 0.9]
const FRIDGE: [number, number, number] = [0.7, 0.7, 1.75]
const WARDROBE: [number, number, number] = [1.2, 0.6, 2.05]
const CHAIR: [number, number, number] = [0.6, 0.6, 1.05]
const FLOOR_LAMP: [number, number, number] = [0.5, 0.5, 1.6]
const TELEVISION: [number, number, number] = [1.4, 0.5, 1.4]
const VENDING: [number, number, number] = [1.1, 0.75, 1.85]

/** A shop, a cafe or an office: counter in front, shelves and seats behind. */
const SHOP: InteriorPlan = {
  partitions: [{ axis: 'v', at: 0.72, doors: [0.8] }],
  furniture: [
    item('counter', COUNTER, 0.22, 0.35),
    item('cabinet', SHELF, 0.3, 0.64),
    item('table', DESK, 0.74, 0.4),
    item('chair', CHAIR, 0.74, 0.25),
    item('fridge', FRIDGE, 0.1, 0.9),
    item('crate', CRATE, 0.82, 0.86),
    item('vending-machine', VENDING, 0.9, 0.6),
  ],
  loot: [
    { u: 0.45, v: 0.88 },
    { u: 0.9, v: 0.15 },
  ],
}

const HOME: InteriorPlan = {
  partitions: [{ axis: 'u', at: 0.55, doors: [0.3] }],
  furniture: [
    item('bed', BED, 0.82, 0.8),
    item('table', DESK, 0.75, 0.25),
    item('chair', CHAIR, 0.75, 0.4),
    item('sofa', SOFA, 0.25, 0.45),
    item('counter', COUNTER, 0.2, 0.92),
    item('fridge', FRIDGE, 0.45, 0.92),
    item('wardrobe', WARDROBE, 0.68, 0.92),
    item('television', TELEVISION, 0.25, 0.1),
    item('floor-lamp', FLOOR_LAMP, 0.08, 0.6),
  ],
  loot: [
    { u: 0.12, v: 0.85 },
    { u: 0.88, v: 0.12 },
  ],
}

const WARD: InteriorPlan = {
  partitions: [
    { axis: 'u', at: 0.45, doors: [0.4] },
    { axis: 'v', at: 0.66, doors: [0.2, 0.8] },
  ],
  furniture: [
    item('bed', BED, 0.12, 0.62),
    item('bed', BED, 0.12, 0.86),
    item('bed', BED, 0.36, 0.86),
    item('bed', BED, 0.88, 0.62),
    item('bed', BED, 0.88, 0.86),
    item('desk', DESK, 0.2, 0.2),
    item('cabinet', SHELF, 0.8, 0.08),
  ],
  loot: [
    { u: 0.64, v: 0.88 },
    { u: 0.1, v: 0.35 },
    { u: 0.9, v: 0.35 },
  ],
}

const DEPOT: InteriorPlan = {
  partitions: [],
  furniture: [
    item('rack', SHELF, 0.25, 0.4),
    item('rack', SHELF, 0.25, 0.7),
    item('rack', SHELF, 0.75, 0.4),
    item('rack', SHELF, 0.75, 0.7),
    item('crate', CRATE, 0.5, 0.85),
  ],
  loot: [
    { u: 0.08, v: 0.92 },
    { u: 0.92, v: 0.92 },
    { u: 0.5, v: 0.55 },
  ],
}

function building(
  id: string,
  name: string,
  [width, depth, height]: [number, number, number],
  interior: InteriorPlan | null = null,
): BuildingSpec {
  return { id, name, width, depth, height, interior }
}

export const BUILDING_SPECS: Readonly<Record<string, BuildingSpec>> =
  Object.fromEntries(
    [
      building('hospital', 'Hôpital', [12.2, 13.1, 18.1], WARD),
      building('clinic', 'Clinique', [7.2, 9.3, 4.3], WARD),
      building('police-station', 'Commissariat', [11.5, 9.9, 12.8], WARD),
      building('house', 'Maison', [8.6, 7.3, 6], HOME),
      building('cottage', 'Chaumière', [6.8, 5.8, 6.6], HOME),
      building('supermarket', 'Supermarché', [14.5, 16.4, 8.5], DEPOT),
      building('warehouse', 'Entrepôt', [17.3, 14.6, 6.8], DEPOT),
      building('hangar', 'Hangar', [17.3, 14.6, 6.8], DEPOT),
      building('apartment-block', 'Immeuble', [12.6, 11.7, 13.6]),
      building('water-tower', 'Château d’eau', [6, 6, 12]),
      building('factory', 'Usine', [16.7, 16.9, 8.8]),
      building('bunker', 'Bunker', [6.8, 5.2, 3.5]),
      building('train-station', 'Gare', [12, 8, 4], HOME),
      // Sizes of the models, so that none is stretched.
      building('tower', 'Tour', [12.2, 11.5, 28]),
      building('office-building', 'Bureaux', [7.2, 6.6, 12]),
      building('office-tower', 'Tour de bureaux', [6, 6, 26]),
      building('bank', 'Banque', [12.5, 10.6, 9.5], SHOP),
      building('hotel', 'Hôtel', [10.5, 9.7, 13], SHOP),
      building('corner-shop', 'Épicerie', [7.9, 7.4, 8.5], SHOP),
      building('bakery', 'Boulangerie', [6.7, 6.5, 8], SHOP),
      building('cafe', 'Café', [8, 9.6, 6.7], SHOP),
      building('restaurant', 'Restaurant', [10.8, 12, 6.6], SHOP),
      building('bar', 'Bar', [9.4, 8.2, 7.6], SHOP),
      building('cinema', 'Cinéma', [13, 12.8, 13.4]),
      building('library', 'Bibliothèque', [12, 14.4, 9.1], SHOP),
      building('post-office', 'Poste', [9, 9.1, 9.4], SHOP),
      building('two-storey-house', 'Maison à étage', [7.5, 7.8, 9.3], HOME),
      building('townhouse', 'Maison de ville', [7.2, 10, 12.7], HOME),
      building('semi-house', 'Maison jumelée', [12, 8.8, 9.9], HOME),
      building('farmhouse', 'Ferme', [11.8, 6, 8], HOME),
      building('barn', 'Grange', [7.8, 9.3, 8.1], DEPOT),
      building('cabin', 'Cabane', [8.8, 7.9, 6.1], HOME),
      building('church', 'Église', [9, 19.7, 21.6]),
      building('repair-garage', 'Garage', [9.7, 8.6, 6.1], DEPOT),
    ].map((spec) => [spec.id, spec]),
  )

export const SCENARIOS: readonly ScenarioSpec[] = [
  {
    id: 'abandoned-hospital',
    name: 'Hôpital abandonné',
    landmark: 'hospital',
    buildings: ['clinic', 'house', 'apartment-block', 'cottage'],
    props: ['tree', 'wreck', 'barrel', 'rock'],
  },
  {
    id: 'freight-yard',
    name: 'Zone de fret',
    landmark: 'warehouse',
    buildings: ['warehouse', 'factory', 'water-tower', 'house'],
    props: ['container', 'crate', 'barrel', 'wreck'],
  },
  {
    id: 'military-outpost',
    name: 'Poste militaire',
    landmark: 'hangar',
    buildings: ['bunker', 'hangar', 'police-station', 'water-tower'],
    props: ['crate', 'barrel', 'container', 'rock'],
  },
  {
    id: 'lost-village',
    name: 'Village perdu',
    landmark: 'police-station',
    buildings: ['house', 'cottage', 'house', 'water-tower'],
    props: ['tree', 'tree', 'rock', 'crate'],
  },
  {
    id: 'market-district',
    name: 'Quartier marchand',
    landmark: 'supermarket',
    buildings: ['house', 'apartment-block', 'police-station', 'clinic'],
    props: ['wreck', 'barrel', 'crate', 'tree'],
  },
]

/** Size of each scattered prop: width, height, depth in metres. */
export const PROP_SIZES: Readonly<Record<string, [number, number, number]>> = {
  tree: [0.8, 5, 0.8],
  palm: [0.5, 7, 0.5],
  rock: [1.8, 1.1, 1.6],
  barrel: [0.7, 1.1, 0.7],
  crate: [1.2, 1.2, 1.2],
  container: [6, 2.6, 2.4],
  wreck: [4.2, 1.5, 1.9],
  lamp: [0.25, 4.5, 0.25],
  bush: [0.9, 1, 0.9],
  car: [4.4, 1.5, 1.9],
  bench: [1.8, 0.9, 0.6],
  bin: [0.6, 1, 0.6],
  hydrant: [0.4, 0.8, 0.4],
  mailbox: [0.5, 1.2, 0.5],
  'bus-shelter': [3, 2.4, 1],
  'traffic-light': [0.5, 4.6, 0.5],
  'park-lamp': [0.5, 4.7, 0.5],
  floodlight: [1.5, 13, 1.5],
  atm: [1.5, 2.2, 0.7],
  'neon-sign': [0.7, 5, 0.5],
  'burning-barrel': [0.8, 1, 0.8],
  campfire: [1, 0.4, 1],
}
