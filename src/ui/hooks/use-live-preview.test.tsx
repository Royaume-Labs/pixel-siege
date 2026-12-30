// @vitest-environment jsdom
import { act } from "react"
import { describe, expect, it, vi } from "vitest"
import { renderElement } from "@/ui/test-helpers/render-element"
import { useLivePreview } from "@/ui/hooks/use-live-preview"

type Picture = { dispose(): void }

describe("useLivePreview", () => {
  it("hides a canvas the game cannot draw on, and shows it again on a new attempt", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {})
    const canvas = document.createElement("canvas")
    document.body.appendChild(canvas)
    const refused = () => Promise.reject(new Error("No WebGL"))
    const Probe = ({ create }: {
      create: ((canvas: HTMLCanvasElement) => Promise<Picture>) | undefined
    }) => {
      useLivePreview(create, { current: canvas }, () => {})
      return null
    }
    const rendered = renderElement(<Probe create={refused} />)

    await act(async () => {
      await Promise.resolve()
    })
    await act(async () => {
      await Promise.resolve()
    })

    expect(canvas.style.visibility).toBe("hidden")

    await act(async () => {
      rendered.unmount()
    })

    expect(canvas.style.visibility).toBe("")
    canvas.remove()
  })
})
