// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"
import { useWardrobeAccount, type WardrobeOwnership } from "@/engine/server/use-wardrobe-account"

afterEach(() => vi.unstubAllGlobals())

const mount = () => {
  let latest: WardrobeOwnership | null = null
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const root = createRoot(document.createElement("div"))
  const Probe = () => {
    latest = useWardrobeAccount()
    return null
  }
  const show = () => act(async () => root.render(createElement(Probe)))
  return {
    show,
    get: () => latest!,
    unmount: () => act(() => root.unmount()),
  }
}

/** A server answering each route by its status and body. */
const serve = (
  routes: Record<
    string,
    {
      status: number
      body: object
    }
  >,
) => {
  const calls: {
    url: string
    init?: RequestInit
  }[] = []
  const send = vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, init })

    const route = Object.entries(routes).find(([path]) => url === path)

    return route ? Response.json(route[1].body, { status: route[1].status }) : new Response("", { status: 404 })
  })
  vi.stubGlobal("fetch", send)
  return calls
}

test("reads what the server owns, and buys through it", async () => {
  const calls = serve({
    "/api/wardrobe": {
      status: 200,
      body: {
        currency: "roy",
        balance: 4000,
        owned: ["helmet_02"],
      },
    },
    "/api/wardrobe/purchases": {
      status: 200,
      body: { result: "paid" },
    },
  })
  const hook = mount()
  await hook.show()

  expect(hook.get().selling).toBe(true)
  // A server from before the gifts were said once says nothing of it: every gift is to say.
  expect(hook.get().account).toEqual({
    currency: "roy",
    balance: 4000,
    owned: ["helmet_02"],
    gifts: [],
    unsaid: [],
  })
  expect(hook.get().owned.has("helmet_02")).toBe(true)

  const result = await act(async () => hook.get().buy("top_02"))

  expect(result).toBe("paid")
  expect(calls.at(-2)).toMatchObject({
    url: "/api/wardrobe/purchases",
    init: { method: "POST", body: JSON.stringify({ piece: "top_02" }) },
  })
  // The account is read again once bought.
  expect(calls.at(-1)!.url).toBe("/api/wardrobe")
  hook.unmount()
})

test("takes a skin the server says the player was given", async () => {
  const calls = serve({
    "/api/wardrobe": {
      status: 200,
      body: {
        currency: "roy",
        balance: 4000,
        owned: [],
        gifts: ["bots:4"],
      },
    },
    "/api/wardrobe/gifts": {
      status: 200,
      body: { result: "claimed" },
    },
  })
  const hook = mount()
  await hook.show()

  expect(hook.get().account?.gifts).toEqual(["bots:4"])
  expect(await act(async () => hook.get().claimGift("bots:4"))).toBe("claimed")
  expect(calls.at(-2)).toMatchObject({
    url: "/api/wardrobe/gifts",
    init: { method: "POST", body: JSON.stringify({ gift: "bots:4" }) },
  })
  hook.unmount()
})

test("gives everything where no server sells, and says a failed purchase", async () => {
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
  const hook = mount()
  serve({
    "/api/wardrobe/purchases": {
      status: 500,
      body: {},
    },
  })
  await hook.show()

  // A 404 is a server without ROY: the wardrobe is free, as before.
  expect(hook.get().selling).toBe(false)
  expect(hook.get().account).toBeNull()
  // Everything is the player's where nothing is sold.
  expect(hook.get().owned.has("helmet_02")).toBe(true)
  expect(await act(async () => hook.get().buy("helmet_02"))).toBe("failed")
  hook.unmount()
  consoleError.mockRestore()
})
