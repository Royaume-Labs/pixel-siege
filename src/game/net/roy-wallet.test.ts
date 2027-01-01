import { describe, expect, it, vi } from "vitest"
import { RoyWallet } from "@/game/net/roy-wallet"

/** A server answering `reply` to each request, which keeps what it was asked. */
const server = (reply: (url: string) => object) => {
  const asked: string[] = []
  const send = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url
    asked.push(`${init?.method ?? "GET"} ${url}`)
    return new Response(JSON.stringify(reply(url)), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    })
  })

  return { asked, send }
}

const ON = { enabled: true, balance: 500 }
const PAID = { result: "paid", balance: 400, amount: 5 }

describe("the wallet in ROY", () => {
  it("reads from the server whether ROY is set up and what the balance is, and pays through it", async () => {
    const { asked, send } = server((url) => (url === "/api/roy/wallet" ? ON : PAID))
    const wallet = new RoyWallet(send)

    expect(wallet.enabled).toBe(false)
    await wallet.refresh()
    expect(wallet.enabled).toBe(true)
    expect(wallet.balance).toBe(500)
    expect(await wallet.pay("second-chance", 1)).toBe("paid")
    expect(wallet.balance).toBe(400)
    expect(asked).toEqual(["GET /api/roy/wallet", "POST /api/roy/purchases"])
  })

  it("shut, asks the server nothing: pays, buys, refunds and rewards nothing, and reads disabled; open again, as the server said of it", async () => {
    const { asked, send } = server((url) => (url === "/api/roy/wallet" ? ON : PAID))
    const wallet = new RoyWallet(send)
    await wallet.refresh()

    wallet.close()
    expect(wallet.enabled).toBe(false)
    expect(await wallet.pay("second-chance", 1)).toBe("unavailable")
    expect(await wallet.buy("weapon", 1)).toEqual({ result: "unavailable", receipt: null })
    expect(await wallet.refund("receipt")).toBe("unavailable")
    expect(await wallet.reward(1, { "zombie-standard": 3 })).toBe(0)
    expect(wallet.balance).toBe(500)
    // A refresh over the shut wallet learns the balance still, and opens nothing.
    await wallet.refresh()
    expect(wallet.enabled).toBe(false)
    expect(asked).toEqual(["GET /api/roy/wallet", "GET /api/roy/wallet"])

    wallet.open()
    expect(wallet.enabled).toBe(true)
    expect(await wallet.pay("second-chance", 1)).toBe("paid")
    expect(await wallet.reward(1)).toBe(5)
    expect(asked.slice(2)).toEqual(["POST /api/roy/purchases", "POST /api/roy/rewards"])
  })

  it("stays as the server said of it once open: shut over ROY not set up, it is not open for all that", async () => {
    const { send } = server(() => ({ enabled: false, balance: null }))
    const wallet = new RoyWallet(send)
    await wallet.refresh()

    wallet.close()
    wallet.open()
    expect(wallet.enabled).toBe(false)
  })
})
