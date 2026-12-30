// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { expect, test, vi } from "vitest"

import { SecondChanceOffer } from "@/ui/components/second-chance-offer"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

test("the buttons buy and give up, and say the seconds left", () => {
  const host = document.createElement("div")
  const root = createRoot(host)
  const onBuy = vi.fn()
  const onDecline = vi.fn()

  act(() =>
    root.render(<SecondChanceOffer offer={{ seconds: 17, price: 110, paying: false }} buyKey="Espace" declineKey="R" onBuy={onBuy} onDecline={onDecline} />),
  )

  const [buy, decline] = [...host.querySelectorAll("button")]
  expect(host.textContent).toContain("17")
  expect(buy!.textContent).toContain("ACHETER")
  expect(buy!.textContent).toContain("110 ROY")
  expect(host.textContent).toContain("Espace Acheter")
  expect(host.textContent).toContain("R Renoncer")

  act(() => buy!.click())
  act(() => decline!.click())
  expect(onBuy).toHaveBeenCalledTimes(1)
  expect(onDecline).toHaveBeenCalledTimes(1)
})

test("waits for the payment without letting the player click again", () => {
  const host = document.createElement("div")
  const root = createRoot(host)
  const onBuy = vi.fn()

  act(() =>
    root.render(<SecondChanceOffer offer={{ seconds: 17, price: 110, paying: true }} buyKey="Espace" declineKey="R" onBuy={onBuy} onDecline={vi.fn()} />),
  )

  const [buy, decline] = [...host.querySelectorAll("button")]
  expect(buy!.disabled).toBe(true)
  expect(decline!.disabled).toBe(true)
  expect(host.textContent).toContain("Paiement en cours…")
  buy!.click()
  expect(onBuy).not.toHaveBeenCalled()
})
