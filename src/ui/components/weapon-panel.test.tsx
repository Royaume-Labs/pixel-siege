// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { renderElement } from '../test-helpers/render-element.ts'
import { WeaponPanel } from './weapon-panel.tsx'

const PISTOL = {
  name: 'PIOCHE-9',
  type: 'PISTOLET',
  model: 'pistol',
  rarity: { name: 'COMMUN', color: '#cfc7e6' },
  magazine: 12,
  reserve: 0,
}

describe('WeaponPanel', () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  function render() {
    rendered = renderElement(
      <WeaponPanel items={[null, PISTOL]} activeSlot={1} />,
    )
    return rendered.container.querySelectorAll('.weapon')
  }

  it('keeps the big frame empty and the small weapon on its right', () => {
    const [main, side] = render()

    expect(main!.getAttribute('aria-label')).toBe('vide')
    expect(side!.getAttribute('aria-label')).toBe('PIOCHE-9')
    expect(side!.getAttribute('aria-current')).toBe('true')
  })

  it('shows a zero reserve as 0 instead of hiding the counter', () => {
    const [, side] = render()

    expect(side!.querySelector('.weapon__ammo')!.textContent).toBe('12 / 0')
  })
})
