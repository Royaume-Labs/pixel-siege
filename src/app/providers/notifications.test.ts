// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest"
import type { QuestSlot } from "@/shared/types/quests"
import type { NoticesRecord } from "@/engine/server/notices"
import { levelUpLines, NOTHING_OPENED, unlocksOfLevel } from "@/engine/server/level-up"
import { CURRENT_VERSION } from "@/data/releases"
import { notificationsOf } from "@/app/providers/notifications"

const RELEASE_READ = "pixel-siege:release-read"
const nothing: NoticesRecord = { read: [], levels: [] }
const held = { gifts: [], done: [], drawnAt: null }

const quest = (over: Partial<QuestSlot>): QuestSlot => ({
  id: "kills:zombie-runner:smg:town",
  kind: "kills",
  tier: "easy",
  label: "60 runners",
  progress: 60,
  goal: 60,
  xp: 150,
  roy: 100,
  done: true,
  claimed: false,
  ...over,
})

describe("the notices of the bell", () => {
  beforeEach(() => window.localStorage.clear())

  it("tells of the latest release until it is read, and never a player who met none", () => {
    // A player who never came across a release has nothing unread.
    expect(notificationsOf(held, nothing, [])).toEqual([])

    // The interface of before kept the last release the player read.
    window.localStorage.setItem(RELEASE_READ, "0.0.1")
    expect(notificationsOf(held, nothing, []).map((notice) => [notice.id, notice.kind, notice.link])).toEqual([
      [`release:${CURRENT_VERSION}`, "release", "updates"],
    ])

    expect(notificationsOf(held, { ...nothing, read: [`release:${CURRENT_VERSION}`] }, [])).toEqual([])
  })

  it("keeps a gift to take, a level passed with what it opens, and a quest whose reward waits", () => {
    const list = notificationsOf({ gifts: ["kingdom:1"], done: [quest({})], drawnAt: 50 }, { read: [], levels: [{ level: 10, at: 20, read: false }] }, [])

    expect(list.map((notice) => [notice.id, notice.kind, notice.read])).toEqual([
      ["gift:kingdom:1", "gift", false],
      ["level:10", "level-up", false],
      ["quest:kills:zombie-runner:smg:town", "quest", false],
    ])
    expect(list[0]?.link).toBe("locker-room")
    expect(list[1]?.detail).toBe(levelUpLines(unlocksOfLevel(10)).join(" ") || NOTHING_OPENED)
    expect(list[2]?.detail).toBe("60 runners : la récompense vous attend.")
  })

  it("says a boost that ended once, and marks what was read", () => {
    const ended = [{ id: "xp-60" as const, at: 30 }]
    const id = "boost:xp-60:30"

    expect(notificationsOf(held, nothing, ended).map((notice) => [notice.id, notice.kind])).toEqual([[id, "boost"]])
    expect(notificationsOf(held, { ...nothing, read: [id] }, ended)[0]?.read).toBe(true)
    expect(notificationsOf(held, { ...nothing, levels: [{ level: 3, at: 1, read: true }] }, []).every((notice) => notice.read)).toBe(true)
  })
})
