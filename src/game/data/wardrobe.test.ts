import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { canWear, decodeLook, DEFAULT_LOOK, encodeLook, FREE_PIECES, fullLook, OUTFIT_DISCOUNTS, outfitDeal, outfitDiscount, outfitOf, outfitPiecePrice, ownedLook, piecePrice, rarityOfPiece, SOLD_OUTFITS, WARDROBE_COLLECTIONS, WARDROBE_RARITIES, WARDROBE_SLOTS, type WardrobeRarity } from '@/game/data/wardrobe'

function nodesOf(path: string) {
  const glb = readFileSync(`public/assets/models/${path}`)
  const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()) as { nodes: { name: string }[] }
  return json.nodes.map(({ name }) => name)
}

describe('wardrobe', () => {
  it('has a model on a bone of the soldier for every piece', () => {
    const bones = new Set(nodesOf('character/player-soldier.glb'))

    for (const { file, pieces } of WARDROBE_COLLECTIONS) {
      const nodes = nodesOf(`wardrobe/${file}.glb`).filter((name) => name.includes('__'))

      for (const node of nodes) expect(bones).toContain(node.split('__')[1])

      const modelled = new Set(nodes.map((name) => name.split('__')[0]))
      expect([...modelled].sort()).toEqual(pieces.map(({ id }) => id).sort())
    }
  })

  it('dresses every outfit with pieces of the right slots', () => {
    for (const { outfits } of WARDROBE_COLLECTIONS) {
      for (const { pieces } of outfits) {
        expect(fullLook(pieces)).toEqual(pieces)
      }
    }
  })

  it('sells every piece except the base soldier and the bots of the kingdom', () => {
    const sold = WARDROBE_COLLECTIONS.flatMap(({ pieces }) => pieces.map(({ id }) => id))

    expect(sold.filter((id) => piecePrice(id) === null).sort()).toEqual([...FREE_PIECES].sort())
    expect(FREE_PIECES.size).toBe(Object.keys(DEFAULT_LOOK).length + WARDROBE_COLLECTIONS.find(({ id }) => id === 'bots')!.pieces.length)

    for (const piece of Object.values(DEFAULT_LOOK)) expect(FREE_PIECES.has(piece)).toBe(true)

    expect(piecePrice('nope')).toBeNull()
  })

  it('prices an outfit by rarity: common for an hour, legendary for about two, exclusive above all', () => {
    const outfit = (rarity: WardrobeRarity) => WARDROBE_RARITIES[rarity].price * WARDROBE_SLOTS.length

    expect(Object.values(WARDROBE_RARITIES).map(({ price }) => price)).toEqual([120, 300, 700, 1500])
    expect(outfit('common')).toBe(960)
    expect(outfit('rare')).toBe(2400)
    expect(outfit('epic')).toBe(5600)
    expect(outfit('legendary')).toBe(12_000)
    expect(outfit('exclusive')).toBe(32_000)

    for (const { pieces } of WARDROBE_COLLECTIONS) {
      for (const { id } of pieces) {
        const rarity = rarityOfPiece(id)

        expect(rarity ? WARDROBE_RARITIES[rarity].price : null).toBe(piecePrice(id))
      }
    }

    expect(rarityOfPiece('casque_02')).toBe('common')
    expect(rarityOfPiece('ch_casque_01')).toBe('epic')
    expect(rarityOfPiece(DEFAULT_LOOK.casque!)).toBeNull()
  })

  it('keeps the pieces the player does not own off the player', () => {
    expect(ownedLook({ casque: 'casque_06', dos: '' }, new Set()).casque).toBe(DEFAULT_LOOK.casque)
    expect(ownedLook({ casque: 'casque_06' }, new Set(['casque_06'])).casque).toBe('casque_06')
    expect(ownedLook({ casque: 'pi_casque_01', dos: '' }, new Set(['casque_06'])).dos).toBe('')
    expect(ownedLook({}, new Set())).toEqual(DEFAULT_LOOK)

    for (const piece of FREE_PIECES) expect(canWear(piece, new Set())).toBe(true)

    expect(canWear('', new Set())).toBe(true)
    expect(canWear('casque_06', new Set())).toBe(false)
  })

  it('carries a look to the other machines', () => {
    const look = fullLook({ casque: 'pi_casque_01', dos: '' })
    expect(decodeLook(encodeLook(look))).toEqual(look)
    expect(decodeLook('nonsense')).toEqual({})
    expect(decodeLook('x,x,x,x,x,x,x,x')).toEqual(DEFAULT_LOOK)
  })
})

  it('sells every outfit but the base soldier, the bots of the kingdom included, with a share off the whole', () => {
    const sold = new Set(SOLD_OUTFITS.map(({ collection, number }) => `${collection}:${number}`))

    expect(sold.has('royaume:1')).toBe(false)
    expect(['bots:1', 'bots:4', 'pirates:1', 'pirates:2', 'pirates:3', 'rainette:8'].every((key) => sold.has(key))).toBe(true)

    const corsair = outfitOf('pirates', 1)!
    const pieces = WARDROBE_SLOTS.map((slot) => corsair.pieces[slot])!

    expect(outfitOf('pirates', 4)).toBeUndefined()
    expect(outfitOf('nope', 1)).toBeUndefined()
    expect(outfitOf('pirates', '1')).toBeUndefined()

    const alone = pieces.map((piece) => piecePrice(piece)!)
    const whole = pieces.map((piece) => outfitPiecePrice(piece)!)

    expect(whole).toEqual(alone.map((price) => price * (1 - outfitDiscount(pieces[0]!))))
    // The commoner the skin, the larger the share taken off.
    expect(Object.values(OUTFIT_DISCOUNTS)).toEqual([...Object.values(OUTFIT_DISCOUNTS)].sort((a, b) => b - a))
    expect(new Set(Object.values(OUTFIT_DISCOUNTS)).size).toBe(Object.keys(OUTFIT_DISCOUNTS).length)
    expect(outfitPiecePrice(DEFAULT_LOOK.casque!)).toBeNull()

    const deal = outfitDeal(corsair, new Set())
    expect(deal).toEqual({ missing: pieces, full: alone.reduce((sum, price) => sum + price), price: whole.reduce((sum, price) => sum + price) })

    // What is owned, or free, is never sold again: the share holds for the rest.
    const partly = outfitDeal(corsair, new Set([pieces[0]!, pieces[1]!]))
    expect(partly).toEqual({
      missing: pieces.slice(2),
      full: alone.slice(2).reduce((sum, price) => sum + price),
      price: whole.slice(2).reduce((sum, price) => sum + price),
    })
    expect(outfitDeal(corsair, new Set(pieces))).toEqual({
      missing: [],
      full: 0,
      price: 0,
    })
  })
