// @vitest-environment jsdom
import { act } from 'react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { renderElement } from '../test-helpers/render-element.js'
import { MenuScreen } from './menu-screen.jsx'

const stats = { count: 1, health: 1, damage: 1, loot: 1, score: 1 }
const DIFFICULTIES = [
  { id: 'normal', label: 'NORMAL', weapons: ['PISTOLET'], ...stats },
  { id: 'hard', label: 'DIFFICILE', weapons: ['PISTOLET'], ...stats },
]

describe('MenuScreen', () => {
  let rendered = null

  beforeAll(() => {
    // jsdom has no modal dialog support.
    HTMLDialogElement.prototype.showModal ??= function () {
      this.open = true
    }
    HTMLDialogElement.prototype.close ??= function () {
      this.open = false
    }
  })

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  function render(props) {
    rendered = renderElement(
      <MenuScreen difficulties={DIFFICULTIES} onPlay={() => {}} {...props} />,
    )
    return rendered.container
  }

  const click = (element) => act(() => element.click())
  const button = (container, text) =>
    [...container.querySelectorAll('button')].find(
      (element) => element.textContent === text,
    )
  const press = (key) =>
    act(() => {
      document.activeElement.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true }),
      )
    })

  it('walks the enabled home entries with the arrow keys', () => {
    render()

    expect(document.activeElement.textContent).toBe('JOUER')
    press('ArrowDown')
    expect(document.activeElement.textContent).toBe('COMMANDES')
    press('ArrowDown')
    expect(document.activeElement.textContent).toBe('JOUER')
  })

  it('deploys with the picked difficulty and a generated seed', () => {
    const onPlay = vi.fn()
    const container = render({ onPlay })

    click(button(container, 'JOUER'))
    click(container.querySelector('input[value="hard"]'))
    click(button(container, 'DÉPLOYER'))

    expect(onPlay).toHaveBeenCalledWith({
      seed: expect.stringMatching(/^[A-Z]+-\d{3}$/),
      difficulty: 'hard',
    })
  })

  it('goes back home on Escape', () => {
    const container = render()

    click(button(container, 'JOUER'))
    press('Escape')

    expect(button(container, 'JOUER')).toBeDefined()
  })

  it('opens the controls sheet', () => {
    const container = render()

    click(button(container, 'COMMANDES'))

    expect(container.querySelector('dialog').textContent).toContain('Recharger')
  })
})
