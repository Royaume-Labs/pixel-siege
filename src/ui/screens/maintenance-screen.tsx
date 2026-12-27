import { Heading } from '../components/heading.tsx'
import { Screen } from '../components/screen.tsx'

/** The game has been closed by an administrator. */
export function MaintenanceScreen() {
  return (
    <Screen label="Maintenance" className="ui-screen--centered ui-screen--solid">
      <Heading level={1} tone="defeat" title="MAINTENANCE" subtitle="Le jeu est temporairement fermé" />
      <p className="ui-note">Reviens un peu plus tard.</p>
    </Screen>
  )
}
