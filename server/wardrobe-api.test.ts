import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, describe, expect, it } from 'vitest'
import { DEFAULT_LOOK, FREE_PIECES, outfitDeal, outfitOf, outfitPiecePrice, piecePrice, rarityOfPiece, WARDROBE_COLLECTIONS, WARDROBE_RARITIES } from '../src/game/data/wardrobe.ts'
import { createWardrobeApi, type WardrobeRow, type WardrobeStore } from './wardrobe-api.ts'
import { GIVEN } from './wardrobe-gifts.ts'

const servers: Server[] = []

afterEach(() => servers.splice(0).forEach((server) => server.close()))

/** A bank that applies each transaction once, like the ROY API. */
function bank(balance: number) {
  const applied = new Set<string>()
  const state = { balance, lost: false, payments: 0 }
  const send = (async (url: string, init: RequestInit) => {
    if (!init.body) return Response.json({ balance: state.balance })

    const { transactionID, amount } = JSON.parse(String(init.body))
    state.payments++

    if (!applied.has(transactionID)) {
      if (amount > state.balance) return Response.json({}, { status: 422 })

      applied.add(transactionID)
      state.balance -= amount
    }

    if (state.lost) throw new Error('Answer lost')

    return Response.json({ balance: state.balance })
  }) as unknown as typeof fetch
  return { state, send }
}

/** The rows and the gifts of one currency and player, as the store keeps them. */
function fakeStore(full = false) {
  const rows = new Map<string, WardrobeRow>()
  const gifts = new Set<string>()
  const key = (player: string, currency: string, thing: string) => `${player}|${currency}|${thing}`
  const of = (player: string, currency: string) => `${player}|${currency}|`
  const store: WardrobeStore = {
    wardrobe: async (player, currency) => [...rows.entries()].filter(([id]) => id.startsWith(of(player, currency))).map(([, row]) => row),
    saveWardrobePiece: async (player, currency, row) => {
      if (full && !rows.has(key(player, currency, row.piece))) return false

      // As both stores do: a bought piece is never un-bought by a pending row.
      const owned = rows.get(key(player, currency, row.piece))?.owned ?? false
      rows.set(key(player, currency, row.piece), { ...row, owned: owned || row.owned })
      return true
    },
    dropWardrobePiece: async (player, currency, piece) => {
      const id = key(player, currency, piece)

      if (!rows.get(id)?.owned) rows.delete(id)
    },
  }
  return { store, rows }
}
  }
  return { store, rows, gifts }
}
    wardrobeGifts: async (player, currency) => [...gifts].filter((id) => id.startsWith(of(player, currency))).map((id) => id.split('|')[2]!),
    saveWardrobeGift: async (player, currency, gift) => void gifts.add(key(player, currency, gift)),
    dropWardrobeGift: async (player, currency, gift) => void gifts.delete(key(player, currency, gift)),

/** A piece for sale: the second helmet of the kingdom. */
const SOLD = 'casque_02'
const PRICE = piecePrice(SOLD)!
const BOT = WARDROBE_COLLECTIONS.find(({ id }) => id === 'bots')!.pieces[0]!.id

const WHOLE = (pieces: readonly string[]) => pieces.reduce((sum, piece) => sum + outfitPiecePrice(piece)!, 0)
/** A piece of the bots of the kingdom: exclusive, and sold like any other. */
/** The account Glitch is given to, among the gifts of the owner. */
const GLITCH = GIVEN.find(({ outfit }) => outfit === 'bots:4')!

async function start({ roy = true, send = bank(45_000).send, signIn = true, full = false, member = '1' } = {}) {
  const { store, rows, gifts } = fakeStore(full)
  const api = createWardrobeApi(
/** An outfit for sale: the Corsaire of the pirates, with what its pieces cost. */
const CORSAIRE = outfitOf('pirates', 1)!
const MISSING = outfitDeal(CORSAIRE, new Set()).missing
    store,
    (request) => (request.headers.cookie === 'member' ? { id: member, name: 'A', avatarUrl: '' } : null),
    signIn,
    roy ? { apiKey: 'k', url: '', dailyReward: 0, bankShare: 0 } : null,
    { fetch: send },
  )
  const server = createServer((request, response) => {
    api.handle(request, response)
  })
  servers.push(server)
  await new Promise<void>((done) => server.listen(0, done))
  const url = `http://localhost:${(server.address() as AddressInfo).port}`
  let cookie = signIn ? 'member' : ''
  const call = async (path: string, method = 'GET', body?: object) => {
    const response = await fetch(url + path, {
      method,
      headers: { Cookie: cookie, ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body),
    })
    cookie ||= response.headers.get('set-cookie')?.split(';')[0] ?? ''
    return response
  }
  const account = async () => (await call('/api/wardrobe')).json()
  const buy = (piece: string, extra = {}) => call('/api/wardrobe/purchases', 'POST', { piece, ...extra })
  const buyOutfit = (extra = {}) => call('/api/wardrobe/outfits', 'POST', { collection: 'pirates', number: 1, ...extra })
  const takeGift = (gift: string, extra = {}) => call('/api/wardrobe/gifts', 'POST', { gift, ...extra })
  return { call, account, buy, buyOutfit, takeGift, rows, gifts }
}

describe('wardrobe shop', () => {
  it('sells at the price of the server, once, and lists what is owned', async () => {
    const shop = await start()
    await shop.account()
    const bought = await shop.buy(SOLD, { price: 0 })
    expect(await bought.json()).toEqual({ result: 'paid' })
    expect(await (await shop.buy(SOLD)).json()).toEqual({ result: 'owned' })
    expect(await shop.account()).toEqual({
      gifts: [],
      currency: 'roy',
      balance: 45_000 - PRICE,
      owned: [SOLD],
    })
    expect([...shop.rows.values()]).toEqual([{ piece: SOLD, price: PRICE, transaction: expect.any(String), owned: true }])
  })

  it('refuses an unknown piece, a free one and a malformed order', async () => {
    const shop = await start()
    await shop.account()
    expect((await shop.buy('nope')).status).toBe(400)
    expect((await shop.buy(DEFAULT_LOOK.casque!)).status).toBe(400)
    expect((await shop.call('/api/wardrobe/purchases', 'POST', { piece: 12 })).status).toBe(400)
    expect((await shop.call('/api/wardrobe/purchases', 'POST', {})).status).toBe(400)
    expect((await shop.account()).owned).toEqual([])
  })

  it('gives nothing when the bank refuses the balance', async () => {
    const roy = bank(10)
    const shop = await start({ send: roy.send })
    expect(await (await shop.buy(SOLD)).json()).toEqual({ result: 'insufficient' })
    expect((await shop.account()).owned).toEqual([])
    expect(roy.state.balance).toBe(10)
  })

  it('charges ROY once when the answer of the bank is lost', async () => {
    const roy = bank(5000)
    const shop = await start({ send: roy.send })
    roy.state.lost = true
    expect((await shop.buy(SOLD)).status).toBe(502)
    expect((await shop.account()).owned).toEqual([])
    roy.state.lost = false
    expect(await (await shop.buy(SOLD)).json()).toEqual({ result: 'paid' })
    // The bank tries twice on a lost answer, then once more: applied once.
    expect(roy.state.payments).toBe(3)
    expect(roy.state.balance).toBe(5000 - PRICE)
    expect((await shop.account()).owned).toEqual([SOLD])
  })

  it('refuses a stranger, a form sent by another site and another page', async () => {
    const member = await start()
    expect((await member.call('/api/wardrobe')).status).toBe(200)
    expect((await member.call('/api/wardrobe/other')).status).toBe(404)
    const stranger = await start({ roy: false, signIn: false })
    // No account yet: the wardrobe was never opened.
    expect((await stranger.buy(SOLD)).status).toBe(401)
    await stranger.account()
    const form = await member.call('/api/wardrobe/purchases', 'POST')
    expect(form.status).toBe(415)
  })

  it('sells nothing without a ROY key', async () => {
    const shop = await start({ roy: false, signIn: false })
    expect(await shop.account()).toMatchObject({ currency: 'test', balance: null })
    expect((await shop.buy(SOLD)).status).toBe(403)
    expect((await shop.account()).owned).toEqual([])
  })

  it('makes one purchase at a time, and none when the store is full', async () => {
    const roy = bank(50_000)
    const shop = await start({ send: roy.send })

    const answers = await Promise.all([
      shop.buy(SOLD),
      shop.buy(SOLD),
    ])

    expect(answers.map(({ status }) => status)).toContain(200)
    expect(roy.state.balance).toBe(50_000 - PRICE)

    const full = await start({ full: true })
    expect((await full.buy(SOLD)).status).toBe(502)
  })

  it('keeps the base soldier free, and sells the bots of the kingdom above every other rarity', () => {
    for (const piece of Object.values(DEFAULT_LOOK)) expect(FREE_PIECES.has(piece)).toBe(true)

    for (const { pieces } of WARDROBE_COLLECTIONS.filter(({ id }) => id === 'bots')) {
      for (const { id } of pieces) {
        expect(FREE_PIECES.has(id)).toBe(false)
        expect(rarityOfPiece(id)).toBe('exclusive')
      }
    }

    expect(WARDROBE_RARITIES.exclusive.price).toBeGreaterThan(WARDROBE_RARITIES.legendary.price)
  })

  it('sells the bots of the kingdom like any piece', async () => {
    const roy = bank(45_000)
    const shop = await start({ send: roy.send })

    expect(await (await shop.buy(BOT)).json()).toEqual({ result: 'paid' })
    expect(roy.state.balance).toBe(45_000 - WARDROBE_RARITIES.exclusive.price)
  })

  it('sells a whole outfit with its share off, and only the pieces still missing', async () => {
    const roy = bank(100_000)
    const shop = await start({ send: roy.send })
    // One piece bought alone first: the outfit then sells the seven others.
    const first = MISSING[0]!
    expect(await (await shop.buy(first)).json()).toEqual({ result: 'paid' })
    expect(await (await shop.buyOutfit({ price: 0 })).json()).toEqual({ result: 'paid' })
    const paid = 100_000 - piecePrice(first)! - (WHOLE(MISSING) - outfitPiecePrice(first)!)
    expect(roy.state.balance).toBe(paid)
    expect((await shop.account()).owned.sort()).toEqual([...MISSING].sort())
    expect(await (await shop.buyOutfit()).json()).toEqual({ result: 'owned' })
    expect(roy.state.balance).toBe(paid)
  })

  it('refuses an outfit that is not for sale and a malformed order', async () => {
    const shop = await start()
    await shop.account()
    // The base soldier is free, and that collection has no fourth outfit.
    expect((await shop.call('/api/wardrobe/outfits', 'POST', { collection: 'royaume', number: 1 })).status).toBe(400)
    expect((await shop.call('/api/wardrobe/outfits', 'POST', { collection: 'nope', number: 1 })).status).toBe(400)
    expect((await shop.call('/api/wardrobe/outfits', 'POST', { collection: 'pirates' })).status).toBe(400)
    expect((await shop.call('/api/wardrobe/outfits', 'POST', { collection: 'pirates', number: '1' })).status).toBe(400)
    expect((await shop.call('/api/wardrobe/outfits', 'POST', [])).status).toBe(400)
    expect((await shop.account()).owned).toEqual([])
  })

  it('sells no piece of an outfit the balance cannot pay whole', async () => {
    const roy = bank(WHOLE(MISSING) - 1)
    const shop = await start({ send: roy.send })

    expect(await (await shop.buyOutfit()).json()).toEqual({ result: 'insufficient' })
    expect(roy.state.balance).toBe(WHOLE(MISSING) - 1)
    expect((await shop.account()).owned).toEqual([])
  })

  it('writes the gifts of the owner down at each start, and hands one over when taken', async () => {
    const roy = bank(0)
    const shop = await start({ send: roy.send, member: GLITCH.discord })

    // Every gift of the owner is there, once, whoever asks.
    expect([...shop.gifts].sort()).toEqual(GIVEN.map(({ discord, outfit }) => `discord:${discord}|roy|${outfit}`).sort())
    expect((await shop.account()).gifts).toEqual(['bots:4'])

    expect(await (await shop.takeGift('bots:4')).json()).toEqual({ result: 'claimed' })
    const glitch = outfitOf('bots', 4)!

    expect((await shop.account()).owned.sort()).toEqual(Object.values(glitch.pieces).sort())
    expect((await shop.account()).gifts).toEqual([])
    // A gift costs nothing, and the pieces are not paid for again.
    expect(roy.state.balance).toBe(0)
    expect(roy.state.payments).toBe(0)
    expect([...shop.rows.values()].every((row) => row.owned && row.price === 0)).toBe(true)
    expect((await shop.takeGift('bots:4')).status).toBe(400)
  })

  it('gives no skin but to whom it was given', async () => {
    const shop = await start()

    expect((await shop.account()).gifts).toEqual([])
    expect((await shop.takeGift('bots:4')).status).toBe(400)
    expect((await shop.call('/api/wardrobe/gifts', 'POST', { gift: 12 })).status).toBe(400)
    expect((await shop.call('/api/wardrobe/gifts', 'POST', { gift: 'nope:1' })).status).toBe(400)
    expect((await shop.account()).owned).toEqual([])
  })
})
