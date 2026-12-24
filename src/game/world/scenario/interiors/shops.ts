/* Shops and places to eat and drink. */
import { at, room, type InteriorPlan } from './plan.ts'

/** 8 x 9.6: counter on the left, round tables, a small back kitchen. */
function cafe(): InteriorPlan {
  const hall = room(0.3, 7.7, 0.3, 6.85)
  const back = room(0.3, 7.7, 7.15, 9.3)
  const tables = [
    [5.9, 1.8],
    [5.9, 3.2],
    [2.2, 1.8],
  ]
  return {
    partitions: [{ axis: 'u', at: 7, doors: [6.4] }],
    pieces: [
      at('retail:cafe-counter', 2.4, 5.2),
      hall.left('retail:cafe-display-fridge', 3.3),
      ...tables.flatMap(([u, v]) => [
        at('retail:cafe-table-round', u, v),
        at('retail:cafe-chair-bistro', u - 0.75, v, 3),
        at('retail:cafe-chair-bistro', u + 0.75, v, 1),
      ]),
      at('retail:cafe-menu-board', 1.1, 5.1, 0, { y: 1.2 }),
      hall.right('furniture:houseplant-in-pot', 5),
      back.back('retail:bakery-rack', 1.4),
      back.back('furniture:kitchen-sink', 3.1),
      back.back('furniture:fridge', 4.4),
    ],
    loot: [
      { u: 0.9, v: 6.3 },
      { u: 0.9, v: 8.5 },
    ],
  }
}

/** 10.8 x 12: host stand, booths and tables, kitchen across the back. */
function restaurant(): InteriorPlan {
  const hall = room(0.3, 10.5, 0.3, 7.25)
  const kitchen = room(0.3, 10.5, 7.55, 11.7)
  return {
    partitions: [{ axis: 'u', at: 7.4, doors: [8.8] }],
    pieces: [
      at('leisure:restaurant-host-stand', 3.6, 1.6),
      hall.left('leisure:restaurant-booth', 1.75),
      hall.left('leisure:restaurant-booth', 4.6),
      hall.right('leisure:restaurant-booth', 2.2),
      at('leisure:restaurant-table-square', 5.4, 4.2),
      at('furniture:dining-chair', 5.4, 2.85, 2),
      at('furniture:dining-chair', 5.4, 5.55),
      at('leisure:restaurant-wine-cooler', 9.8, 5),
      hall.back('leisure:restaurant-bar-counter', 5.4),
      kitchen.back('leisure:restaurant-stove-line', 3),
      kitchen.back('leisure:restaurant-fryer', 6.3),
      kitchen.back('leisure:restaurant-grill', 8.2),
      kitchen.back('leisure:restaurant-extractor-hood-large', 3.3, { y: 2.2 }),
      at('leisure:restaurant-prep-table', 3.6, 9.2),
      kitchen.right('furniture:kitchen-sink', 10.4),
    ],
    loot: [
      { u: 0.9, v: 8.2 },
      { u: 7.6, v: 0.8 },
    ],
  }
}

/** 9.4 x 8.2: a pub with its bar, pool table and jukebox. */
function bar(): InteriorPlan {
  const hall = room(0.3, 9.1, 0.3, 7.9)
  return {
    partitions: [],
    pieces: [
      at('leisure:pub-bar-counter', 2.9, 5.4),
      hall.back('leisure:pub-tap-rack', 2.9),
      at('leisure:pub-stool-row', 3.7, 3.9, 2),
      at('leisure:pub-pool-table', 6.9, 3.2, 1),
      hall.right('leisure:pub-jukebox', 6),
      hall.back('leisure:pub-dartboard', 7.2),
      hall.left('leisure:pub-fireplace', 2.4),
      hall.back('leisure:pub-keg', 5.2),
      at('retail:cafe-table-round', 2.8, 1.3),
      at('furniture:wooden-chair', 2.1, 1.3, 3),
      at('furniture:wooden-chair', 3.5, 1.3, 1),
    ],
    loot: [
      { u: 8.2, v: 7.3 },
      { u: 8.5, v: 0.9 },
    ],
  }
}

/** 6.7 x 6.5: display case at the front, the oven room behind. */
function bakery(): InteriorPlan {
  const shop = room(0.3, 6.4, 0.3, 3.45)
  const oven = room(0.3, 6.4, 3.75, 6.2)
  return {
    partitions: [{ axis: 'u', at: 3.6, doors: [5.4] }],
    pieces: [
      shop.left('retail:bakery-display-case', 1.9),
      shop.right('retail:bakery-bread-shelf', 1.5),
      shop.back('furniture:wooden-table', 2.6),
      oven.back('retail:bakery-oven', 1.9),
      oven.back('retail:bakery-proofing-cabinet', 4.3),
      oven.back('furniture:kitchen-sink', 5.7),
    ],
    loot: [
      { u: 3.9, v: 4.4 },
      { u: 1.9, v: 1 },
    ],
  }
}

/** 7.9 x 7.4: till by the door, two aisles, fridges at the back. */
function cornerShop(): InteriorPlan {
  const shop = room(0.3, 7.6, 0.3, 7.1)
  return {
    partitions: [],
    pieces: [
      at('retail:convenience-store-counter', 1.3, 2.2, 3),
      at('retail:convenience-store-rack', 2.2, 4.6),
      at('retail:convenience-store-rack', 5.7, 4.6),
      shop.back('retail:convenience-store-fridge', 1.5),
      shop.back('retail:convenience-store-fridge', 3.8),
      shop.back('retail:convenience-store-magazine-rack', 6.4),
      shop.right('retail:convenience-store-hot-dog-roller', 2),
      shop.front('retail:supermarket-shopping-basket', 5.2),
    ],
    loot: [
      { u: 0.8, v: 5 },
      { u: 7.1, v: 5.3 },
    ],
  }
}

/** 14.5 x 16.4: checkouts, aisles, fresh counters and the stock room. */
function supermarket(): InteriorPlan {
  const floor = room(0.3, 14.2, 0.3, 12.85)
  const stock = room(0.3, 14.2, 13.15, 16.1)
  return {
    partitions: [{ axis: 'u', at: 13, doors: [7.2] }],
    pieces: [
      at('retail:supermarket-checkout-counter', 3, 3),
      at('retail:supermarket-checkout-counter', 5.4, 3),
      at('retail:supermarket-self-checkout', 10.2, 2.4),
      at('retail:supermarket-self-checkout', 12.4, 2.4),
      floor.front('retail:supermarket-cart-return', 1.3),
      ...[6.6, 8.9].flatMap((v) => [
        at('retail:supermarket-shelf-aisle', 4, v),
        at('retail:supermarket-shelf-aisle', 10.1, v),
      ]),
      floor.left('retail:supermarket-fridge-wall', 7.5),
      floor.right('retail:supermarket-produce-stand', 4.7),
      floor.right('retail:supermarket-freezer-chest', 8.4),
      floor.back('retail:supermarket-butcher-counter', 2.4),
      floor.back('retail:supermarket-deli-counter', 11.6),
      at('retail:supermarket-sign-hanging', 7.2, 5, 0, { y: 2.4 }),
      stock.back('industry:warehouse-shelf-unit', 2.2),
      stock.back('industry:warehouse-shelf-unit', 11.6),
      stock.back('industry:pallet-with-boxes', 5.6),
    ],
    loot: [
      { u: 0.9, v: 14 },
      { u: 13.5, v: 14 },
      { u: 7.2, v: 7.7 },
    ],
  }
}

export const SHOP_INTERIORS: Readonly<Record<string, InteriorPlan>> = {
  cafe: cafe(),
  restaurant: restaurant(),
  bar: bar(),
  bakery: bakery(),
  'corner-shop': cornerShop(),
  supermarket: supermarket(),
}
