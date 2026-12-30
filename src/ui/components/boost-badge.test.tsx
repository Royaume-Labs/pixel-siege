// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { renderElement } from "@/ui/test-helpers/render-element"
import { BoostBadge } from "@/ui/components/boost-badge"
import { useBoostCountdown } from "@/ui/hooks/use-boost-countdown"
import { Hud } from "@/ui/screens/hud"
import type { HudSnapshot } from "@/ui/screens/hud-types"
import { BoostsScreen, type Boosts } from "@/ui/screens/boosts-screen"
import { MenuScreen } from "@/ui/screens/menu-screen"
import { PauseScreen } from "@/ui/screens/pause-screen"
import { DEFAULT_SETTINGS } from "@/shared/constants/settings"
import { boostActiveLine, boostSecondsLeft, boostXpLine, formatBoostCountdown } from "@/ui/screens/boost-wording"

const snapshot: HudSnapshot = {
  heading: 0,
  vitals: {
    health: { current: 100, max: 100 },
  },
  weapons: {
    items: [],
    activeSlot: 0,
  },
  players: null,
  playersShown: false,
  minimap: {
    walls: [],
    chests: [],
    enemies: [],
  },
  crosshair: { spread: 0 },
}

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

describe("the boost on the HUD", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
    vi.useRealTimers()
  })

  it("says « XP ×2 · 29 min 59 s » in figures, a second after a boost started", () => {
    vi.useFakeTimers()
    vi.setSystemTime(Date.parse("2026-12-28T12:00:01Z"))
    const endsAt = Date.parse("2026-12-28T12:30:00Z")

    rendered = renderElement(<Hud snapshot={snapshot} boost={{ id: "xp-30", endsAt }} />)
    expect(rendered.container.querySelector(".boost-badge")!.textContent).toBe("XP ×2 · 29 min 59 s")

    act(() => vi.advanceTimersByTime(1000))
    expect(rendered.container.querySelector(".boost-badge")!.textContent).toBe("XP ×2 · 29 min 58 s")
  })

  it("is nowhere without one", () => {
    rendered = renderElement(<Hud snapshot={snapshot} boost={null} />)
    expect(rendered.container.querySelector(".boost-badge")).toBeNull()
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

  const mount = (over: Partial<Boosts> = {}) => {
    const boosts = boostsOf(over)
    rendered = renderElement(<BoostsScreen boosts={boosts} onBack={() => {}} />)
    const rows = () => [...rendered!.container.querySelectorAll<HTMLElement>(".boost-row")]
    const button = (text: string) => [...rendered!.container.querySelectorAll<HTMLButtonElement>("button")].find((entry) => entry.textContent === text)!
    const text = () => rendered!.container.textContent!
    return { boosts, rows, button, text }
  }

  it("is a page titled BOOSTS D’XP: one line by boost, its name, what it does, its stock, and the way to buy the one at zero", () => {
    const view = mount()

    expect(view.text()).toContain("BOOSTS D’XP")
    expect(view.text()).toContain("Aucun boost actif.")
    expect(view.rows().map((row) => row.querySelector(".ui-card__title")!.textContent)).toEqual([
      "Boost d’XP 30 minutes",
      "Boost d’XP 1 heure",
      "Boost d’XP 3 heures",
    ])
    expect(view.rows()[0]!.textContent).toContain("Double l’XP pendant 30 minutes · En réserve : 2")
    expect(view.rows()[2]!.textContent).toContain("En réserve : 0")
    expect(view.text()).toContain("La durée d’un boost se compte en temps réel.")
    expect(rendered!.container.querySelector('img[src*="boosts"]')).toBeNull()
  })

  it("starts a boost by its button, without a confirmation", async () => {
    const view = mount()

    await act(async () => view.button("ACTIVER").click())
    expect(view.boosts.start).toHaveBeenCalledWith("xp-30")
  })

  it("buys a boost at zero for ROY, asking first with the messages of the shops", async () => {
    const view = mount()
    act(() => [...view.rows()[2]!.querySelectorAll<HTMLButtonElement>("button")][0]!.click())

    const dialog = document.querySelector('[role="dialog"]')!
    expect(dialog.textContent).toContain("Boost d’XP 3 heures pour 900 ROY.")

    await act(async () => [...dialog.querySelectorAll("button")].find((button) => button.textContent === "ACHETER")!.click())
    expect(view.boosts.buy).toHaveBeenCalledWith("xp-180")
  })

  it("shows the boost running counted down, and shuts the others while one runs", () => {
    vi.useFakeTimers()
    vi.setSystemTime(Date.parse("2026-12-28T12:00:01Z"))
    const view = mount({
      running: { id: "xp-60", endsAt: Date.parse("2026-12-28T13:00:00Z") },
    })

    expect(view.text()).toContain("Boost actif : Boost d’XP 1 heure · 59 min 59 s")
    expect(view.rows()[1]!.textContent).toContain("ACTIF · 59 min 59 s")
    expect(view.button("EN COURS").disabled).toBe(true)
    expect(view.rows()[0]!.textContent).toContain("Un boost tourne déjà")
    expect(view.rows()[0]!.querySelector("button")!.disabled).toBe(true)
    vi.useRealTimers()
  })

  it("says what the server refused", () => {
    const view = mount({ startError: "Un boost tourne déjà : attendez la fin de celui-ci." })
    expect(view.text()).toContain("Un boost tourne déjà : attendez la fin de celui-ci.")
  })

  const menu = (boosts: Boosts) => (
    <MenuScreen
      profile={{ name: "Soldat", avatarUrl: "", roy: null } as never}
      difficulties={[]}
      onPlay={() => {}}
      settings={DEFAULT_SETTINGS}
      onSettingsChange={() => {}}
      shop={
        {
          weapons: { account: null },
          character: { account: null },
        } as never
      }
      locker={{ account: null } as never}
      wardrobe={{ account: null } as never}
      boosts={boosts}
      savedWardrobe={
        {
          look: {},
        } as never
      }
      onWardrobeChange={() => {}}
    />
  )

  it("is reached from the chip of the home: the stock when nothing runs, counted down when one does, nowhere when nothing is held", () => {
    vi.useFakeTimers()
    vi.setSystemTime(Date.parse("2026-12-28T12:00:01Z"))
    const held = renderElement(menu(boostsOf()))
    const chip = held.container.querySelector<HTMLButtonElement>(".boost-chip")!

    expect(chip.className).toContain("is-inactive")
    expect(chip.querySelector(".boost-chip__icon")).not.toBeNull()
    expect(chip.textContent).toBe("×3")
    expect(chip.getAttribute("aria-label")).toBe("Boosts d’XP en réserve : 3")

    act(() => chip.click())
    expect(held.container.textContent).toContain("Boost d’XP 30 minutes")
    held.unmount()

    const running = renderElement(
      menu(
        boostsOf({
          running: { id: "xp-30", endsAt: Date.parse("2026-12-28T12:30:00Z") },
        }),
      ),
    )
    expect(running.container.querySelector(".boost-chip")!.className).toContain("is-active")
    expect(running.container.querySelector(".boost-chip")!.textContent).toBe("29 min 59 s")
    running.unmount()

    const none = renderElement(menu(boostsOf({ stock: new Map() })))
    expect(none.container.querySelector(".boost-chip")).toBeNull()
    none.unmount()
    vi.useRealTimers()
  })

  it("is reached from the chip of the pause, which sits there as on the home", () => {
    const mounted = renderElement(
      <PauseScreen
        boosts={boostsOf()}
        weapons={{
          items: [],
          activeSlot: 0,
        }}
        mods={[]}
        settings={DEFAULT_SETTINGS}
        onSettingsChange={() => {}}
        onResume={() => {}}
        onQuit={() => {}}
        onChangeView={() => {}}
      />,
    )
    const chip = mounted.container.querySelector<HTMLButtonElement>(".boost-chip")!
    expect(chip.textContent).toBe("×3")

    act(() => chip.click())
    expect(mounted.container.textContent).toContain("Boost d’XP 30 minutes")
  })
})
