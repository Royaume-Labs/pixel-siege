import { useEffect, type ReactNode } from "react"
import { useGame } from "@/engine/game/context"
import type { StartRefusal } from "@/engine/game/start"
import { LOBBY_ERRORS, type LobbyError } from "@/engine/server/lobby"
import type { SaveEntry } from "@/engine/server/saved-games"
import { saveLevelPassed } from "@/engine/server/notices"
import type { IconName } from "@/components/icons/pixel-icon"
import type { ColourTone } from "@/components/ui/tone"
import { useToast } from "@/components/ui/toast-provider"
import { formatNumber } from "@/lib/format"

interface Notice {
  kicker: string
  title: string
  detail?: ReactNode
  tone?: ColourTone
  icon?: IconName
}

/** What the engine could not do, in the words of the game. */
const UNRENDERABLE: Notice = {
  kicker: "WebGL indisponible",
  title: "Le jeu ne peut pas s’afficher dans ce navigateur",
  detail: "Activez l’accélération matérielle dans les réglages du navigateur, ou essayez un navigateur récent, puis rechargez la page.",
  tone: "danger",
  icon: "warning",
}

const NO_MAP: Notice = { kicker: "Carte", title: "Impossible de charger la carte", detail: "Réessayez.", tone: "danger", icon: "warning" }
const NO_SAVE: Notice = {
  kicker: "Partie",
  title: "Impossible de reprendre la partie",
  detail: "Cette partie n’existe plus sur le serveur.",
  tone: "danger",
  icon: "warning",
}

/** Why the game started no run. */
const REFUSALS: Readonly<Record<StartRefusal, Notice>> = {
  maintenance: { kicker: "Maintenance", title: "Le jeu est temporairement fermé", detail: "Reviens un peu plus tard.", tone: "danger", icon: "warning" },
  "signed-out": {
    kicker: "Connexion",
    title: "Connectez-vous pour jouer",
    detail: (
      <a href="/api/auth/login" className="text-text hover:text-roy-bright">
        Se connecter avec Discord
      </a>
    ),
    tone: "siege",
    icon: "users",
  },
  offline: { kicker: "Serveur", title: "Le serveur ne répond pas", detail: "Rechargez la page dans un instant.", tone: "danger", icon: "warning" },
}

const noLobby = (error: LobbyError): Notice => ({ kicker: "Multijoueur", title: LOBBY_ERRORS[error], tone: "danger", icon: "warning" })

/** The run under way gave way to the save the player already holds. */
const heldNotice = (held: SaveEntry): Notice => ({
  kicker: "Partie enregistrée",
  title: "Une partie vous attend déjà",
  detail: `Le serveur garde une seule partie par joueur : celle-ci s’arrête ici. Reprenez la vague ${formatNumber(held.wave)} depuis l’accueil.`,
  tone: "danger",
  icon: "warning",
})

/** Says what the engine refused, each time it does: the screens of these refusals are to come, the interface says them for now. */
export const useRunNotices = () => {
  const { toast } = useToast()
  const { failed, mapError, lostGame, lobbyError, refusal, heldSave, acknowledgeHeld, levelUp } = useGame()

  useEffect(() => {
    if (failed) toast(UNRENDERABLE)
  }, [failed, toast])

  useEffect(() => {
    if (mapError) toast(NO_MAP)
  }, [mapError, toast])

  useEffect(() => {
    if (lostGame) toast(NO_SAVE)
  }, [lostGame, toast])

  useEffect(() => {
    if (lobbyError) toast(noLobby(lobbyError))
  }, [lobbyError, toast])

  useEffect(() => {
    if (refusal) toast(REFUSALS[refusal.kind])
  }, [refusal, toast])

  useEffect(() => {
    if (!heldSave) return
    toast(heldNotice(heldSave))
    acknowledgeHeld()
  }, [heldSave, toast, acknowledgeHeld])

  // A level passed is kept for the bell of the notifications.
  useEffect(() => {
    if (levelUp !== undefined) saveLevelPassed(levelUp)
  }, [levelUp])
}
