import { useState, type ReactNode } from "react"
import { short } from "@/engine/server/balance"
import { PURCHASE_REFUSALS } from "@/engine/server/refusals"

export interface PurchaseOptions<Result extends string> {
  /** What the purchase costs: said at once when the balance cannot pay it. */
  price: number
  /** The ROY of the player; `null` while the balance cannot be read: the server then decides. */
  balance: number | null
  /** Asks the server, and answers what it said, `"failed"` when it could not be asked. */
  buy: () => Promise<Result | "failed">
  /** What each refusal says; the words of the purchases by default. */
  refusals?: Readonly<Record<string, string>>
}

/**
 * A purchase in two clicks: the question, then the answer of the server as a
 * note, and the announcement of what was paid. Never in one click. The balance
 * is read here too: `short` says that it cannot pay, and shuts the way to buy.
 */
export const usePurchase = <Result extends string>({ price, balance, buy, refusals = PURCHASE_REFUSALS }: PurchaseOptions<Result>) => {
  const [asking, setAsking] = useState(false)
  const [buying, setBuying] = useState(false)
  const [note, setNote] = useState<ReactNode>("")
  /** Counts what was paid for, to announce each one. */
  const [bought, setBought] = useState(0)
  /** How the last one was had: paid, or given. */
  const [taken, setTaken] = useState<"paid" | "claimed" | null>(null)
  /** Whether the balance cannot pay another amount, by the test of the contract. */
  const shortOf = (amount: number) => short(balance, amount)

  /** Asks the server, and answers what it said: what the screen may keep of what was bought. */
  const confirm = async (): Promise<Result | "failed"> => {
    setAsking(false)
    setBuying(true)
    const result = await buy()
    setBuying(false)
    setNote(refusals[result] ?? "")

    if (result === "paid" || result === "claimed") {
      setTaken(result === "paid" ? "paid" : "claimed")
      setBought((count) => count + 1)
    }

    return result
  }

  return {
    asking,
    buying,
    note,
    bought,
    taken,
    /** The balance cannot pay the price: nothing is asked of the server then. */
    short: shortOf(price),
    /** Whether the balance cannot pay another price, by the same test. */
    shortOf,
    ask: () => setAsking(true),
    cancel: () => setAsking(false),
    confirm,
    /** Forgets the note of the last purchase: a screen that shows another thing in its place. */
    clearNote: () => setNote(""),
    dismiss: () => setBought(0),
  }
}
