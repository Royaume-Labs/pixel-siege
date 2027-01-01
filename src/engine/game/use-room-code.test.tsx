// @vitest-environment jsdom
import { act, useEffect } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"
import { useRoomCode } from "@/engine/game/use-room-code"

let latest: { join: (code: string) => Promise<boolean> } | null = null

const Page = ({ join }: { join: (code: string) => Promise<boolean> }) => {
  useRoomCode(join)
  useEffect(() => {
    latest = { join }
  }, [join])
  return null
}

afterEach(() => {
  window.history.replaceState(null, "", "/")
})

test("a room said in the address is joined at once, once, and the address is cleared", async () => {
  window.history.replaceState(null, "", "/?code=ab23c")
  const join = vi.fn(async () => true)
  const root = createRoot(document.createElement("div"))

  act(() => root.render(<Page join={join} />))
  expect(join).toHaveBeenCalledOnce()
  expect(join).toHaveBeenCalledWith("AB23C")
  // A refresh must not rejoin.
  expect(window.location.search).toBe("")

  act(() => root.render(<Page join={join} />))
  act(() => root.render(<Page join={latest!.join} />))
  expect(join).toHaveBeenCalledOnce()

  act(() => root.unmount())
})

test("nothing is joined without a code, nor with one no room can have", () => {
  const join = vi.fn(async () => true)
  const root = createRoot(document.createElement("div"))

  act(() => root.render(<Page join={join} />))
  expect(join).not.toHaveBeenCalled()

  // The digits a room's code never has.
  window.history.replaceState(null, "", "/?code=ab01c")
  act(() => root.render(<Page join={vi.fn(async () => true)} />))
  expect(join).not.toHaveBeenCalled()
  expect(window.location.search).toBe("?code=ab01c")

  window.history.replaceState(null, "", "/?code=abc")
  act(() => root.render(<Page join={vi.fn(async () => true)} />))
  expect(join).not.toHaveBeenCalled()

  act(() => root.unmount())
})
