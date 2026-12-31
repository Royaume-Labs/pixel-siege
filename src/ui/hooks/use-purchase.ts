import { useState, type ReactNode } from "react"
import type { WardrobePurchase } from "@/shared/types/wardrobe"

export const PURCHASE_REFUSALS: Readonly<Record<string, string>> = {
  insufficient: "Pas assez de ROY.",
  "unknown-player": "Aucun compte ROY : connectez-vous d’abord au casino.",
  failed: "Achat impossible pour le moment.",
}

/**
 * A purchase in two clicks: the question, then the answer of the server as a
 * note, and the announcement of what was paid. Never in one click.
 */
export const usePurchase = <Result extends string = WardrobePurchase>(buy: () => Promise<Result | "failed">) => {
  const [asking, setAsking] = useState(false)
  const [buying, setBuying] = useState(false)
  const [note, setNote] = useState<ReactNode>("")
  /** Counts what was paid for, to announce each one. */
  const [bought, setBought] = useState(0)
  /** How the last one was had: paid, or given. */
  const [taken, setTaken] = useState<"paid" | "claimed" | null>(null)

  const confirm = async () => {
    setAsking(false)
    setBuying(true)
    const result = await buy()
    setBuying(false)
    setNote(PURCHASE_REFUSALS[result] ?? "")

    if (result === "paid" || result === ("claimed" as Result)) {
      setTaken(result as "paid" | "claimed")
      setBought((count) => count + 1)
    }
  }

  return {
    asking,
    buying,
    note,
    bought,
    taken,
    ask: () => setAsking(true),
    cancel: () => setAsking(false),
    confirm,
    dismiss: () => setBought(0),
  }
}
