import { afterEach, describe, expect, it, vi } from "vitest"
import { SeededRandom, hashSeed } from "@/game/core/rng"

const drawNext = (rng: SeededRandom, count: number) => Array.from({ length: count }, () => rng.next())

afterEach(() => {
  vi.restoreAllMocks()
})

describe("hashSeed", () => {
  // Recorded values: the map and the loot depend on them.
  it.each([
    ["", 2166136261],
    ["abc", 440920331],
    ["pixel-siege", 4278313457],
    ["v5", 2555006132],
    ["arena", 1706796520],
    ["Le Royaume", 3299218080],
    ["é", 1812687940],
  ])("hashes %j to %i", (value, expected) => {
    expect(hashSeed(value)).toBe(expected)
  })
})

describe("SeededRandom", () => {
  it("keeps the next() sequence of known seeds", () => {
    expect(drawNext(new SeededRandom(12345), 8)).toEqual([
      0.9797282677609473, 0.3067522644996643, 0.484205421525985, 0.817934412509203, 0.5094283693470061, 0.34747186047025025, 0.07375754183158278,
      0.7663964673411101,
    ])

    expect(drawNext(new SeededRandom(0), 8)).toEqual([
      0.26642920868471265, 0.0003297457005828619, 0.2232720274478197, 0.1462021479383111, 0.46732782293111086, 0.5450490827206522, 0.6152513844426721,
      0.6489853798411787,
    ])

    expect(drawNext(new SeededRandom(0x9e3779b9), 8)).toEqual([
      0.3588899802416563, 0.10590326134115458, 0.675290479324758, 0.9179345588199794, 0.10157715040259063, 0.30100292386487126, 0.02499035419896245,
      0.4663846483454108,
    ])
  })

  it("keeps the next() sequence for seed 4294967295", () => {
    const expected = [
      0.8964226141106337, 0.189478256739676, 0.7156526781618595, 0.9440599093213677, 0.8452364315744489, 0.5391399988438934, 0.6804977387655526,
      0.4755720964167267,
    ]

    expect(drawNext(new SeededRandom(4294967295), 8)).toEqual(expected)
    // The seed is normalized with `>>> 0`.
    expect(drawNext(new SeededRandom(-1), 8)).toEqual(expected)
  })

  it("produces the same sequence for the same seed", () => {
    const seed = hashSeed("same-seed")
    const first = new SeededRandom(seed)
    const second = new SeededRandom(seed)

    expect(drawNext(first, 32)).toEqual(drawNext(second, 32))
  })

  it("preserves the draw order when methods are interleaved", () => {
    const rng = new SeededRandom(7)

    const draws = [
      rng.int(1, 10),
      rng.pick(["x", "y", "z"]),
      rng.chance(0.5),
      rng.range(0, 1),
      rng.shuffle([1, 2, 3, 4, 5]),
      rng.int(-5, 5),
    ]

    expect(draws).toEqual([1, "x", false, 0.6990287057124078, [5, 1, 4, 2, 3], 1])
  })

  it("keeps exact boundary semantics for its drawing methods", () => {
    const rng = new SeededRandom(1)

    rng.next = () => 0
    expect(rng.int(2, 5)).toBe(2)
    expect(rng.pick(["a", "b", "c"])).toBe("a")
    expect(rng.chance(0.3)).toBe(true)
    expect(rng.range(10, 20)).toBe(10)

    rng.next = () => 0.9999999
    expect(rng.int(2, 5)).toBe(5)
    expect(rng.pick(["a", "b", "c"])).toBe("c")
    expect(rng.chance(0.3)).toBe(false)

    rng.next = () => 0.3
    expect(rng.chance(0.3)).toBe(false)
  })

  it("never calls Math.random", () => {
    const randomSpy = vi.spyOn(Math, "random")
    const rng = new SeededRandom(12345)

    rng.next()
    rng.int(0, 10)
    rng.pick([1, 2, 3])
    rng.chance(0.5)
    rng.range(0, 1)
    rng.shuffle([1, 2, 3, 4])

    expect(randomSpy).not.toHaveBeenCalled()
  })
})

describe("the state of a stream", () => {
  it("is an unsigned whole number, and set back, the draws that follow are the ones that would have come", () => {
    const rng = new SeededRandom(hashSeed("saved"))
    drawNext(rng, 50)

    const state = rng.state
    expect(Number.isInteger(state)).toBe(true)
    expect(state).toBeGreaterThanOrEqual(0)
    expect(state).toBeLessThanOrEqual(4294967295)

    const expected = drawNext(rng, 8)
    const back = new SeededRandom(1)
    back.state = JSON.parse(JSON.stringify(state)) as number

    expect(drawNext(back, 8)).toEqual(expected)
  })
})
