// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { renderElement } from '../test-helpers/render-element.ts'
import { WeaponPanel } from './weapon-panel.tsx'

describe('WeaponPanel', () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  function ammoText(magazine: number | undefined, reserve: number | undefined) {
    rendered = renderElement(
      <WeaponPanel
        name="PULSE-R"
        type="FUSIL"
        rarity={{ name: 'RARE', color: '#5aa9ff' }}
        magazine={magazine}
        reserve={reserve}
      />,
    )
    return rendered.container.querySelector('.weapon-panel__ammo')!.textContent
  }

  it('shows the ammunition as current / reserve', () => {
    expect(ammoText(30, 120)).toBe('30 / 120')
  })

  it('shows a zero reserve as 0 instead of hiding the counter', () => {
    expect(ammoText(12, 0)).toBe('12 / 0')
  })
})
