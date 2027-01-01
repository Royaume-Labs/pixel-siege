import type { ScreenComponentProps } from "@/app/router/screen-registry"
import { navigate, useNavigation } from "@/app/router/navigation"
import { screenOf } from "@/app/router/screens"
import { Screen } from "@/components/layout/screen"
import { Heading } from "@/components/ui/heading"
import { Panel } from "@/components/ui/panel"
import { EmptyState } from "@/components/ui/empty-state"
import { Button } from "@/components/ui/button"

/** A screen of the brief whose turn has not come yet in the prototype: it says so, and the way back. */
export const PendingScreen = (_props: ScreenComponentProps) => {
  const { screen } = useNavigation()
  const definition = screenOf(screen)
  return (
    <Screen label={definition.title}>
      <div className="mx-auto flex w-full max-w-720 flex-1 flex-col justify-center gap-32">
        <Heading
          kicker="Prototype"
          title={definition.title}
          subtitle="Les fondations et l'accueil d'abord : cet écran arrive juste après, sur le même design system."
        />
        <Panel variant="plate" texture="dither" padding="none">
          <EmptyState
            icon={definition.icon}
            title="En construction"
            description="Composants, tokens et navigation sont prêts ; la page s'assemble dessus à l'étape suivante."
          />
        </Panel>
        <Button variant="ghost" icon="home" onClick={() => navigate("home")} className="self-start">
          Retour à l'accueil
        </Button>
      </div>
    </Screen>
  )
}
