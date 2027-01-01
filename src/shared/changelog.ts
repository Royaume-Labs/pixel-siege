/** The headings of a release in `CHANGELOG.md`: `## [0.2.0] - 2026-12-27` and `### Multijoueur`. */
const HEADING = /^## \[([^\]\n]+)\] - (\d{4}-\d{2}-\d{2})\s*$/
const SECTION = /^### (.+?)\s*$/
/** The section whose bullets the Discord card shows as the highlights of a release. */
export const HIGHLIGHTS_TITLE = "À retenir"

export interface ReleaseSection {
  /** The `###` heading, or `null` for bullets before any heading. */
  title: string | null
  /** Each bullet, its wrapped lines joined. */
  bullets: string[]
}

export interface Release {
  version: string
  /** `YYYY-MM-DD`. */
  date: string
  sections: ReleaseSection[]
}

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim()

/** Whether a section holds the highlights shown on Discord. */
export const isHighlights = (section: ReleaseSection) => section.title !== null && plain(section.title) === plain(HIGHLIGHTS_TITLE)

/** Every release of the changelog, newest first as written. */
export const releasesOf = (markdown: string): Release[] => {
  const lines = markdown.split(/\r?\n/)
  const releases: Release[] = []
  let release: Release | null = null
  let section: ReleaseSection | null = null

  for (const line of lines) {
    const heading = HEADING.exec(line)

    if (heading) {
      release = {
        version: heading[1]!,
        date: heading[2]!,
        sections: [],
      }
      section = null
      releases.push(release)
      continue
    }
    // Another title ends the release, even when it is not a version.
    if (/^## /.test(line)) {
      release = null
      section = null
      continue
    }
    if (!release) continue

    const title = SECTION.exec(line)

    if (title) {
      section = {
        title: title[1] ?? null,
        bullets: [],
      }
      release.sections.push(section)
      continue
    }

    if (line.startsWith("- ")) {
      if (!section) {
        section = {
          title: null,
          bullets: [],
        }
        release.sections.push(section)
      }

      section.bullets.push(line.slice(2).trim())
    } else if (/^\s+\S/.test(line) && section?.bullets.length) {
      // A bullet wrapped over several lines carries on indented.
      section.bullets[section.bullets.length - 1] += ` ${line.trim()}`
    }
  }

  return releases
}

/** The first release of the file; `null` until a heading is there. */
export const latestRelease = (markdown: string): Release | null => releasesOf(markdown)[0] ?? null
