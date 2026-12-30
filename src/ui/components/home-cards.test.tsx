// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest"
import { renderElement } from "@/ui/test-helpers/render-element"
import { NextUnlockCard, nextUnlock } from "@/ui/components/next-unlock-card"
import { RunInProgress, leftAgo } from "@/ui/components/run-in-progress"
import { formatNumber } from "@/ui/screens/hud-format"
import { armIcon } from "@/game/data/kingdom-arms"

describe("what comes next", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  it("is the next level that opens something the game holds, with its picture and its name", () => {
    // Level 7: the next level opens the P90 and the Œil de faucon.
    expect(nextUnlock(7)).toMatchObject({ level: 8, name: "P90" })
    expect(nextUnlock(7)!.picture).toBe(armIcon("p90"))
    // Levels that announce nothing are passed over: after 24, the next reward is at 26.
    expect(nextUnlock(24)?.level).toBe(26)
    expect(nextUnlock(50)).toBeNull()
    // A level that opens no weapon has no picture, and its name is what it opens.
    expect(nextUnlock(16)).toMatchObject({ level: 17, picture: undefined, name: "Mods : BALLES PERÇANTES" })
  })

  it("shows the reward, the level that opens it and the progress towards it", () => {
    rendered = renderElement(<NextUnlockCard standing={{ level: 7, prestige: 0, into: 1200, needed: 1700, ready: false }} />)
    const card = rendered.container.querySelector('[aria-label="À venir"]')!
    const bar = card.querySelector('[role="progressbar"]')!

    expect(card.querySelector("img")!.getAttribute("src")).toBe(armIcon("p90"))
    expect(card.querySelector("h2")!.textContent).toBe("P90")
    expect(card.textContent).toContain("Niveau 8")
    expect(bar.getAttribute("aria-valuenow")).toBe("1200")
    expect(bar.getAttribute("aria-valuemax")).toBe("1700")
    expect(bar.textContent).toBe(`${formatNumber(1200)} / ${formatNumber(1700)} XP`)
  })

  it("says the prestige is ready at the last level", () => {
    rendered = renderElement(<NextUnlockCard standing={{ level: 50, prestige: 0, into: 900, needed: 0, ready: true }} />)
    expect(rendered.container.textContent).toContain("Prestige prête")
    expect(rendered.container.querySelector('[role="progressbar"]')).toBeNull()
  })
})

describe("the run in progress", () => {
  const run = { id: "g1", difficulty: "hard", wave: 7, score: 12300, savedAt: Date.parse("2026-12-30T12:00:00Z") }
  const now = Date.parse("2026-12-30T14:00:00Z")

  it("says how long ago in French", () => {
    expect(leftAgo(now - 20_000, now)).toBe("à l’instant")
    expect(leftAgo(now - 5 * 60_000, now)).toBe("il y a 5 minutes")
    expect(leftAgo(now - 2 * 3_600_000, now)).toBe("il y a 2 heures")
    expect(leftAgo(now - 3 * 86_400_000, now)).toBe("il y a 3 jours")
  })

  it("says where the run stands: its wave, its difficulty, its score, and when it was left", () => {
    const rendered = renderElement(<RunInProgress run={run} now={now} />)
    const figures = [...rendered.container.querySelectorAll("dd")].map((entry) => entry.textContent)

    expect(figures).toEqual(["7", "DIFFICILE", formatNumber(12300)])
    expect(rendered.container.textContent).toContain("Laissée il y a 2 heures")
    rendered.unmount()
  })
})
