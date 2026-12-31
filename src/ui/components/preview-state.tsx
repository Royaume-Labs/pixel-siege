/*
 * What is said on the plate of a preview while the game has not drawn
 * anything yet, or could not.
 */

export interface PreviewStateProps {
  state: "ready" | "loading" | "failed"
}

export const PreviewState = ({ state }: PreviewStateProps) => {
  if (state === "failed") return (
    <p className="wardrobe__note">
      Aperçu indisponible.
    </p>
  )
  if (state === "loading") {
    return (
      <p className="wardrobe__note" role="status">
        Chargement de l’aperçu…
      </p>
    )
  }

  return null
}
