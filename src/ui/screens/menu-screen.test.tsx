// @vitest-environment jsdom
import { act, type ComponentProps } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderElement } from '../test-helpers/render-element.ts'
import { MenuScreen } from './menu-screen.tsx'
import { DEFAULT_SETTINGS } from '../../shared/constants/settings.ts'

const stats = { count: 1, health: 1, damage: 1, loot: 1, score: 1 }
const DIFFICULTIES = [
  {
    id: 'normal',
    label: 'NORMAL',
    weapons: ['PISTOLET'],
    ...stats,
  },
  {
    id: 'hard',
    label: 'DIFFICILE',
    weapons: ['PISTOLET'],
    ...stats,
  },
]

describe('MenuScreen', () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  function render(props?: Partial<ComponentProps<typeof MenuScreen>>) {
    rendered = renderElement(
      <MenuScreen
        difficulties={DIFFICULTIES}
        settings={DEFAULT_SETTINGS}
        onSettingsChange={() => {}}
        onPlay={() => {}}
        // The wardrobe is never opened by these tests.
        wardrobe={{
          slots: [],
          collections: [],
          defaults: {},
          createPreview: () => new Promise(() => {}),
          account: null,
          owned: new Set(),
          onBuy: async () => 'failed',
          onRefresh: () => {},
        }}
        shop={{
          account: null,
          createPreview: () => ({
            show: () => new Promise(() => {}),
            dispose: () => {},
          }),
          onBuy: async () => 'failed',
          onWear: () => {},
          onRefresh: () => {},
        }}
        locker={{
          account: null,
          createPreview: () => ({
            show: () => new Promise(() => {}),
            dispose: () => {},
          }),
          onWear: () => {},
        }}
        savedWardrobe={{
          look: {},
        }}
        onWardrobeChange={() => {}}
        {...props}
      />,
    )
    return rendered.container
  }

  const click = (element: Element) => act(() => (element as HTMLElement).click())
  const button = (container: HTMLElement, text: string) => [...container.querySelectorAll('button')].find((element) => element.textContent === text)
  const press = (key: string) =>
    act(() => {
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
    })

  it('offers the shop for real ROY only', () => {
    const shop = (currency: 'roy' | 'test') => ({
      account: {
        currency,
        balance: null,
        owned: [],
        equipped: {},
      },
      createPreview: () => ({
        show: () => new Promise<void>(() => {}),
        dispose: () => {},
      }),
      onBuy: async () => 'failed' as const,
      onWear: () => {},
      onRefresh: () => {},
    })
    expect(render({ shop: shop('test') }).textContent).not.toContain('BOUTIQUE')
    rendered!.unmount()
    expect(render({ shop: shop('roy') }).textContent).toContain('BOUTIQUE')
  })

  it('walks the enabled home entries with the arrow keys', () => {
    render()

    expect(document.activeElement!.textContent).toBe('JOUER')
    press('ArrowDown')
    expect(document.activeElement!.textContent).toBe('VESTIAIRE')
    press('ArrowUp')
    press('ArrowUp')
    expect(document.activeElement!.textContent).toBe('CRÉDITS')
  })

  it('deploys with the picked difficulty and nothing else', () => {
    const onPlay = vi.fn()
    const container = render({ onPlay })

    click(button(container, 'JOUER')!)
    click(button(container, 'SOLO')!)
    click(container.querySelector('.ui-card')!)
    click(container.querySelectorAll('[role="radio"]')[1])
    click(button(container, 'DÉPLOYER')!)

    expect(onPlay).toHaveBeenCalledWith({ difficulty: 'hard' })
  })

  it('steps back one screen per Escape', () => {
    const container = render()

    click(button(container, 'JOUER')!)
    click(button(container, 'SOLO')!)
    click(container.querySelector('.ui-card')!)
    press('Escape')
    expect(container.textContent).toContain('CHAPITRE 1')
    press('Escape')
    expect(button(container, 'SOLO')).toBeDefined()
    press('Escape')

    expect(button(container, 'JOUER')).toBeDefined()
  })

  it('keeps online actions disabled until a session layer is given', () => {
    const container = render()

    click(button(container, 'JOUER')!)
    click(button(container, 'MULTIJOUEUR')!)
    click(container.querySelector('.ui-card')!)

    expect(button(container, 'HÉBERGER UNE PARTIE')!.disabled).toBe(true)
    expect(button(container, 'REJOINDRE')!.disabled).toBe(true)
  })

  it('hosts and joins through the supplied callbacks', () => {
    const multiplayer = { onHost: vi.fn(), onJoin: vi.fn() }
    const container = render({ multiplayer })

    click(button(container, 'JOUER')!)
    click(button(container, 'MULTIJOUEUR')!)
    click(container.querySelector('.ui-card')!)
    click(button(container, 'HÉBERGER UNE PARTIE')!)

    const input = container.querySelector('input')!
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
    act(() => {
      setValue.call(input, ' abc123 ')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    click(button(container, 'REJOINDRE')!)

    expect(multiplayer.onHost).toHaveBeenCalledOnce()
    expect(multiplayer.onJoin).toHaveBeenCalledWith('ABC123')
  })

  it('opens the settings from the corner of a menu', () => {
    const container = render()

    click(container.querySelector('[aria-label="Paramètres"]')!)

    expect(container.textContent).toContain('CONTRÔLES')
  })
})
