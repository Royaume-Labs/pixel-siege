/* Sheds, garages and barns. */
import { at, room, type InteriorPlan } from './plan.ts'

/** 17.3 x 14.6: tall racks, pallets and the forklift that moves them. */
function warehouse(): InteriorPlan {
  const floor = room(0.3, 17, 0.3, 14.3)
  return {
    partitions: [],
    pieces: [
      ...[5.2, 9.2].flatMap((v) => [
        at('industry:warehouse-aisle-rack', 4.6, v),
        at('industry:warehouse-aisle-rack', 12.7, v),
      ]),
      floor.back('industry:warehouse-shelf-unit', 2),
      floor.back('industry:warehouse-shelf-unit', 5.3),
      floor.back('industry:pallet-stack', 8),
      floor.back('industry:pallet-with-boxes', 10),
      floor.back('industry:pallet-with-boxes', 11.6),
      at('vehicles:forklift-truck', 11.6, 2.4, 1),
      at('industry:pallet-jack', 6, 2.2, 3),
      floor.left('props:cardboard-box-stack', 2),
      floor.right('industry:oil-drum-rack', 12),
    ],
    loot: [
      { u: 1, v: 13.4 },
      { u: 14.5, v: 13.4 },
      { u: 8.6, v: 10.5 },
    ],
  }
}

/** 17.3 x 14.6: a helicopter under repair and stores along the walls. */
function hangar(): InteriorPlan {
  const floor = room(0.3, 17, 0.3, 14.3)
  return {
    partitions: [],
    pieces: [
      at('military:field-map-table', 2.2, 2.6),
      at('military:field-radio', 3, 4.2),
      floor.left('military:pallet-of-ammo-boxes', 7),
      floor.left('military:military-fuel-drum', 9),
      floor.left('military:military-fuel-drum', 10),
      floor.back('military:supply-crate', 1.2),
      floor.back('military:ammo-crate', 2.6),
      floor.back('military:small-arms-box', 4.2),
      floor.back('military:footlocker', 6),
      floor.back('industry:industrial-workbench', 8.6),
      floor.back('garage:garage-tool-chest-large', 12),
      floor.right('industry:warehouse-shelf-unit', 3),
      floor.right('industry:warehouse-shelf-unit', 6.4),
      floor.right('military:medical-chest', 9.4),
      floor.front('military:gun-rack-wall', 3.4),

      at('aircraft:light-utility-helicopter', 10.5, 7),
      at('props:wooden-crate', 16.2, 11),
      at('props:reinforced-crate', 4, 11),
    ],
    loot: [
      { u: 1, v: 13.4 },
      { u: 16.3, v: 13.4 },
      { u: 3, v: 8 },
    ],
  }
}

/** 7.8 x 9.3: hay at the back, the trough and the tools. */
function barn(): InteriorPlan {
  const floor = room(0.3, 7.5, 0.3, 9)
  return {
    partitions: [],
    pieces: [
      floor.back('ground:hay-bale', 1.3),
      floor.back('ground:hay-bale', 3.2),
      floor.back('ground:hay-bale', 5.1),
      floor.left('farm:barn-horse-box', 5.6),
      floor.right('farm:farm-hay-rack', 3),
      floor.right('farm:farm-tool-rack', 6.4, { y: 0.2 }),

      floor.front('props:wooden-barrel', 1),
      floor.front('props:wooden-barrel', 1.9),
    ],
    loot: [
      { u: 6.6, v: 6.8 },
      { u: 4.6, v: 0.9 },
    ],
  }
}

/** 9.7 x 8.6: the car in the bay, tools on the wall, tyres in the corner. */
function repairGarage(): InteriorPlan {
  const bay = room(0.3, 9.4, 0.3, 8.3)
  return {
    partitions: [],
    pieces: [
      bay.back('garage:garage-workbench', 2.6),
      bay.back('garage:garage-tool-chest-large', 7),
      at('vehicles:sedan', 2.9, 3.7),
      bay.left('props:tire-stack', 5.2),
      at('industry:engine-hoist', 6.3, 3.6),
      bay.front('garage:garage-air-compressor', 7.8),
      at('garage:garage-tool-cart', 6.4, 6.2),
      bay.right('industry:oil-drum-rack', 3.9),

      at('props:toolbox', 8.8, 6.6),
    ],
    loot: [
      { u: 0.9, v: 3 },
      { u: 5.9, v: 0.8 },
    ],
  }
}

export const WORK_INTERIORS: Readonly<Record<string, InteriorPlan>> = {
  warehouse: warehouse(),
  hangar: hangar(),
  barn: barn(),
  'repair-garage': repairGarage(),
}
