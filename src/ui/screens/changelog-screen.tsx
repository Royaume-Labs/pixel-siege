import changelogMarkdown from "@/../CHANGELOG.md?raw"
import { isHighlights, releasesOf, type Release } from "@/shared/changelog"
import { BaseTabs } from "@/ui/base/tabs"
import { PageScreen } from "@/ui/components/page-screen"
import type { ScreenVeil } from "@/ui/components/screen"

export interface ChangelogScreenProps {
  /** `CHANGELOG.md` itself; a test hands its own copy. */
  markdown?: string
  veil?: ScreenVeil
  onBack: () => void
}

/** `2026-12-27` as a player reads it: « 27 décembre 2026 ». */
const dayFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" })

const dayOf = (date: string) => dayFormat.format(new Date(`${date}T00:00:00Z`))

const ReleaseNotes = ({ release }: { release: Release }) => {
  return (
    <div className="changelog">
      <header className="changelog__head">
        <h2 className="ui-title changelog__version">Version {release.version}</h2>
        <p className="changelog__date">{dayOf(release.date)}</p>
      </header>
      <div className="changelog__sections">
        {release.sections.map((section, at) => (
          <section
            key={`${section.title ?? "release"}:${at}`}
            className={`changelog__section ${isHighlights(section) ? "changelog__section--highlights" : ""}`}
          >
            {section.title && <h3 className="changelog__section-title">{section.title}</h3>}
            <ul className="changelog__list">
              {section.bullets.map((bullet, index) => (
                <li key={index}>{bullet}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}

/** Every release of the game, like the statistics: the versions on the left, the notes on the right. */
export const ChangelogScreen = ({ markdown = changelogMarkdown, veil, onBack }: ChangelogScreenProps) => {
  const releases = releasesOf(markdown)

  return (
    <PageScreen title="MISES À JOUR" subtitle="Tout ce qui a changé dans le jeu" veil={veil} wide onBack={onBack}>
      {releases.length === 0 ? (
        <p className="ui-note">Aucune mise à jour pour le moment.</p>
      ) : (
        <BaseTabs tabs={releases.map((release) => ({ label: release.version, content: <ReleaseNotes release={release} /> }))} />
      )}
    </PageScreen>
  )
}
