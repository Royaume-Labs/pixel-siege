/*
 * The proof of a purchase, handed to the browser and shown back to sell the
 * weapon: an HMAC with the server secret over the member, the transaction,
 * the item, the price and the time. Nobody forges one, nor changes what it
 * says; the store alone says whether the purchase was real and still unpaid.
 */
import { createHmac, timingSafeEqual } from "node:crypto"

export interface PurchaseReceipt {
  discordID: string
  transactionID: string
  item: string
  price: number
  /** When the purchase was paid, in milliseconds. */
  at: number
}

/** Tells the key of a receipt from the other uses of the server secret. */
const CONTEXT = "roy-receipt"
/** A receipt is a few dozen bytes: anything longer is not one of ours. */
const MAX_LENGTH = 512

const sign = (secret: string, payload: string) => createHmac("sha256", secret).update(`${CONTEXT}:${payload}`).digest("base64url")

export const sealReceipt = (secret: string, receipt: PurchaseReceipt) => {
  const payload = Buffer.from(JSON.stringify(receipt)).toString("base64url")

  return `${payload}.${sign(secret, payload)}`
}

/** @returns The purchase the receipt proves, or `null` when this server signed none such. */
export const openReceipt = (secret: string, sealed: string): PurchaseReceipt | null => {
  if (typeof sealed !== "string" || sealed.length > MAX_LENGTH) return null

  const [payload, signature, ...rest] = sealed.split(".")

  if (!payload || !signature || rest.length > 0) return null

  const expected = Buffer.from(sign(secret, payload))
  const given = Buffer.from(signature)

  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null

  try {
    const receipt = JSON.parse(Buffer.from(payload, "base64url").toString()) as Partial<PurchaseReceipt>

    if (typeof receipt.discordID !== "string" || typeof receipt.transactionID !== "string" || typeof receipt.item !== "string") return null
    if (!Number.isInteger(receipt.price) || !Number.isInteger(receipt.at) || receipt.price! < 1) return null

    return receipt as PurchaseReceipt
  } catch {
    return null
  }
}
