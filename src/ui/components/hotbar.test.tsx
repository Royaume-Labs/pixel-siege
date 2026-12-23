// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { renderElement } from '../test-helpers/render-element.ts'
import { Hotbar } from './hotbar.tsx'

const ITEMS = [
  { name: 'PIOCHE-9', model: 'pistol', rarity: { color: '#cfc7e6' } },
  { name: 'PULSE-R', model: 'assault-rifle', rarity: { color: '#5aa9ff' } },
]

describe('Hotbar', () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  function renderSlots(activeSlot: number) {
    rendered = renderElement(<Hotbar items={ITEMS} activeSlot={activeSlot} />)
    return rendered.container.querySelectorAll<HTMLElement>('.hotbar-slot')
  }

  it('highlights only the active slot', () => {
    const slots = renderSlots(1)

    expect(
      rendered!.container.querySelectorAll('.hotbar-slot--active'),
    ).toHaveLength(1)
    expect(slots[1].getAttribute('aria-current')).toBe('true')
    expect(slots[0].getAttribute('aria-current')).toBeNull()
  })

  it('tints each filled slot with its rarity colour', () => {
    const slots = renderSlots(0)

    expect(slots[1].style.getPropertyValue('--rarity-color')).toBe('#5aa9ff')
    expect(slots[2].style.getPropertyValue('--rarity-color')).toBe('')
  })

  it('keeps two weapon slots and one separate melee slot', () => {
    const slots = renderSlots(0)

    expect(slots).toHaveLength(3)
    expect(slots[2].classList.contains('hotbar-slot--melee')).toBe(true)
    expect(
      rendered!.container.querySelectorAll('.hotbar-slot--empty'),
    ).toHaveLength(3 - ITEMS.length)
  })
})
