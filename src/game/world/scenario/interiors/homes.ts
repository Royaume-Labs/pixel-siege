/* Homes: what each one is furnished with, room by room. */
import { at, room, type InteriorPlan } from './plan.ts'

/** 8.6 x 7.3: living room across the front, kitchen and bedroom behind. */
function house(): InteriorPlan {
  const living = room(0.3, 8.3, 0.3, 4.1)
  const kitchen = room(0.3, 4.45, 4.4, 7)
  const bedroom = room(4.75, 8.3, 4.4, 7)
  return {
    partitions: [
      { axis: 'u', at: 4.25, doors: [2.4, 6] },
      { axis: 'v', at: 4.6, doors: [], from: 4.4 },
    ],
    pieces: [
      living.left('furniture:tv-stand', 2.2),
      at('furniture:rug', 1.9, 2.1, 1),
      at('furniture:coffee-table', 1.75, 2.1, 1),
      at('furniture:sofa', 3.1, 2.1, 1),
      living.front('furniture:bookshelf', 1.3),
      living.left('furniture:floor-lamp', 3.7),
      at('furniture:dining-table', 6.7, 1.95),
      at('furniture:dining-chair', 6.2, 1.1, 2),
      at('furniture:dining-chair', 7.2, 1.1, 2),
      at('furniture:dining-chair', 6.2, 2.8),
      at('furniture:dining-chair', 7.2, 2.8),

      kitchen.back('furniture:fridge', 0.65),
      kitchen.back('furniture:kitchen-stove', 1.35),
      kitchen.back('furniture:kitchen-sink', 2.35),
      kitchen.back('furniture:lower-kitchen-cabinet', 3.5),
      at('furniture:microwave', 3.5, 6.65, 0, { y: 0.9 }),
      kitchen.left('furniture:washing-machine', 5),
      bedroom.back('furniture:double-bed', 7.52),
      bedroom.back('furniture:nightstand', 6.4),
      bedroom.left('furniture:wardrobe', 6.2),
    ],
    loot: [
      { u: 3.9, v: 5.3 },
      { u: 5.3, v: 0.8 },
    ],
  }
}

/** 6.8 x 5.8: one room with a hearth, the bed behind a wall. */
function cottage(): InteriorPlan {
  const main = room(0.3, 4.15, 0.3, 5.5)
  const bedroom = room(4.45, 6.5, 0.3, 5.5)
  return {
    partitions: [{ axis: 'v', at: 4.3, doors: [2.9] }],
    pieces: [
      main.left('furniture:wood-stove', 2.6),
      at('furniture:rocking-chair', 1.95, 3.9, 1),
      at('furniture:round-dining-table', 1.3, 1),
      main.back('furniture:kitchen-sink', 1),
      main.back('furniture:lower-kitchen-cabinet', 2.2),

      bedroom.back('furniture:single-bed', 5.95),
      bedroom.front('furniture:dresser', 5.7),
    ],
    loot: [
      { u: 3.6, v: 0.8 },
      { u: 4.95, v: 4.4 },
    ],
  }
}

/** 7.5 x 7.8: a family's ground floor, with the children's room. */
function twoStoreyHouse(): InteriorPlan {
  const living = room(0.3, 7.2, 0.3, 4.25)
  const children = room(0.3, 3.6, 4.55, 7.5)
  const parents = room(3.9, 7.2, 4.55, 7.5)
  return {
    partitions: [
      { axis: 'u', at: 4.4, doors: [2.6, 4.9] },
      { axis: 'v', at: 3.75, doors: [], from: 4.55 },
    ],
    pieces: [
      living.left('furniture:fireplace', 2.3),
      at('furniture:rug', 2.3, 2.3, 1),
      at('furniture:armchair', 2.02, 0.95, 1),
      at('furniture:ottoman', 2.9, 2.3, 1),
      living.right('furniture:piano', 2.2),
      living.front('furniture:shoe-rack', 6.4),
      children.back('furniture:bunk-bed-with-ladder', 0.95),
      children.back('furniture:toy-box', 3),
      children.left('furniture:nightstand', 4.9),
      parents.back('furniture:double-bed', 6.4),
      parents.left('furniture:wardrobe', 6.6),
    ],
    loot: [
      { u: 2.2, v: 6 },
      { u: 6.6, v: 3.6 },
    ],
  }
}

/** 7.2 x 10: deep and narrow, three rooms one behind the other. */
function townhouse(): InteriorPlan {
  const living = room(0.3, 6.9, 0.3, 3.55)
  const dining = room(0.3, 6.9, 3.85, 6.55)
  const bedroom = room(0.3, 6.9, 6.85, 9.7)
  return {
    partitions: [
      { axis: 'u', at: 3.7, doors: [5.6] },
      { axis: 'u', at: 6.7, doors: [1.5] },
    ],
    pieces: [
      living.left('furniture:leather-sofa', 1.9),
      at('furniture:coffee-table', 2.1, 1.9, 1),
      living.right('furniture:tv-stand', 1.6),
      living.front('furniture:bookshelf', 2),
      living.back('furniture:houseplant-in-pot', 3.6),
      dining.left('furniture:lower-kitchen-cabinet', 4.4),
      dining.left('furniture:kitchen-stove', 5.3),
      dining.back('furniture:fridge', 6.45),
      at('furniture:dining-table', 3.2, 5.35),

      at('furniture:dining-chair', 4.45, 5.35, 1),
      bedroom.back('furniture:double-bed', 4.3),
      bedroom.back('furniture:nightstand', 5.5),
      bedroom.right('furniture:wardrobe', 7.9),
    ],
    loot: [
      { u: 1, v: 9.2 },
      { u: 6.4, v: 0.8 },
    ],
  }
}

/** 12 x 8.8: two flats' worth of rooms around a shared living room. */
function semiHouse(): InteriorPlan {
  const living = room(0.3, 7.35, 0.3, 4.85)
  const study = room(7.65, 11.7, 0.3, 4.85)
  const kitchen = room(0.3, 4.05, 5.15, 8.5)
  const bathroom = room(4.35, 7.35, 5.15, 8.5)
  const bedroom = room(7.65, 11.7, 5.15, 8.5)
  return {
    partitions: [
      { axis: 'u', at: 5, doors: [2.6, 6, 8.8] },
      { axis: 'v', at: 7.5, doors: [2.5], to: 4.85 },
      { axis: 'v', at: 4.2, doors: [], from: 5.15 },
      { axis: 'v', at: 7.5, doors: [], from: 5.15 },
    ],
    pieces: [
      living.left('furniture:corner-sofa', 2.4),
      at('furniture:coffee-table', 3.4, 2.2, 1),
      at('furniture:rug', 3.2, 2.2, 1),
      at('furniture:armchair', 3.3, 0.85, 2),
      living.front('furniture:console-table', 1.6),
      living.back('furniture:grandfather-clock', 4.3),
      living.front('furniture:coat-rack', 4.6),
      study.back('furniture:metal-desk', 10.6),
      at('furniture:office-chair', 10.6, 3.35, 2),
      at('furniture:computer-monitor', 10.6, 4.35, 0, { y: 0.81 }),
      study.right('furniture:bookshelf', 1.4),
      study.right('furniture:bookshelf', 2.85),
      kitchen.back('furniture:kitchen-counter', 2),
      kitchen.left('furniture:fridge', 6.6),
      kitchen.left('furniture:kitchen-stove', 5.6),
      kitchen.right('furniture:washing-machine', 6.6),
      bathroom.back('furniture:bathtub', 5.3),
      bathroom.right('furniture:toilet', 6.4),
      bathroom.left('furniture:bathroom-sink', 6.4),
      bedroom.back('furniture:queen-bed', 10.4),
      bedroom.left('furniture:dresser', 7.6),
    ],
    loot: [
      { u: 8.2, v: 5.8 },
      { u: 8.2, v: 0.8 },
      { u: 6.6, v: 7.3 },
    ],
  }
}

/** 11.8 x 6: the farm kitchen is the big room. */
function farmhouse(): InteriorPlan {
  const kitchen = room(0.3, 7.65, 0.3, 5.7)
  const bedroom = room(7.95, 11.5, 0.3, 5.7)
  return {
    partitions: [{ axis: 'v', at: 7.8, doors: [2] }],
    pieces: [
      kitchen.left('furniture:fireplace', 2.8),
      at('furniture:rocking-chair', 2.3, 1.2, 1),
      kitchen.back('furniture:kitchen-counter', 2),
      kitchen.back('furniture:kitchen-stove', 4),
      kitchen.back('furniture:pantry-shelf-unit', 5.4),
      at('props:wooden-barrel', 2.1, 4.05),
      at('furniture:wooden-table', 4.6, 2.6),
      at('furniture:wooden-chair', 4.6, 1.5, 2),
      at('furniture:wooden-chair', 4.6, 3.7),
      at('furniture:wooden-chair', 3.5, 2.6, 3),
      at('furniture:wooden-chair', 5.7, 2.6, 1),
      bedroom.back('furniture:double-bed', 10.6),
      bedroom.back('furniture:nightstand', 9.4),
      bedroom.right('furniture:wardrobe', 2.4),
    ],
    loot: [
      { u: 8.6, v: 4.9 },
      { u: 7, v: 5 },
    ],
  }
}

/** 8.8 x 7.9: bunks, a stove and a table, as hunters leave it. */
function cabin(): InteriorPlan {
  const main = room(0.3, 8.5, 0.3, 4.85)
  const bunks = room(0.3, 8.5, 5.15, 7.6)
  return {
    partitions: [{ axis: 'u', at: 5, doors: [4.4] }],
    pieces: [
      main.left('furniture:wood-stove', 2.6),
      at('furniture:wooden-table', 6.2, 2.4),
      at('furniture:wooden-chair', 5.1, 2.4, 3),
      at('furniture:wooden-chair', 7.3, 2.4, 1),
      at('furniture:wooden-chair', 6.2, 3.5),
      main.front('furniture:coat-rack', 6),
      main.right('farm:farm-tool-rack', 2.4, { y: 0.4 }),
      main.front('props:wooden-crate', 7.8),
      bunks.left('furniture:bunk-bed-with-ladder', 6.5),
      bunks.right('furniture:bunk-bed-with-ladder', 6.5),
      bunks.back('furniture:metal-locker', 3),
      bunks.back('military:footlocker', 5.4),
    ],
    loot: [
      { u: 3.2, v: 6.9 },
      { u: 0.9, v: 0.9 },
    ],
  }
}

export const HOME_INTERIORS: Readonly<Record<string, InteriorPlan>> = {
  house: house(),
  cottage: cottage(),
  'two-storey-house': twoStoreyHouse(),
  townhouse: townhouse(),
  'semi-house': semiHouse(),
  farmhouse: farmhouse(),
  cabin: cabin(),
}
