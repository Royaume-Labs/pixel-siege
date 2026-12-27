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
    vi.unstubAllGlobals()
  })

  /** The server answers with these public games, or cannot be reached. */
  const publicRooms = (rooms: object[] | null) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        if (rooms === null) throw new Error('offline')

        return {
          ok: true,
          json: async () => ({ rooms }),
        } as Response
      }),
    )
  }

  const settle = () => act(async () => {})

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
    expect(document.activeElement!.textContent).toBe('STATISTIQUES')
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

  it('keeps online actions disabled until a session layer is given', async () => {
    publicRooms([])
    const container = render()

    click(button(container, 'JOUER')!)
    click(button(container, 'MULTIJOUEUR')!)
    click(container.querySelector('.ui-card')!)
    await settle()

    expect(button(container, 'HÉBERGER')!.disabled).toBe(true)
    expect(button(container, 'REJOINDRE')!.disabled).toBe(true)
    expect(container.textContent).toContain('Bientôt')
    expect(container.textContent).toContain('Aucune partie publique')
  })

  it('hosts, private then public, and joins by code through the supplied callbacks', async () => {
    publicRooms([])
    const multiplayer = { onHost: vi.fn(), onJoin: vi.fn(), previousCode: 'ABC123' }
    const container = render({ multiplayer })

    click(button(container, 'JOUER')!)
    click(button(container, 'MULTIJOUEUR')!)
    click(container.querySelector('.ui-card')!)
    await settle()

    // The code of the last game is offered again, as the server gave it.
    expect(container.querySelector('input')!.value).toBe('ABC123')
    click(button(container, 'REPRENDRE')!)
    expect(multiplayer.onJoin).toHaveBeenLastCalledWith('ABC123')

    const privacy = container.querySelector('[aria-label="Visibilité de la partie"]')!
    expect([...privacy.querySelectorAll('button')].map((element) => element.getAttribute('aria-pressed'))).toEqual(['true', 'false'])
    click(button(container, 'HÉBERGER')!)
    expect(multiplayer.onHost).toHaveBeenLastCalledWith(false)

    click(button(container, 'PUBLIQUE')!)
    expect([...privacy.querySelectorAll('button')].map((element) => element.getAttribute('aria-pressed'))).toEqual(['false', 'true'])
    click(button(container, 'HÉBERGER')!)
    expect(multiplayer.onHost).toHaveBeenLastCalledWith(true)
    expect(multiplayer.onHost).toHaveBeenCalledTimes(2)

    const input = container.querySelector('input')!
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
    act(() => {
      setValue.call(input, ' xyz789 ')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    click(button(container, 'REJOINDRE')!)
    expect(multiplayer.onJoin).toHaveBeenLastCalledWith('XYZ789')

    // No code, no join.
    act(() => {
      setValue.call(input, '   ')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(button(container, 'REJOINDRE')!.disabled).toBe(true)
  })

  it('lists the public games and joins one with a click', async () => {
    publicRooms([
      { code: 'LMNOP', players: 1, wave: 0, underway: false },
      { code: 'STUVW', players: 3, wave: 12, underway: true },
    ])
    const multiplayer = { onHost: vi.fn(), onJoin: vi.fn() }
    const container = render({ multiplayer })

    click(button(container, 'JOUER')!)
    click(button(container, 'MULTIJOUEUR')!)
    click(container.querySelector('.ui-card')!)
    await settle()

    const rooms = [...container.querySelectorAll('.rooms__room')]
    expect(rooms.map((room) => room.textContent)).toEqual(['LMNOP1 joueur · en attenteREJOINDRE', 'STUVW3 joueurs · vague 12REJOINDRE'])
    click(rooms[1].querySelector('button')!)
    expect(multiplayer.onJoin).toHaveBeenCalledOnce()
    expect(multiplayer.onJoin).toHaveBeenCalledWith('STUVW')
  })

  it('says the public games cannot be read', async () => {
    publicRooms(null)
    const container = render()

    click(button(container, 'JOUER')!)
    click(button(container, 'MULTIJOUEUR')!)
    click(container.querySelector('.ui-card')!)
    await settle()

    expect(container.textContent).toContain('Impossible de lire la liste des parties.')
  })

  it('opens the settings from the corner of a menu', () => {
    const container = render()

    click(container.querySelector('[aria-label="Paramètres"]')!)

    expect(container.textContent).toContain('CONTRÔLES')
  })
})
