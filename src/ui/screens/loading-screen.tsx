import { Progress } from '@base-ui/react/progress'
import { Heading } from '../components/heading.tsx'
import { Screen } from '../components/screen.tsx'

/** Shown while the models of a run load: the length is unknown. */
export function LoadingScreen() {
  return (
    <Screen label="Chargement" className="ui-screen--centered ui-screen--solid">
      <Heading title="CHARGEMENT" subtitle="Préparation du terrain" />
      <Progress.Root value={null} aria-label="Chargement" className="loading">
        <Progress.Track className="ui-gauge ui-panel">
          <Progress.Indicator className="loading__indicator" />
        </Progress.Track>
      </Progress.Root>
    </Screen>
  )
}
