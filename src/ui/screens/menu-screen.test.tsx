// @vitest-environment jsdom
import { act, JSX } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderElement } from '../test-helpers/render-element.ts'
import { MenuScreen } from './menu-screen.tsx'
import { DEFAULT_SETTINGS } from './default-settings.ts'

const stats = { count: 1, health: 1, damage: 1, loot: 1, score: 1 }
const DIFFICULTIES = [
  { id: 'normal', label: 'NORMAL', weapons: ['PISTOLET'], ...stats },
  { id: 'hard', label: 'DIFFICILE', weapons: ['PISTOLET'], ...stats },
]

describe('MenuScreen', () => {
  let rendered: { unmount: any; container: any } | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  function render(props: (JSX.IntrinsicAttributes & { difficulties: { id: string; label: string; weapons: string[]; count: number; health: number; damage: number; loot: number; score: number }[]; onPlay: (choice: { seed: string; difficulty: string }) => void; multiplayer?: { onHost?: () => void; onJoin?: (code: string) => void }; bestScores?: { difficulty: string; score: number }[]; settings: object; onSettingsChange: (settings: object) => void; wardrobe: object; appearance: object; onAppearanceChange: (appearance: object) => void }) | undefined) {
    rendered = renderElement(
      <MenuScreen
        difficulties={DIFFICULTIES}
        settings={DEFAULT_SETTINGS}
        onSettingsChange={() => {}}
        onPlay={() => {}}
        {...props}
      />,
    )
    return rendered.container
  }

  const click = (element: Element) => act(() => element.click())
  const button = (container: HTMLElement, text: string) =>
    [...container.querySelectorAll('button')].find(
      (element) => element.textContent === text,
    )
  const press = (key: string) =>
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
    press('ArrowUp')
    press('ArrowUp')
    expect(document.activeElement.textContent).toBe('CRÉDITS')
  })

  it('deploys with the picked difficulty and a generated seed', () => {
    const onPlay = vi.fn()
    const container = render({ onPlay })

    click(button(container, 'JOUER'))
    click(button(container, 'SOLO'))
    click(container.querySelectorAll('[role="radio"]')[1])
    click(button(container, 'DÉPLOYER'))

    expect(onPlay).toHaveBeenCalledWith({
      seed: expect.stringMatching(/^[A-Z]+-\d{3}$/),
      difficulty: 'hard',
    })
  })

  it('steps back one screen per Escape', () => {
    const container = render()

    click(button(container, 'JOUER'))
    click(button(container, 'SOLO'))
    press('Escape')
    expect(button(container, 'SOLO')).toBeDefined()
    press('Escape')

    expect(button(container, 'JOUER')).toBeDefined()
  })

  it('keeps online actions disabled until a session layer is given', () => {
    const container = render()

    click(button(container, 'JOUER'))
    click(button(container, 'MULTIJOUEUR'))

    expect(button(container, 'HÉBERGER UNE PARTIE').disabled).toBe(true)
    expect(button(container, 'REJOINDRE').disabled).toBe(true)
  })

  it('hosts and joins through the supplied callbacks', () => {
    const multiplayer = { onHost: vi.fn(), onJoin: vi.fn() }
    const container = render({ multiplayer })

    click(button(container, 'JOUER'))
    click(button(container, 'MULTIJOUEUR'))
    click(button(container, 'HÉBERGER UNE PARTIE'))

    const input = container.querySelector('input')
    const setValue = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value',
    ).set
    act(() => {
      setValue.call(input, ' abc123 ')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    click(button(container, 'REJOINDRE'))

    expect(multiplayer.onHost).toHaveBeenCalledOnce()
    expect(multiplayer.onJoin).toHaveBeenCalledWith('ABC123')
  })

  it('opens the controls sheet', () => {
    const container = render()

    click(button(container, 'COMMANDES'))

    expect(document.querySelector('[role="dialog"]').textContent).toContain(
      'Recharger',
    )
  })
})
