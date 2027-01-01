// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"
import { useRoyBalance } from "@/engine/server/use-roy-balance"

afterEach(() => vi.unstubAllGlobals())

const mount = async () => {
  let latest: ReturnType<typeof useRoyBalance> | null = null
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const root = createRoot(document.createElement("div"))
  const Probe = () => {
    latest = useRoyBalance()
    return null
  }
  const show = () => act(async () => root.render(createElement(Probe)))
  await show()
  // Read once at the mounting: the probe holds what the hook gave.
  const shown = () => {
    if (!latest) throw new Error("The balance was never read")
    return latest
  }

  return {
    show,
    get: shown,
    refresh: () =>
      act(async () => {
        await shown().refresh()
      }),
    unmount: () => act(() => root.unmount()),
  }
}

/** A wallet answering by its status and body. */
const serve = (status: number, body: object) => {
  const send = vi.fn(async () => Response.json(body, { status }))
  vi.stubGlobal("fetch", send)

  return send
}

test("reads the ROY the wallet of the server holds, and says nothing when it cannot be read", async () => {
  serve(200, { enabled: true, balance: 4250 })
  const hook = await mount()
  expect(hook.get()).toMatchObject({ balance: 4250, pending: false })

  // No wallet on this server: each sale is then the server's to allow.
  serve(503, {})
  await hook.refresh()
  expect(hook.get().balance).toBeNull()

  serve(200, { enabled: true, balance: null })
  await hook.refresh()
  expect(hook.get().balance).toBeNull()

  // A server that cannot be reached is the same as one that cannot say.
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Promise.reject(new Error("offline"))),
  )
  await hook.refresh()
  expect(hook.get().balance).toBeNull()

  hook.unmount()
})
