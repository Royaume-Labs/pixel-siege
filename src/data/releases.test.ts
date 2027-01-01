import { describe, expect, it } from "vitest"
import { HIGHLIGHTS_TITLE } from "@/shared/changelog"
import { CURRENT_VERSION, RELEASES, latestRelease } from "@/data/releases"

describe("the releases", () => {
  it("are read off the changelog of the game: announced ones alone, the last one in course", () => {
    expect(RELEASES.length).toBeGreaterThanOrEqual(7)
    expect(latestRelease).toBe(RELEASES[0])
    expect(CURRENT_VERSION).toBe(RELEASES[0]?.version)
    expect(RELEASES.every(({ date }) => /^\d{4}-\d{2}-\d{2}$/.test(date))).toBe(true)
    const dates = RELEASES.map(({ date }) => date)
    expect(dates).toEqual([...dates].sort().reverse())
  })

  it("tell each rubric of a release, the highlights first as the game finds them", () => {
    for (const release of RELEASES) {
      expect(release.sections.length, release.version).toBeGreaterThan(0)
      for (const section of release.sections) {
        expect(section.bullets.length, `${release.version} ${section.title}`).toBeGreaterThan(0)
        expect(["highlights", "features", "fixes", "balance"]).toContain(section.kind)
      }
      const highlights = release.sections.filter(({ kind }) => kind === "highlights")
      expect(
        highlights.map(({ title }) => title),
        release.version,
      ).toEqual(highlights.map(() => HIGHLIGHTS_TITLE))
    }
    expect(RELEASES[0]?.sections[0]).toMatchObject({ kind: "highlights", title: HIGHLIGHTS_TITLE })
    // A rubric the changelog has not written in a released version yet still reads as the interface files it.
    for (const [title, kind] of [
      ["Corrections", "fixes"],
      ["Équilibrage", "balance"],
    ] as const) {
      expect(
        RELEASES.flatMap(({ sections }) => sections)
          .filter((section) => section.title === title)
          .every((section) => section.kind === kind),
      ).toBe(true)
    }
    expect(RELEASES.flatMap(({ sections }) => sections).some(({ kind }) => kind !== "highlights")).toBe(true)
  })
})
