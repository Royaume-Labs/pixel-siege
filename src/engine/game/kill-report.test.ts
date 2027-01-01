import { describe, expect, it } from "vitest"
import { createKillReport } from "@/engine/game/kill-report"

describe("the report of the kills of a player", () => {
  it("counts a kill once by kind, once by what made it", () => {
    const report = createKillReport()

    report.add({ kind: "zombie-runner", weapon: "pistol", zone: "military", critical: false })
    report.add({ kind: "zombie-runner", weapon: "pistol", zone: "military", critical: false })
    report.add({ kind: "zombie-runner", weapon: "katana", zone: "military", critical: true })
    report.add({ kind: "zombie-standard", weapon: "", zone: "forest", critical: false })

    expect(report.take()).toEqual({
      kills: { "zombie-runner": 3, "zombie-standard": 1 },
      details: [
        { kind: "zombie-runner", weapon: "pistol", zone: "military", critical: false, count: 2 },
        { kind: "zombie-runner", weapon: "katana", zone: "military", critical: true, count: 1 },
        { kind: "zombie-standard", weapon: "", zone: "forest", critical: false, count: 1 },
      ],
    })
  })

  it("forgets what it gave, and tells nothing when nothing came", () => {
    const report = createKillReport()

    expect(report.take()).toBeNull()

    report.add({ kind: "zombie-runner", weapon: "pistol", zone: "military", critical: false })
    expect(report.take()?.kills).toEqual({ "zombie-runner": 1 })
    expect(report.take()).toBeNull()
  })
})
