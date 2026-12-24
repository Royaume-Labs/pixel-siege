/* Public services: health, police, money, mail, books, beds and trains. */
import { at, room, type InteriorPlan } from './plan.ts'

/** 12.2 x 13.1: reception and waiting room, a ward and an operating room. */
function hospital(): InteriorPlan {
  const hall = room(0.3, 11.9, 0.3, 5.45)
  const ward = room(0.3, 6.45, 5.75, 12.8)
  const theatre = room(6.75, 11.9, 5.75, 12.8)
  return {
    partitions: [
      { axis: 'u', at: 5.6, doors: [4.6, 8.4] },
      { axis: 'v', at: 6.6, doors: [], from: 5.75 },
    ],
    pieces: [
      at('medical:hospital-reception-desk', 2.6, 3),
      hall.right('medical:hospital-waiting-chair-row', 2.6),
      at('medical:hospital-waiting-chair-row', 8.4, 2.6, 3),
      hall.front('medical:hospital-disinfection-station', 4.6),
      hall.left('furniture:water-dispenser', 4.6),
      ward.left('medical:hospital-icu-bed', 8),
      ward.left('medical:hospital-icu-bed', 11.4),
      ward.right('medical:hospital-icu-bed', 8),
      ward.right('medical:hospital-icu-bed', 11.4),
      ward.left('medical:hospital-bedside-table', 9.7),
      ward.right('medical:hospital-iv-pole', 9.7),
      ward.front('medical:hospital-linen-shelf', 1.6),
      at('medical:hospital-operating-table', 9.3, 9.2),
      at('medical:hospital-surgical-lamp', 9.3, 9.2, 0, { y: 2.4 }),
      theatre.left('medical:hospital-anesthesia-machine', 9.6),
      theatre.right('medical:hospital-instrument-tray', 9),
      theatre.back('medical:hospital-scrub-sink', 8.1),
      theatre.back('medical:hospital-sterilizer', 10.8),
      theatre.right('medical:hospital-crash-cart', 7),
    ],
    loot: [
      { u: 3.4, v: 12 },
      { u: 1, v: 1 },
      { u: 11.2, v: 6.5 },
    ],
  }
}

/** 7.2 x 9.3: waiting chairs, an examination room, the pharmacy. */
function clinic(): InteriorPlan {
  const hall = room(0.3, 6.9, 0.3, 4.25)
  const exam = room(0.3, 3.45, 4.55, 9)
  const pharmacy = room(3.75, 6.9, 4.55, 9)
  return {
    partitions: [
      { axis: 'u', at: 4.4, doors: [2, 5.2] },
      { axis: 'v', at: 3.6, doors: [], from: 4.55 },
    ],
    pieces: [
      ...[1, 1.8, 2.6, 3.4].map((v) => hall.left('furniture:plastic-chair', v)),
      at('medical:clinic-reception-desk', 5.6, 2.2, 1),
      hall.right('furniture:office-chair', 2.2),
      exam.back('medical:hospital-exam-table', 1.5),
      exam.left('medical:hospital-exam-light', 6.4),
      exam.right('furniture:filing-cabinet', 8.2),
      pharmacy.back('medical:hospital-linen-shelf', 5.4),
      pharmacy.right('medical:hospital-medication-cart', 6.6),
    ],
    loot: [
      { u: 6.2, v: 7.9 },
      { u: 2.9, v: 7.2 },
    ],
  }
}

/** 11.5 x 9.9: public desk, offices, the cell and the evidence room. */
function policeStation(): InteriorPlan {
  const lobby = room(0.3, 11.2, 0.3, 3.85)
  const office = room(0.3, 7.25, 4.15, 9.6)
  const cell = room(7.55, 11.2, 4.15, 9.6)
  return {
    partitions: [
      { axis: 'u', at: 4, doors: [5.8, 9] },
      { axis: 'v', at: 7.4, doors: [], from: 4.15 },
    ],
    pieces: [
      at('civic:police-front-desk', 2.7, 2.2),
      ...[1, 1.8, 2.6].map((v) => lobby.right('furniture:plastic-chair', v)),
      lobby.front('furniture:vending-machine', 7.8),
      lobby.left('furniture:water-dispenser', 0.9),
      ...[2, 5].flatMap((u) => [
        at('furniture:metal-desk', u, 6.3),
        at('furniture:office-chair', u, 7.15),
        at('furniture:computer-monitor', u, 6.3, 2, { y: 0.81 }),
      ]),
      office.back('furniture:metal-locker', 1),
      office.back('furniture:metal-locker', 2.15),
      office.back('furniture:filing-cabinet', 3.1),
      office.back('furniture:whiteboard', 5, { y: 0.9 }),
      at('civic:police-cell-bars-wall', 9.375, 5.6),
      office.left('military:gun-rack-wall', 6.4),
      cell.back('furniture:camp-cot', 10),
      cell.back('furniture:toilet', 8),
      cell.right('furniture:safe', 6.6),
    ],
    loot: [
      { u: 6.6, v: 9 },
      { u: 10.6, v: 7.6 },
      { u: 1, v: 0.9 },
    ],
  }
}

/** 12.5 x 10.6: the counters, the waiting line, offices and the vault. */
function bank(): InteriorPlan {
  const hall = room(0.3, 12.2, 0.3, 6.05)
  const office = room(0.3, 7.25, 6.35, 10.3)
  const vault = room(7.55, 12.2, 6.35, 10.3)
  return {
    partitions: [
      { axis: 'u', at: 6.2, doors: [2, 9.6] },
      { axis: 'v', at: 7.4, doors: [], from: 6.35 },
    ],
    pieces: [
      at('civic:bank-teller-counter', 5, 4.2),
      hall.right('retail:supermarket-self-checkout', 3),
      hall.front('furniture:houseplant-in-pot', 4.2),
      hall.right('furniture:houseplant-in-pot', 1.2),
      hall.left('furniture:sofa', 2),
      office.back('furniture:office-desk', 4.6),
      at('furniture:office-chair', 4.6, 8.95, 2),
      office.left('furniture:filing-cabinet', 8.4),
      office.back('furniture:bookshelf', 1.3),
      vault.back('civic:bank-safe-deposit-wall', 9.2),
      vault.back('furniture:safe', 11.5),
      vault.right('furniture:metal-locker', 7.4),
    ],
    loot: [
      { u: 8.2, v: 8.6 },
      { u: 10.4, v: 8.6 },
    ],
  }
}

/** 9 x 9.1: the counter, parcel lockers and the sorting room. */
function postOffice(): InteriorPlan {
  const hall = room(0.3, 8.7, 0.3, 5.45)
  const sorting = room(0.3, 8.7, 5.75, 8.8)
  return {
    partitions: [{ axis: 'u', at: 5.6, doors: [7.4] }],
    pieces: [
      at('civic:post-office-counter', 3, 3.4),
      hall.right('furniture:metal-locker', 1.6),
      hall.right('furniture:metal-locker', 2.75),
      hall.right('furniture:metal-locker', 3.9),
      hall.left('civic:post-box', 1),
      sorting.back('industry:warehouse-shelf-unit', 2),
      sorting.back('industry:pallet-with-boxes', 4.6),
      sorting.left('props:cardboard-box-stack', 6.7),
      sorting.back('furniture:wooden-table', 6.4),
    ],
    loot: [
      { u: 8, v: 8.2 },
      { u: 0.9, v: 4.8 },
    ],
  }
}

/** 12 x 14.4: the desk, rows of shelves and the reading corner. */
function library(): InteriorPlan {
  const hall = room(0.3, 11.7, 0.3, 14.1)
  return {
    partitions: [],
    pieces: [
      at('civic:library-desk', 2.8, 2.6),
      hall.right('civic:library-return-bin', 1.2),
      at('civic:library-book-trolley', 9.4, 2.6),
      ...[5.6, 8, 10.4].flatMap((v) =>
        [1.8, 4, 8, 10.2].map((u) => at('civic:library-shelf-tall', u, v)),
      ),
      hall.back('civic:library-card-catalogue', 1.1),
      at('furniture:conference-table', 5.2, 12.5),
      at('civic:library-reading-chair', 2.4, 12.2, 3),
      at('civic:library-reading-chair', 7.9, 12.5, 1),
      hall.back('retail:bookstore-reading-corner', 10),
      hall.left('civic:library-ladder', 11.85),
    ],
    loot: [
      { u: 6, v: 9.2 },
      { u: 0.9, v: 9.2 },
      { u: 11, v: 4 },
    ],
  }
}

/** 10.5 x 9.7: the front desk, and two bedrooms off the back. */
function hotel(): InteriorPlan {
  const lobby = room(0.3, 10.2, 0.3, 4.65)
  const first = room(0.3, 5.1, 4.95, 9.4)
  const second = room(5.4, 10.2, 4.95, 9.4)
  return {
    partitions: [
      { axis: 'u', at: 4.8, doors: [4, 6.5] },
      { axis: 'v', at: 5.25, doors: [], from: 4.95 },
    ],
    pieces: [
      at('leisure:hotel-front-desk', 2.4, 2.4),
      lobby.right('leisure:hotel-luggage-stack', 3),
      lobby.front('leisure:hotel-bell-cart', 8.1),
      at('furniture:armchair', 7.6, 2.6, 3),
      at('furniture:coffee-table', 8.8, 2.6, 1),

      first.back('leisure:hotel-bed', 1.5),
      first.left('furniture:nightstand', 6.6),
      first.back('leisure:hotel-minibar', 3.3),
      first.right('leisure:hotel-desk', 6.9),
      second.back('leisure:hotel-bed', 9),
      second.right('furniture:nightstand', 6.6),
      second.back('leisure:hotel-safe', 7.2),
      second.left('furniture:wardrobe', 7.9),
    ],
    loot: [
      { u: 0.9, v: 5.6 },
      { u: 9.6, v: 5.6 },
    ],
  }
}

/** 12 x 8: tickets, benches and the departure board. */
function trainStation(): InteriorPlan {
  const hall = room(0.3, 11.7, 0.3, 7.7)
  return {
    partitions: [],
    pieces: [
      hall.left('transport:train-station-ticket-desk', 4),
      hall.front('transport:train-station-ticket-machine', 8),
      hall.back('transport:station-departure-board-wall', 6, { y: 1.2 }),
      at('transport:train-station-bench', 4.9, 3.4),
      at('transport:train-station-bench', 4.9, 5.2, 2),
      hall.right('transport:train-station-kiosk', 6),
      hall.right('furniture:vending-machine', 2),
      hall.back('transport:station-hall-clock-wall', 8.6, { y: 2.2 }),
    ],
    loot: [
      { u: 1, v: 1 },
      { u: 11, v: 3.6 },
    ],
  }
}

export const CIVIC_INTERIORS: Readonly<Record<string, InteriorPlan>> = {
  hospital: hospital(),
  clinic: clinic(),
  'police-station': policeStation(),
  bank: bank(),
  'post-office': postOffice(),
  library: library(),
  hotel: hotel(),
  'train-station': trainStation(),
}
