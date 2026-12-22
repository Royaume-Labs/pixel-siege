// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { renderElement } from '../test-helpers/render-element.js'
import { Hotbar } from './hotbar.jsx'

const ITEMS = [
  { name: 'M4A1', icon: 'rifle' },
  { name: 'Pistolet', icon: 'pistol', count: 5 },
  { name: 'Grenade', icon: 'grenade', count: 3, stackable: true },
]

describe('Hotbar', () => {
  let rendered = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  it('highlights only the active slot', () => {
    rendered = renderElement(<Hotbar items={ITEMS} activeSlot={0} />)

    const slots = rendered.container.querySelectorAll('.hotbar-slot')
    const active = rendered.container.querySelectorAll('.hotbar-slot--active')
    expect(active).toHaveLength(1)
    expect(slots[0].classList.contains('hotbar-slot--active')).toBe(true)
    expect(slots[0].getAttribute('aria-current')).toBe('true')
    expect(slots[1].getAttribute('aria-current')).toBeNull()
  })

  it('shows item counts only for stackable items', () => {
    rendered = renderElement(<Hotbar items={ITEMS} activeSlot={0} />)

    const counts = [
      ...rendered.container.querySelectorAll('.hotbar-slot__count'),
    ].map((element) => element.textContent)
    expect(counts).toEqual(['3'])
  })

  it('keeps nine numbered slots, empty ones included', () => {
    rendered = renderElement(<Hotbar items={ITEMS} activeSlot={0} />)

    const keys = [
      ...rendered.container.querySelectorAll('.hotbar-slot__key'),
    ].map((element) => element.textContent)
    expect(keys).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9'])
    expect(
      rendered.container.querySelectorAll('.hotbar-slot__icon'),
    ).toHaveLength(ITEMS.length)
  })
})
