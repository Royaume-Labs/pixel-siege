// @vitest-environment jsdom
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderElement } from '@/ui/test-helpers/render-element'
import { StatisticsScreen } from '@/ui/screens/statistics-screen'
import { standingLine } from '@/ui/screens/stats-wording'

const stats = {
  players: 4,
  completed: 1,
  waves: [
    [3, 3],
    [500, 1],
  ] as [number, number][],
}

const difficulties = [{ id: 'normal', label: 'NORMAL' }]
const bestScores = [{ difficulty: 'normal', score: 1234 }]

describe('StatisticsScreen', () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
    vi.unstubAllGlobals()
  })

  async function render(response: Response) {
    vi.stubGlobal('fetch', async () => response)
    await act(async () => {
      rendered = renderElement(<StatisticsScreen difficulties={difficulties} bestScores={bestScores} onBack={() => {}} />)
    })
    return rendered!.container
  }

  it('shows the records of the browser on the personal page', async () => {
    const { textContent } = await render(Response.json(stats))
    expect(textContent).toContain('NORMAL')
    expect(textContent).toContain('1\u202f234')
  })

  it('shows the share of players at each milestone on the global page', async () => {
    const container = await render(Response.json(stats))
    await act(async () => {
      container.querySelector('[role="tab"]:last-of-type')!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    expect(container.textContent).toContain('4 joueurs sur ce chapitre')
    expect(container.textContent).toContain('Vague 500 atteinte25\u00a0% · 1 joueur')
  })

  it('says so when the server does not answer', async () => {
    const container = await render(new Response(null, { status: 502 }))
    await act(async () => {
      container.querySelector('[role="tab"]:last-of-type')!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    expect(container.textContent).toContain('Statistiques indisponibles.')
  })
})

describe('standingLine', () => {
  it('words the share of the player', () => {
    expect(standingLine(stats, 500, true)).toBe('Vous êtes le seul joueur à avoir terminé ce chapitre')
    expect(standingLine(stats, 4)).toBe('Vous êtes le seul joueur à avoir atteint cette vague')
    expect(standingLine(stats, 2)).toBe('Vous faites partie des 100\u00a0% de joueurs à avoir atteint cette vague')
  })
})
