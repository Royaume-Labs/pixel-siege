// @vitest-environment jsdom
import { act, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderElement } from '@/ui/test-helpers/render-element'
import { WardrobeScreen, type WardrobeScreenProps } from '@/ui/screens/wardrobe-screen'

const piece = (id: string, slot: string, name: string) => ({ id, slot, name })

const HELMETS = [
  piece('casque_02', 'casque', 'Casque SWAT'),
  piece('ch_casque_01', 'casque', 'Heaume'),
  piece('casque_01', 'casque', 'Casque tactique'),
]

const props = (): WardrobeScreenProps => ({
  slots: ['casque', 'haut'],
  collections: [
    {
      id: 'a',
      name: 'Royaume (les 10 soldats)',
      pieces: [HELMETS[0]!, HELMETS[2]!, piece('haut_01', 'haut', 'Haut')],
      outfits: [
        {
          number: 1,
          name: 'Soldat de base',
          pieces: { casque: 'casque_01', haut: 'haut_01' },
        },
      ],
    },
    {
      id: 'b',
      name: 'Chevaliers',
      pieces: [HELMETS[1]!],
      outfits: [],
    },
  ],
  defaults: { casque: 'casque_01', haut: 'haut_01' },
  createPreview: () => new Promise(() => {}),
  account: {
    currency: 'roy',
    balance: 900,
    owned: ['casque_02'],
    gifts: [],
  },
  owned: new Set(['casque_01', 'casque_02', 'haut_01']),
  onBuy: vi.fn(async () => 'paid' as const),
  onRefresh: () => {},
  saved: {
    look: {},
  },
  onChange: vi.fn(),
  onBack: vi.fn(),
})

const click = (element: Element) => act(() => (element as HTMLElement).click())

const button = (text: string) => [...document.querySelectorAll('button')].find((candidate) => candidate.textContent!.includes(text))!
// The grid of a slot, without its "Aucun" square.
const cards = () => [...document.querySelectorAll('.wardrobe__grid .ui-card')].slice(1) as HTMLElement[]

const card = (text: string) => cards().find((entry) => entry.textContent!.startsWith(text))!

describe('WardrobeScreen', () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  const show = (changes: Partial<WardrobeScreenProps> = {}) => {
    rendered = renderElement(<WardrobeScreen {...props()} {...changes} />)
    click(document.querySelector('.wardrobe__card')!)
  }

  it('lists the default piece first, then the owned ones, then the others with a padlock and their price', () => {
    show()

    expect(cards().map((card) => card.textContent)).toEqual(['Casque tactique', 'Casque SWAT', 'Heaume700'])
    expect(cards()[2]!.className).toContain('wardrobe__card--locked')
    expect(cards()[2]!.querySelector('.wardrobe__lock')).not.toBeNull()
    expect(cards()[2]!.textContent).toContain('700')
  })

  it('tries a piece not owned on, and buys it on a second click', async () => {
    const { onBuy, onChange } = props()
    let own = (_owned: ReadonlySet<string>) => {}
    const Holder = () => {
      const [state, setState] = useState(props().owned)
      own = setState
      return <WardrobeScreen {...props()} owned={state} onBuy={onBuy} onChange={onChange} />
    }
    rendered = renderElement(<Holder />)
    click(document.querySelector('.wardrobe__squares .wardrobe__card')!)

    click(cards()[2]!)
    expect(document.body.textContent).toContain('ACHETER')
    expect(onBuy).not.toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()

    click(button('ACHETER'))
    expect(onBuy).not.toHaveBeenCalled()

    await act(async () => {
      ;[...document.querySelectorAll('[role="dialog"] button')]
        .find((entry) => entry.textContent === 'ACHETER')!
        .dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })

    expect(onBuy).toHaveBeenCalledWith('ch_casque_01')
    expect(document.querySelector('.purchase-announcement')!.textContent).toContain('Achat réussi')
    expect(document.querySelector('.purchase-announcement')!.textContent).toContain('Heaume')
    // Nothing is worn before the server lists the piece as owned.
    expect(button('ACHETER')).toBeTruthy()

    await act(async () => own(new Set(['casque_01', 'casque_02', 'haut_01', 'ch_casque_01'])))
    click(button('ÉQUIPER'))
    expect(onChange).toHaveBeenLastCalledWith({
      look: { casque: 'ch_casque_01', haut: 'haut_01' },
    })
  })

  it('keeps a piece that is not owned off the soldier', () => {
    const { onChange } = props()
    show({ onChange })

    click(card('Casque SWAT'))
    expect(onChange).toHaveBeenLastCalledWith({
      look: { casque: 'casque_02', haut: 'haut_01' },
    })
  })

  it('takes everything off in one click, and offers nothing to do once bare', () => {
    const { onChange } = props()
    rendered = renderElement(<WardrobeScreen {...props()} onChange={onChange} />)

    click(button('TOUT RETIRER'))
    expect(onChange).toHaveBeenLastCalledWith({
      look: { casque: '', haut: '' },
    })
    expect(button('TOUT RETIRER').getAttribute('aria-label')).toBe('Tout retirer')

    rendered.unmount()
    rendered = renderElement(
      <WardrobeScreen
        {...props()}
        saved={{
          look: { casque: '', haut: '' },
        }}
        onChange={onChange}
      />,
    )
    expect(button('TOUT RETIRER').disabled).toBe(true)
  })
})
