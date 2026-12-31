import { Heading } from "@/ui/components/heading"
import { Screen } from "@/ui/components/screen"

/** The browser cannot render the game. */
export const WebglScreen = () => {
  return (
    <Screen label="WebGL indisponible" className="ui-screen--centered">
      <Heading level={1} tone="defeat" title="WEBGL INDISPONIBLE" subtitle="Le jeu ne peut pas s’afficher dans ce navigateur" />
      <p className="ui-note">Activez l’accélération matérielle dans les réglages du navigateur, ou essayez un navigateur récent, puis rechargez la page.</p>
    </Screen>
  )
}
