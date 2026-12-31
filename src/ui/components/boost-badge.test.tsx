// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { renderElement } from "@/ui/test-helpers/render-element"
import { useBoostCountdown } from "@/ui/hooks/use-boost-countdown"
import { BoostsScreen, type Boosts } from "@/ui/screens/boosts-screen"
import { boostActiveLine, boostSecondsLeft, boostXpLine, formatBoostCountdown } from "@/ui/screens/boost-wording"

describe("the time left of a boost", () => {
  it("is counted down from what was bought, in whole seconds, never above it", () => {
    const bought = Date.parse("2026-12-28T12:00:00Z")
    const left = (seconds: number, now = bought) => boostSecondsLeft("xp-30", bought + 30 * 60_000, now + seconds * 1000)

    expect(left(1)).toBe(30 * 60 - 1)
    expect(left(0)).toBe(30 * 60)
    // A browser behind the server cannot make the boost look longer.
    expect(boostSecondsLeft("xp-30", bought + 30 * 60_000, bought - 60_000)).toBe(30 * 60)
    expect(left(31 * 60)).toBe(0)
  })

  it("reads as a countdown", () => {
    expect(formatBoostCountdown(30 * 60 - 1)).toBe("29 min 59 s")
    expect(formatBoostCountdown(31 * 60)).toBe("31 min 0 s")
    expect(formatBoostCountdown(90 * 60)).toBe("1 h 30 min")
    expect(formatBoostCountdown(40)).toBe("40 s")
    expect(formatBoostCountdown(-5)).toBe("0 s")
    expect(boostXpLine("xp-60", 29 * 60 + 59)).toBe("XP ×2 · 29 min 59 s")
    expect(boostActiveLine("xp-180", 3600 * 3 - 1)).toBe("ACTIF · 2 h 59 min")
  })
})

describe("the countdown of a screen", () => {
  it("ticks every second, says when the time is over, and clears its interval", () => {
    vi.useFakeTimers()
    const onEnd = vi.fn()
    const endsAt = Date.now() + 2_000

    const Probe = () => {
      useBoostCountdown("xp-30", endsAt, onEnd)
      return null
    }
    const rendered = renderElement(<Probe />)

    expect(vi.getTimerCount()).toBe(1)
    act(() => vi.advanceTimersByTime(3000))
    expect(onEnd).toHaveBeenCalled()

    rendered.unmount()
    expect(vi.getTimerCount()).toBe(0)
    vi.useRealTimers()
  })
})

const boostsOf = (over: Partial<Boosts> = {}): Boosts => ({
  stock: new Map([
    ["xp-30", 2],
    ["xp-60", 1],
  ]),
  running: null,
  prices: { "xp-30": 200, "xp-60": 350, "xp-180": 900 },
  buying: false,
  error: "",
  starting: false,
  startError: "",
  refresh: vi.fn(async () => {}),
  buy: vi.fn(async () => true),
  start: vi.fn(async () => true),
  ...over,
})

describe("the page of the boosts", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  it("buys a boost at zero for ROY, asking first with the messages of the shops", async () => {
    const boosts = boostsOf()
    rendered = renderElement(<BoostsScreen boosts={boosts} onBack={() => {}} />)
    const row = [...rendered.container.querySelectorAll<HTMLElement>(".boost-row")][2]!

    act(() => [...row.querySelectorAll<HTMLButtonElement>("button")][0]!.click())

    const dialog = document.querySelector('[role="dialog"]')!
    expect(dialog.textContent).toContain("Boost d’XP 3 heures pour 900 ROY.")

    await act(async () => [...dialog.querySelectorAll("button")].find((button) => button.textContent === "ACHETER")!.click())
    expect(boosts.buy).toHaveBeenCalledWith("xp-180")
  })
})
