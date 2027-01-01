import changelog from "/CHANGELOG.md?raw"
import { HIGHLIGHTS_TITLE, isHighlights, releasesOf, type ReleaseSection as Written } from "@/shared/changelog"
import type { Release, ReleaseSectionKind } from "@/types/releases"

/*
 * The releases are the game's own, read from `CHANGELOG.md` at the root of
 * the repository as the server and the Discord bot read it. `@/` reaches
 * `src/` alone and no import under it may climb out with `../`: the file is
 * asked for by its address from the root of the project, which Vite serves
 * in development, in the build and in the tests.
 */

/** A rubric of a release, as the interface shows it. */
type Section = Release["sections"][number]

/** The rubrics of the changelog the interface tells apart, by their title; the highlights are found as the game finds them, every other rubric tells of a novelty. */
const KIND_OF_TITLE: Readonly<Record<string, ReleaseSectionKind>> = { Corrections: "fixes", [HIGHLIGHTS_TITLE]: "highlights", Équilibrage: "balance" }

const kindOf = (section: Written): ReleaseSectionKind => (isHighlights(section) ? "highlights" : (KIND_OF_TITLE[section.title ?? ""] ?? "features"))

const sectionOf = (section: Written): Section => ({ kind: kindOf(section), title: section.title ?? "", bullets: section.bullets })

/** Every release the changelog announces, newest first; a release still to come, whose heading carries no date, is not one yet. */
export const RELEASES: readonly Release[] = releasesOf(changelog).map(({ version, date, sections }) => ({ version, date, sections: sections.map(sectionOf) }))

/** The version in course: the last one the changelog announces. */
export const CURRENT_VERSION: string = RELEASES[0].version

export const latestRelease = RELEASES[0]
