export interface UpdateBannerProps {
  /** Whether the local player is in an online session. */
  online?: boolean
  /** Whether a run is under way. */
  inGame?: boolean
}

/** Tells the players in game that a deployment is replacing the server. */
export const UpdateBanner = ({ online = false, inGame = false }: UpdateBannerProps) => {
  const message = online
    ? "Mise à jour du serveur en cours : la partie en ligne va être coupée puis pourra être reprise après rechargement."
    : inGame
      ? "Mise à jour en cours : terminez votre vague puis rechargez la page pour l’appliquer."
      : "Mise à jour en cours : rechargez la page dans un instant."

  return (
    <div className="update-banner" role="status">
      <span className="update-banner__dot" aria-hidden="true" />
      <p>{message}</p>
    </div>
  )
}
