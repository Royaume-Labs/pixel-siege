/* The fixed plan of the town: nothing is drawn differently from a run to another. */
import * as S from './buildings.ts'
import { draws, type Builder } from './builder.ts'
import { CASTLE, inCity, PLAY } from './ground.ts'
import * as D from './street-life.ts'
import { KINGDOM_TRAIN, LINE_CORRIDOR } from './fittings.ts'

/** Species and size index of a tree standing in the town. */
export type PlantedTree = [x: number, z: number, species: number, size: number]

export function city(B: Builder) {
  const trees: PlantedTree[] = []
  const avenue = (x: number, z: number, w: number, d: number) =>
    B.box('road', x, 0, z, w, 0.07, d, 3)
  /* réservations : [x0,z0,x1,z1] */
  const keep: [number, number, number, number][] = [
    [-48, -48, 48, 62] /* place du lion */,
    [-200, -440, 200, -135] /* château */,
    [-210, -70, -110, 45] /* cathédrale */,
    [75, -115, 165, -55] /* hôtel de ville */,
    [70, -20, 170, 70] /* marché */,
    [-380, 230, -270, 360] /* usine */,
    [-170, 420, 80, 500] /* gare */,
    [200, 220, 330, 340] /* zone militaire A-3 */,
    [380, 380, 560, 540] /* base d'extraction */,
    [-290, -60, -240, 20],
    [...LINE_CORRIDOR],
  ]
  const free = (x: number, z: number, w: number, d: number) =>
    !keep.some(
      ([a, b, c, e]) =>
        x + w / 2 > a && x - w / 2 < c && z + d / 2 > b && z - d / 2 < e,
    )

  /* rues */
  const P = 56
  for (let k = -13; k <= 13; k++) {
    const c = k * P + 28
    for (let u = -PLAY; u < PLAY; u += 8) {
      if (inCity(c, u + 4, -10) && free(c, u + 4, 7, 8)) avenue(c, u + 4, 8, 8)
      if (inCity(u + 4, c, -10) && free(u + 4, c, 8, 7))
        B.box('road', u + 4, 0, c, 8, 0.05, 8, 3)
    }
  }
  avenue(0, 406, 18, 700)
  avenue(0, -100, 14, 104)
  avenue(-430, 6, 640, 14)
  avenue(430, 6, 640, 14)
  avenue(0, 1100, 12, 700)

  /* pâtés de maisons */
  let n = 0
  for (let gx = -14; gx <= 13; gx++)
    for (let gz = -14; gz <= 13; gz++) {
      const cx = gx * P + 56,
        cz = gz * P + 56
      if (!inCity(cx, cz, -34)) continue
      const r = draws(1000 + (gx + 20) * 97 + gz + 20)
      const detail = Math.abs(cx) < 190 && cz > -200 && cz < 230
      if (r() < 0.11 && Math.hypot(cx, cz) > 150) {
        for (let i = 0; i < 16; i++) {
          const x = cx + r.range(-18, 18),
            z = cz + r.range(-18, 18)
          if (free(x, z, 6, 6) && Math.abs(x) > 16)
            trees.push([x, z, r.pick([0, 2, 10, 12, 13, 15]), r.int(0, 2)])
        }
        continue
      }
      for (const face of [0, 1, 2, 3]) {
        const along = face < 2
        let u = along ? -23 : -12.5
        const end = along ? 23 : 12.5
        while (u < end - 6) {
          const w = Math.min(r.range(7.5, 12), end - u),
            depth = r.range(8, 10)
          const off = 23.5 - depth / 2
          const x = along ? cx + u + w / 2 : cx + (face === 2 ? off : -off),
            z = along ? cz + (face === 0 ? off : -off) : cz + u + w / 2
          const bw = along ? w - 0.2 : depth,
            bd = along ? depth : w - 0.2
          if (free(x, z, bw, bd) && inCity(x, z, -12) && Math.abs(x) > 14) {
            const far = Math.hypot(x, z) > 430,
              noble = z < -100 && Math.abs(x) < 280
            const kind =
              noble && r() < 0.55
                ? r.pick(['stone', 'turret', 'tall'])
                : far && r() < 0.5
                  ? r.pick(['cottage', 'cottage', 'burnt'])
                  : undefined
            S.house(B, x, z, bw, bd, face, 5000 + n, detail, kind)
            n++
          }
          u += w
        }
      }
      if (detail && free(cx, cz, 20, 20) && Math.abs(cx) > 30) {
        trees.push([
          cx + r.range(-6, 6),
          cz + r.range(-6, 6),
          r.pick([0, 2, 12, 13]),
          r.int(0, 1),
        ])
        S.crate(B, cx + r.range(-8, 8), cz + r.range(-8, 8))
      }
      if (free(cx + 28, cz + 28, 2, 2) && inCity(cx + 28, cz + 28, -30))
        S.lamp(B, cx + 24.6, cz + 24.6)
    }

  /* désordre des rues, drapeaux et guirlandes */
  const dr = draws(4242)
  for (let k = -13; k <= 13; k++) {
    const c0 = k * P + 28
    for (let u = -PLAY; u < PLAY; u += 4.5) {
      const near = Math.abs(c0) < 260 && Math.abs(u) < 260
      for (const [x, z] of [
        [c0 + dr.range(-3, 3), u],
        [u, c0 + dr.range(-3, 3)],
      ])
        if (dr() < (near ? 0.2 : 0.07) && inCity(x, z, -14) && free(x, z, 3, 3))
          D.litter(B, x, z, 9000 + ((dr() * 1e6) | 0))
      if (near && dr() < 0.09 && free(c0, u, 9, 2) && inCity(c0, u, -20))
        D.bunting(B, c0, u, 9.5)
    }
  }
  /* avenue principale : haie de drapeaux et charnier */
  for (let z = 70; z < 700; z += 16)
    for (const e of [-10.5, 10.5]) if (free(e, z, 2, 2)) D.flagPole(B, e, z)
  for (let z = 68; z < 420; z += 5) {
    const x = dr.range(-8, 8)
    if (dr() < 0.55) D.litter(B, x, z, 30000 + z)
  }
  for (let z = 90; z < 330; z += 44) {
    D.bunting(B, 0, z, 21, 8)
    D.fireBarrel(B, dr.pick([-8, 8]), z + 9)
  }
  /* place du lion */
  for (let i = 0; i < 70; i++) {
    const x = dr.range(-40, 40),
      z = dr.range(-42, 58)
    if (
      Math.hypot(x, z + 10) > 12 &&
      !(Math.abs(x + 1) < 8 && Math.abs(z - 14) < 4) &&
      !(z > 22 && Math.abs(Math.abs(x) - 16) < 9)
    )
      D.litter(B, x, z, 40000 + i)
  }
  for (const [x, z] of [
    [-7, 24],
    [8, 34],
    [-12, -2],
    [15, 2],
  ])
    D.corpse(B, x, z, x * 31 + z)
  D.bones(B, 4, 2, 5, 22)
  D.fireBarrel(B, -9, 12)
  D.fireBarrel(B, 12, 20)
  for (const x of [-42, -34, 34, 42])
    for (const z of [-40, -16, 8, 32]) D.flagPole(B, x, z, 11)
  /* marché royal : étals renversés, corps, ossements */
  for (let i = 0; i < 150; i++) {
    const x = dr.range(74, 166),
      z = dr.range(-18, 66)
    D.litter(B, x, z, 50000 + i)
  }
  for (let i = 0; i < 5; i++)
    D.cart(B, dr.range(80, 160), dr.range(-10, 60), 600 + i, i % 2 === 0)
  D.well(B, 95, 10)
  D.gibbet(B, 141, 34)
  D.cage(B, 117, 58, 9)
  D.fireBarrel(B, 106, 30)
  D.fireBarrel(B, 150, 6)
  for (let z = -6; z < 60; z += 14) D.bunting(B, 120, z, 92, 7.5)
  /* parvis de la cathédrale */
  for (let i = 0; i < 90; i++)
    D.litter(B, dr.range(-205, -115), dr.range(12, 44), 60000 + i)
  for (const e of [-1, 1])
    for (let z = 14; z < 46; z += 10) D.flagPole(B, -160 + e * 22, z, 10)
  for (const e of [-1, 1]) S.hangBanner(B, -160 + e * 6.5, 5, 9, 2.8, 13)
  /* bannières géantes */
  for (const x of [-82, -40, 40, 82])
    S.hangBanner(B, x, CASTLE.h + 1, CASTLE.z + 80.4, 8, 15)

  /* monuments */
  S.castle(B, CASTLE.h)
  /* rampe et grand escalier du château */
  for (let i = 0; i < 42; i++) {
    const z = -140 - i * 1.45
    B.box('stoneLight', 0, 0, z, 18, i + 1, 1.5)
    for (const e of [-10, 10]) {
      B.box('stone', e, 0, z, 2, i + 2.4, 1.5)
      if (i % 10 === 3) S.lamp(B, e, z, i + 2.4, 2.6)
    }
  }
  S.cathedral(B, -160, -20)
  S.townHall(B, 120, -88)
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++)
      S.stall(
        B,
        84 + i * 22,
        -4 + j * 24,
        (i + j) % 3 ? 'awningRed' : 'awningBlue',
      )
  for (const [x, z] of [
    [73, -18],
    [165, -18],
    [73, 66],
    [165, 66],
    [120, 66],
  ])
    S.lamp(B, x, z)
  S.factory(B, -325, 300)
  S.station(B, -45, 450)
  /* quai de la base et traverses jusqu'à lui */
  const { to, z: line } = KINGDOM_TRAIN
  B.box('stone', to, 0, line - 6.6, 30, 1, 10)
  for (const c of [-1.3, 1.3])
    B.box('metal', (to + 105) / 2, 0.1, line + c, to - 105 + 24, 0.2, 0.25)
  for (let x = 105; x < to + 12; x += 2.5)
    B.box('timber', x, 0, line, 0.8, 0.12, 5)
  /* hôtels particuliers près de la cathédrale */
  S.tower(B, -265, 0, -20, 11, 30, { key: 'stoneLight' })

  /* place du lion */
  S.lion(B, 0, -10, 1.3)
  B.box('stoneLight', 0, 0, 7, 66, 0.09, 84, 3)
  for (const [x, z] of [
    [-13, 6],
    [13, 6],
    [-13, -22],
    [13, -22],
    [-28, 20],
    [28, 20],
    [-30, -36],
    [30, -36],
  ])
    S.lamp(B, x, z)
  for (const e of [-1, 1])
    for (const z of [-26, 14]) {
      B.box('black', e * 21, 0, z, 0.3, 12, 0.3)
      S.hangBanner(B, e * 21, 4.5, z + 0.3, 2.8, 7)
      B.box('gold', e * 21, 12, z, 0.8, 0.8, 0.8)
    }
  for (const [x, z, sp] of [
    [-20, -10, 0],
    [19, -14, 2],
    [-30, -2, 2],
    [31, 4, 0],
    [22, -34, 13],
    [-23, -34, 0],
  ]) {
    trees.push([x, z, sp, 0])
    B.box('stone', x, 0, z, 4, 0.6, 4)
    B.box('dirt', x, 0.6, z, 3.4, 0.1, 3.4)
  }
  /* premier plan : mur de quarantaine, camion, barricades, canon */
  B.box('stoneLight', -15, 0, 27, 12, 5.6, 2.4)
  S.crenels(B, 'stoneLight', -15, 5.6, 27, 11, 1.4, 0.9)
  B.box('quarantine', -14, 2.1, 28.3, 7.6, 3.4, 0.15)
  B.box('hazard', -14, 1.1, 28.3, 8.4, 0.8, 0.15, 1)
  for (let x = -23; x < -8; x += 0.9) {
    B.box('metal', x, 7, 27, 0.5, 0.5, 0.12)
    B.box('metal', x + 0.3, 7.25, 27, 0.12, 0.8, 0.5)
  }
  B.box('stoneDark', -28, 0, 30, 10, 7, 6)
  S.lamp(B, -24, 29, 7, 3)
  S.fence(B, -10, 17, 16, 'z')
  S.truck(B, -1, 14, 'x')
  B.box('stoneLight', 18, 0, 26, 9, 6, 6)
  S.crenels(B, 'stoneLight', 18, 6, 26, 9, 6, 1)
  S.hangBanner(B, 17, 0.9, 29.2, 3.2, 4.8)
  S.cannon(B, 16, 7, 26)
  S.lamp(B, 22, 29, 7, 2.4)
  B.box('stoneLight', 9, 0, 31, 4, 1.6, 2)
  B.box('stoneLight', 11, 0, 34, 6, 1, 2)
  B.box('stoneLight', 6, 0, 36, 3, 0.7, 2)
  for (const [x, z, s, y] of [
    [10, 18, 1.8, 0],
    [12.2, 18.4, 1.8, 0],
    [11, 18.2, 1.5, 1.8],
    [14, 15, 1.6, 0],
    [-9, 33, 1.3, 0],
    [-7.5, 34, 1, 0],
    [18, 10, 2, 0],
  ])
    S.crate(B, x, z, s, y, x > 9 ? 'olive' : 'plank')
  S.barrier(B, 6, 22)
  S.barrier(B, -5, 25)
  S.sandbags(B, 9, 8, 5)
  S.sandbags(B, -6, 38, 4)

  /* zone militaire A-3 et base d'extraction */
  const base = (x0: number, z0: number, x1: number, z1: number) => {
    const cx = (x0 + x1) / 2,
      cz = (z0 + z1) / 2,
      w = x1 - x0,
      d = z1 - z0
    B.box('dirt', cx, 0, cz, w, 0.06, d, 4)
    for (const [x, z, bw, bd] of [
      [cx - w / 4 - 6, z1, w / 2 - 12, 2],
      [cx + w / 4 + 6, z1, w / 2 - 12, 2],
      [cx, z0, w, 2],
      [x0, cz, 2, d],
      [x1, cz, 2, d],
    ]) {
      B.box('stone', x, 0, z, bw, 5, bd)
      B.box('stoneDark', x, 5, z, bw + 0.3, 0.5, bd + 0.3)
    }
    B.box('quarantine', x0 + 14, 1.2, z1 + 1.1, 7, 3.2, 0.15)
    for (const [x, z] of [
      [x0 + 5, z1 - 5],
      [x1 - 5, z1 - 5],
      [x0 + 5, z0 + 5],
      [x1 - 5, z0 + 5],
    ])
      S.watchtower(B, x, z)
    for (let i = 0; i < 3; i++) {
      const x = x0 + 22 + i * 18
      B.box('olive', x, 0, z0 + 18, 11, 3, 16)
      for (let k = 0; k < 4; k++)
        B.box('olive', x, 3 + k * 0.7, z0 + 18, 9 - k * 2.4, 0.7, 16.4)
    }
    for (let i = 0; i < 4; i++) S.truck(B, x0 + 20 + i * 9, cz + 10, 'z')
    S.sandbags(B, cx - 8, z1 + 5, 6)
    S.sandbags(B, cx + 8, z1 + 5, 6)
    S.barrier(B, cx, z1 + 9)
    for (let i = 0; i < 14; i++)
      S.crate(
        B,
        x1 - 14 - (i % 5) * 2.2,
        cz - 8 + Math.floor(i / 5) * 2.4,
        1.8,
        0,
        'olive',
      )
  }
  base(208, 228, 322, 332)
  base(390, 390, 550, 530)
  /* camp A-3 : allées de tentes, dépôts, barricades, braseros, corps */
  const mr = draws(808)
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 2; i++) {
      const x = 222 + i * 16,
        z = 270 + j * 14
      for (let k = 0; k < 5; k++)
        B.box('olive', x, k * 0.6, z, 9 - k * 1.8, 0.6, 9)
      B.box('black', x, 0, z + 4.55, 2.2, 2, 0.1)
      D.litter(B, x + 7, z, 61000 + j * 3 + i)
    }
  for (let i = 0; i < 90; i++) {
    const x = mr.range(214, 316),
      z = mr.range(262, 326)
    if (Math.abs(x - 263) < 7) continue
    D.litter(B, x, z, 62000 + i)
  }
  for (let i = 0; i < 40; i++) {
    const x = mr.pick([250, 276, 290, 304]) + mr.range(-4, 4),
      z = mr.range(262, 322)
    S.crate(B, x, z, mr.range(1, 1.9), 0, mr() < 0.5 ? 'olive' : 'plank')
  }
  for (let z = 268; z < 326; z += 11) {
    S.sandbags(B, 253, z, 5)
    S.sandbags(B, 273, z + 5, 5)
    S.lamp(B, 256, z + 4)
    S.lamp(B, 270, z + 9)
  }
  for (const [x, z] of [
    [258, 290],
    [268, 308],
    [244, 318],
    [296, 284],
    [282, 316],
  ])
    D.fireBarrel(B, x, z)
  for (const [x, z] of [
    [263, 276],
    [258, 305],
    [270, 296],
    [240, 280],
    [300, 312],
  ])
    D.corpse(B, x, z, x * 7 + z)
  for (const z of [262, 286, 310]) {
    D.flagPole(B, 250, z, 9)
    D.flagPole(B, 276, z, 9)
  }
  S.truck(B, 288, 300, 'x')
  S.truck(B, 296, 322, 'x')
  S.truck(B, 240, 322, 'x')
  D.bunting(B, 263, 296, 26, 8)
  /* cimetière de la cathédrale */
  for (const e of [-1, 1])
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 6; j++) {
        const x = -160 + e * (30 + i * 3.4) + mr.range(-0.5, 0.5),
          z = 4 + j * 6.5 + mr.range(-0.8, 0.8)
        if (mr() < 0.5) {
          B.box('stone', x, 0, z, 1.1, 1.4, 0.35)
          B.box('stone', x, 1.4, z, 0.7, 0.35, 0.35)
        } else {
          B.box('stoneDark', x, 0, z, 0.3, 2, 0.3)
          B.box('stoneDark', x, 1.3, z, 1.2, 0.3, 0.3)
        }
        B.box('dirt', x, 0, z + 1.4, 1.4, 0.2, 2.4)
      }
  B.box('metal', 500, 0, 490, 34, 0.3, 34)
  for (const [x, w, d] of [
    [492, 3, 18],
    [508, 3, 18],
    [500, 14, 3],
  ])
    B.box('white', x, 0.3, 490, w, 0.05, d)

  /* rempart de quarantaine autour de la zone jouable */
  const pts: [number, number][] = [
    [-510, -750],
    [510, -750],
    [750, -510],
    [750, 510],
    [510, 750],
    [-510, 750],
    [-750, 510],
    [-750, -510],
  ]
  pts.forEach(([x0, z0], i) => {
    const [x1, z1] = pts[(i + 1) % pts.length],
      len = Math.hypot(x1 - x0, z1 - z0),
      steps = Math.round(len / 6)
    for (let k = 0; k < steps; k++) {
      const x = x0 + ((x1 - x0) * (k + 0.5)) / steps,
        z = z0 + ((z1 - z0) * (k + 0.5)) / steps
      const gate = Math.abs(x) < 10 || Math.abs(z - 6) < 9
      if (!gate) {
        B.box('stone', x, 0, z, 7, 9, 7)
        if (k % 2) B.box('stone', x, 9, z, 4, 2, 4)
      }
      if (k % 20 === 10)
        S.tower(B, x, 0, z, 12, 18, { roof: 'flat', fl: k % 40 === 10 })
    }
  })
  for (const z of [-750, 750])
    for (const e of [-1, 1]) S.tower(B, e * 16, 0, z, 13, 22, { banners: true })

  /* fumée d'incendie */
  const s = draws(3)
  for (const [x, z] of [
    [-150, -120],
    [380, -260],
  ])
    for (let i = 0; i < 26; i++)
      for (let p = 0; p < 4; p++) {
        const k = 3 + i * 0.45
        B.box(
          'smoke',
          x - i * 2.2 + s.range(-k, k),
          14 + i * 4 + s.range(-3, 3),
          z + s.range(-k, k),
          k * s.range(0.6, 1.2),
          k * s.range(0.6, 1),
          k * s.range(0.6, 1.2),
        )
      }
  B.pool(-105, 0.2, -105, 60)
  return { trees, houses: n }
}
