/*
 * A release the player has not read: said on the home, with the way to its
 * notes or to later.
 */
import { isHighlights, type Release } from "@/shared/changelog"
import { Button } from "@/ui/components/button"

export interface UpdatePromptProps {
  release: Release
  onRead: () => void
  onLater: () => void
}

/** What to say of a release in two lines: its highlights, or its first bullets. */
const shown = (release: Release) => (release.sections.find(isHighlights) ?? release.sections[0])?.bullets.slice(0, 2) ?? []

export const UpdatePrompt = ({ release, onRead, onLater }: UpdatePromptProps) => {
  return (
    <section className="update-prompt" aria-label="Nouvelle mise à jour">
      <p className="ui-heading__kicker">Nouvelle mise à jour</p>
      <h2 className="update-prompt__title">Version {release.version}</h2>
      <ul className="update-prompt__list">
        {shown(release).map((bullet) => (
          <li key={bullet}>{bullet}</li>
        ))}
      </ul>
      <div className="update-prompt__actions">
        <Button variant="primary" onClick={onRead}>
          LIRE
        </Button>
        <Button onClick={onLater}>PLUS TARD</Button>
      </div>
    </section>
  )
}
