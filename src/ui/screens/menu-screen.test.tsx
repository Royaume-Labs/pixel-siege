// @vitest-environment jsdom
import { act, type ComponentProps } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderElement } from '@/ui/test-helpers/render-element'
import { MenuScreen } from '@/ui/screens/menu-screen'
import { DEFAULT_SETTINGS } from '@/shared/constants/settings'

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
    window.history.replaceState(null, '', '/')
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

  it('opens the sections from the top navigation bar, multiplayer in place of play', () => {
    const container = render()
    const link = (text: string) => [...container.querySelectorAll('.top-nav__link')].find((element) => element.textContent === text)

    expect(link('JOUER')).toBeUndefined()
    expect(link('MULTIJOUEUR')).toBeDefined()
    click(link('VESTIAIRE')!)
    expect(container.textContent).toContain('VESTIAIRE')
    expect(container.querySelector('.top-nav__link[aria-current="page"]')!.textContent).toBe('VESTIAIRE')
    click(link('STATISTIQUES')!)
    expect(container.querySelector('.top-nav__link[aria-current="page"]')!.textContent).toBe('STATISTIQUES')
    click(container.querySelector('[aria-label="Accueil"]')!)
    expect(container.querySelector('.home-screen')).not.toBeNull()
  })

  it('offers to start or resume a solo game on the home, without the old texts', () => {
    const container = render({
      savedGames: [{ id: 'save-1', difficulty: 'normal', wave: 3, score: 1200, savedAt: 1 }],
      onResumeGame: () => {},
      onDeleteGame: () => {},
    })

    expect(container.textContent).not.toContain('Opération Royaume')
    expect(container.textContent).not.toContain('Toute l’interface')
    expect(container.textContent).toContain('Votre opérateur')
    expect(button(container, 'REPRENDRE')).toBeDefined()
    expect(button(container, 'DÉMARRER UNE PARTIE')).toBeDefined()
    click(button(container, 'REPRENDRE')!)
    expect(container.textContent).toContain('MES PARTIES')
  })

  it('has no logo on the home, and keeps the scene of the brand from what is read', () => {
    const container = render()
    const brand = container.querySelector('[aria-label="Accueil"]')!

    expect(container.querySelector('.home-screen img')).toBeNull()
    expect(brand.querySelector('.brand-scene')!.getAttribute('aria-hidden')).toBe('true')
    expect(brand.querySelectorAll('.brand-zombie, .brand-soldier, .brand-heli')).toHaveLength(7)
  })

  it('deploys with the picked difficulty and nothing else', () => {
    const onPlay = vi.fn()
    const container = render({ onPlay })

    click(button(container, 'DÉMARRER UNE PARTIE')!)
    click(container.querySelectorAll('[role="radio"]')[1])
    click(button(container, 'DÉPLOYER')!)

    expect(onPlay).toHaveBeenCalledWith({ difficulty: 'hard' })
  })

  it('steps back one screen per Escape', () => {
    const container = render()

    click(button(container, 'DÉMARRER UNE PARTIE')!)
    expect(button(container, 'DÉPLOYER')).toBeDefined()
    press('Escape')
    expect(button(container, 'DÉMARRER UNE PARTIE')).toBeDefined()
  })

  it('keeps the ways into a session disabled until a session layer is given', () => {
    const container = render()

    click(button(container, 'MULTIJOUEUR')!)

    // Tagged as still to come, so their text does not match exactly.
    const entries = [...container.querySelectorAll('button')].filter(
      (element) => element.textContent!.startsWith('HÉBERGER UNE PARTIE') || element.textContent!.startsWith('REJOINDRE PAR CODE'),
    )
    expect(entries.map((element) => element.disabled)).toEqual([true, true])
    expect(container.textContent).toContain('Bientôt')
  })

  it('hosts, private then public, through the supplied callback', () => {
    const multiplayer = { onHost: vi.fn(), onJoin: vi.fn() }
    const container = render({ multiplayer })

    click(button(container, 'MULTIJOUEUR')!)
    click(button(container, 'HÉBERGER UNE PARTIE')!)

    const privacy = container.querySelector('[aria-label="Visibilité de la partie"]')!
    expect([...privacy.querySelectorAll('button')].map((element) => element.getAttribute('aria-pressed'))).toEqual(['true', 'false'])
    click(button(container, 'HÉBERGER')!)
    expect(multiplayer.onHost).toHaveBeenLastCalledWith(false)

    click(button(container, 'PUBLIQUE')!)
    expect([...privacy.querySelectorAll('button')].map((element) => element.getAttribute('aria-pressed'))).toEqual(['false', 'true'])
    click(button(container, 'HÉBERGER')!)
    expect(multiplayer.onHost).toHaveBeenLastCalledWith(true)
    expect(multiplayer.onHost).toHaveBeenCalledTimes(2)
  })

  it('joins by code, offering the last game to resume, and goes back one screen per Escape', () => {
    const multiplayer = { onHost: vi.fn(), onJoin: vi.fn(), previousCode: 'ABC123' }
    const container = render({ multiplayer })

    click(button(container, 'MULTIJOUEUR')!)
    click(button(container, 'REJOINDRE PAR CODE')!)

    // The code of the last game is offered again, as the server gave it.
    expect(container.querySelector('input')!.value).toBe('ABC123')
    click(button(container, 'REPRENDRE')!)
    expect(multiplayer.onJoin).toHaveBeenLastCalledWith('ABC123')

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

    // Back to the ways in, then back to the home.
    press('Escape')
    expect(button(container, 'REJOINDRE PAR CODE')).toBeDefined()
    press('Escape')
    expect(container.querySelector('.home-screen')).not.toBeNull()
  })

  it('lists the public games on their own screen and joins one with a click', async () => {
    publicRooms([
      { code: 'LMNOP', players: 1, wave: 0, underway: false },
      { code: 'STUVW', players: 3, wave: 12, underway: true },
    ])
    const multiplayer = { onHost: vi.fn(), onJoin: vi.fn() }
    const container = render({ multiplayer })

    click(button(container, 'MULTIJOUEUR')!)
    click(button(container, 'PARTIES PUBLIQUES')!)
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

    click(button(container, 'MULTIJOUEUR')!)
    click(button(container, 'PARTIES PUBLIQUES')!)
    await settle()

    expect(container.textContent).toContain('Impossible de lire la liste des parties.')
  })
  it('opens the settings from the corner of a menu', () => {
    const container = render()

    click(container.querySelector('[aria-label="Paramètres"]')!)

    expect(container.textContent).toContain('CONTRÔLES')
  })

  it('opens the updates from the corner of a menu', () => {
    const container = render()

    click(container.querySelector('[aria-label="Mises à jour"]')!)

    expect(container.textContent).toContain('MISES À JOUR')
  })

  it('opens the updates straight from a link', () => {
    window.history.replaceState(null, '', '/?updates')
    const container = render()

    expect(container.textContent).toContain('MISES À JOUR')
    expect(window.location.search).toBe('')
  })
})
