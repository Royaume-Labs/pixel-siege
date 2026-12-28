// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { PURCHASE_ANNOUNCEMENT_MS, PurchaseAnnouncement } from "@/ui/components/purchase-announcement"
import { renderElement } from "@/ui/test-helpers/render-element"

describe("PurchaseAnnouncement", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
    vi.useRealTimers()
  })

  it("announces the purchase, then leaves by itself", () => {
    vi.useFakeTimers()
    const done = vi.fn()
    rendered = renderElement(<PurchaseAnnouncement kicker="Boutique" title="Achat réussi" detail="Sakura" onDone={done} />)

    expect(rendered.container.textContent).toContain("Boutique")
    expect(rendered.container.textContent).toContain("Achat réussi")
    expect(rendered.container.textContent).toContain("Sakura")

    act(() => vi.advanceTimersByTime(PURCHASE_ANNOUNCEMENT_MS - 1))
    expect(done).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(1))
    expect(done).toHaveBeenCalledOnce()
  })
})
