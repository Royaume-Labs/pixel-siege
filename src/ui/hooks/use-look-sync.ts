import { useEffect } from "react"
import type { SoldierPreview } from "@/ui/hooks/use-soldier-preview"
import type { Look } from "@/ui/hooks/use-wardrobe"

/**
 * Tells the server what the soldier wears, with a picture of it as the game
 * draws it: the profile of the player, on Discord above all, is read from
 * what is kept there. A look tried on, never saved, says nothing; a server
 * that cannot be reached loses nothing, the game keeps its own look.
 */
export const useLookSync = (preview: SoldierPreview | null, look: Look | null) => {
  // As text: the same pieces in another order of keys are the same look.
  const worn = look ? JSON.stringify(look) : null

  useEffect(() => {
    if (!preview || !worn) return

    let gone = false

    preview
      .thumbnail(JSON.parse(worn) as Look, null, () => !gone)
      .catch(() => "")
      .then((portrait) => {
        if (gone) return

        void fetch("/api/wardrobe/worn", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ look: JSON.parse(worn) as Look, ...(portrait && { portrait }) }),
        }).catch(() => undefined)
      })

    return () => {
      gone = true
    }
  }, [preview, worn])
}
