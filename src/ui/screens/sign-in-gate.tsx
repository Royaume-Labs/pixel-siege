import type { ReactNode } from "react"
import { Button } from "@/ui/components/button"
import { GameLogo } from "@/ui/components/game-logo"
import { Heading } from "@/ui/components/heading"
import { Panorama } from "@/ui/components/panorama"
import { Screen } from "@/ui/components/screen"
import { useDiscordSession, type DiscordProfile } from "@/ui/hooks/use-discord-session"

const signIn = () => {
  window.location.assign("/api/auth/login")
}

/** The game is only mounted once the server lets this browser play. */
export const SignInGate = ({ children }: { children: (profile: DiscordProfile | null) => ReactNode }) => {
  const { session, profile } = useDiscordSession()

  if (session === "checking") return null
  if (session === "allowed") return children(profile)

  const failed = new URLSearchParams(window.location.search).has("login")
  return (
    <>
      <Panorama />
      <Screen label="Connexion" className="ui-screen--centered">
        <Heading level={1} title={<GameLogo />} subtitle="Connectez-vous pour jouer" />
        {session === "offline" ? (
          <p className="ui-note">Le serveur ne répond pas. Rechargez la page dans un instant.</p>
        ) : (
          <>
            {failed && (
              <p className="ui-note" role="alert">
                La connexion a échoué, réessayez.
              </p>
            )}
            <Button variant="primary" autoFocus onClick={signIn}>
              SE CONNECTER AVEC DISCORD
            </Button>
          </>
        )}
      </Screen>
    </>
  )
}
