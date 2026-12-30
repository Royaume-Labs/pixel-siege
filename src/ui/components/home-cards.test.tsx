// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { QuestSlot, QuestsAnswer } from "@/shared/types/quests"
import type { Quests } from "@/ui/hooks/use-quests"
import { renderElement } from "@/ui/test-helpers/render-element"
import { DONE, QuestBlock, rewardLine } from "@/ui/components/quest-block"
import { NextUnlockBlock, nextUnlock } from "@/ui/components/next-unlock-block"
import { QuestsPanel, nextSeriesLine } from "@/ui/components/quests-panel"
import { RunInProgress, leftAgo } from "@/ui/components/run-in-progress"
import { formatNumber } from "@/ui/screens/hud-format"
import { armIcon } from "@/game/data/kingdom-arms"

const quest = (over: Partial<QuestSlot>): QuestSlot => ({
  id: "q",
  kind: "kills",
  tier: "easy",
  label: "Éliminez 45 zombies",
  progress: 12,
  goal: 45,
  xp: 450,
  roy: 20,
  done: false,
  claimed: false,
  ...over,
})

/** What the hook holds, around an answer of the server. */
const hooked = (over: Partial<QuestsAnswer>): Quests => ({
  quests: {
    open: true,
    opensAt: 1,
    series: 0,
    drawnAt: 1,
    endsAt: null,
    slots: [],
    ...over,
  },
  failed: false,
  pending: false,
  busy: false,
  done: [],
  refresh: async () => null,
  claim: async () => null,
})

const standing = { level: 7, prestige: 0, into: 1200, needed: 1700, ready: false }

describe("a quest's line", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  it("says what to do, how far, and what it gives: nothing to press", () => {
    const onClaim = vi.fn()
    rendered = renderElement(<QuestBlock quest={quest({})} onClaim={onClaim} />)
    const line = rendered.container.querySelector("li")!

    expect(line.querySelector("p")!.textContent).toBe("Éliminez 45 zombies")
    expect(line.textContent).toContain(`${formatNumber(12)} / ${formatNumber(45)}`)
    expect(line.textContent).toContain("+450 XP · +20 ROY")
    expect(rewardLine({ xp: 300, roy: 0 })).toBe("+300 XP")
    expect(line.querySelector("button")).toBeNull()
    expect(line.getAttribute("data-done")).toBeNull()
  })

  it("marks a finished one and offers its reward, the only press; a reward taken is only marked", () => {
    const onClaim = vi.fn()
    rendered = renderElement(<QuestBlock quest={quest({ done: true })} onClaim={onClaim} />)
    const line = rendered.container.querySelector("li")!

    expect(line.textContent).toContain(DONE)
    expect(line.getAttribute("data-done")).toBe("true")
    expect(line.querySelector("p")!.className).toContain("line-through")
    act(() => line.querySelector("button")!.click())
    expect(onClaim).toHaveBeenCalledWith("q")

    rendered.unmount()
    rendered = renderElement(<QuestBlock quest={quest({ done: true, claimed: true })} onClaim={onClaim} />)
    expect(rendered.container.textContent).toContain(DONE)
    expect(rendered.container.querySelector("button")).toBeNull()
  })
})

describe("the quests of the day", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  it("lists the day's quests, compact, and when the next series comes", () => {
    rendered = renderElement(
      <QuestsPanel
        quests={hooked({
          endsAt: Date.now() + (12 * 60 + 34) * 60_000,
          slots: [
            quest({ id: "a" }),
            quest({ id: "b", done: true }),
          ],
        })}
        standing={standing}
        onClaim={() => {}}
      />,
    )
    const panel = rendered.container.querySelector('[aria-label="Quêtes du jour"]')!

    expect(panel.querySelectorAll("li")).toHaveLength(2)
    expect(panel.textContent).toContain("QUÊTES DU JOUR")
    expect(panel.textContent).toMatch(/Prochaine série dans 12 h 3[34] min/)
    expect(nextSeriesLine(null, 0)).toBe("")
  })

  it("shows the next level's reward as one line while the quests hold nothing", () => {
    expect(nextUnlock(7)).toMatchObject({ level: 8, name: "P90", picture: armIcon("p90") })
    expect(nextUnlock(24)?.level).toBe(26)
    expect(nextUnlock(50)).toBeNull()

    rendered = renderElement(
      <QuestsPanel
        quests={hooked({
          open: false,
          slots: [],
        })}
        standing={standing}
        onClaim={() => {}}
      />,
    )
    const line = rendered.container.querySelector('[aria-label="À venir"]')!

    expect(line.querySelector("img")!.getAttribute("src")).toBe(armIcon("p90"))
    expect(line.textContent).toContain("P90")
    expect(line.textContent).toContain("niveau 8")
    expect(line.querySelector('[role="progressbar"]')!.getAttribute("aria-valuenow")).toBe("1200")
    rendered.unmount()

    rendered = renderElement(<QuestsPanel quests={null} standing={standing} onClaim={() => {}} />)
    expect(rendered.container.querySelector('[aria-label="À venir"]')).not.toBeNull()
  })

  it("says the prestige is ready at the last level", () => {
    rendered = renderElement(<NextUnlockBlock standing={{ ...standing, level: 50, needed: 0, ready: true }} />)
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
    expect([...rendered.container.querySelectorAll("dd")].map((entry) => entry.textContent)).toEqual(["7", "DIFFICILE", formatNumber(12300)])
    expect(rendered.container.textContent).toContain("Laissée il y a 2 heures")
    rendered.unmount()
  })
})
