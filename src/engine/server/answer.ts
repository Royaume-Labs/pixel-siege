/*
 * How a hook asks the server and reads its answer: the init of a request
 * carrying JSON, the body read once, and what the status and the body say of
 * a sale. Every hook goes through here: none decodes an answer of its own.
 */
import { SHOP_REFUSALS, type ShopRefusal } from "@/engine/server/refusals"

/** The init of a request whose `body` is JSON. */
export const jsonBody = (method: string, body: object): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
})

/** The JSON of the body of `response`; `null` where there is none or it cannot be read. A boundary: the caller casts what it expects. */
export const bodyOf = async (response: Response): Promise<unknown> => {
  try {
    return await response.json()
  } catch {
    return null
  }
}

/** An answer read once: its status, whether it went through, the code its body carries and the body itself. */
export interface Answer {
  ok: boolean
  status: number
  /** What the body says of the outcome: `error` of a refusal, else `result`; `undefined` without either. */
  code: unknown
  /** The body, `null` where there is none. */
  body: unknown
}

export const answerOf = async (response: Response): Promise<Answer> => {
  const body = await bodyOf(response)
  const coded = (body ?? {}) as {
    error?: unknown
    result?: unknown
  } | null

  return {
    ok: response.ok,
    status: response.status,
    code: coded?.error ?? coded?.result,
    body,
  }
}

/** The `result` of an answer that went through, `"failed"` for any other status: what a purchase of the shops says. */
export const resultOf = async (response: Response): Promise<unknown> => {
  const answer = await answerOf(response)

  return answer.ok ? ((answer.body as { result?: unknown } | null)?.result ?? "failed") : "failed"
}

/**
 * How the server refuses a sale, from the status and the code of its answer:
 * 402 short of ROY, 503 ROY not set up, and a 404 only where its body says
 * the player has no ROY account, since a route the server lacks answers 404
 * as well. Anything else is `failed`; `null` when it went through.
 */
export const saleRefusalOf = ({ ok, status, code }: Answer): ShopRefusal | null => {
  if (ok) return null
  if (status === 402) return "insufficient"
  if (status === 503) return "unknown-player"
  if (status === 404 && code === "unknown-player") return "unknown-player"

  return "failed"
}

/** What a refusal of a sale says, as the player reads it; `""` when it went through. */
export const saleRefusalLine = (answer: Answer): string => {
  const refusal = saleRefusalOf(answer)

  return refusal ? SHOP_REFUSALS[refusal] : ""
}
