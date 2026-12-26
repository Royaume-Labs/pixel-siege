// @vitest-environment jsdom
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderElement } from '../test-helpers/render-element.ts'
import { StatisticsScreen } from './statistics-screen.tsx'
import { standingLine } from './stats-wording.ts'

const stats = {
  players: 4,
  completed: 1,
  waves: [
    [3, 3],
    [500, 1],
  ] as [number, number][],
}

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
      rendered = renderElement(<StatisticsScreen onBack={() => {}} />)
    })
    return rendered!.container.textContent
  }

  it('shows the share of players at each milestone', async () => {
    const text = await render(Response.json(stats))
    expect(text).toContain('4 joueurs sur ce chapitre')
    expect(text).toContain('Vague 500 atteinte25\u00a0% · 1 joueur')
  })

  it('says so when the server does not answer', async () => {
    const text = await render(new Response(null, { status: 502 }))
    expect(text).toContain('Statistiques indisponibles.')
  })
})

describe('standingLine', () => {
  it('words the share of the player', () => {
    expect(standingLine(stats, 500, true)).toBe(
      'Vous êtes le seul joueur à avoir terminé ce chapitre',
    )
    expect(standingLine(stats, 4)).toBe(
      'Vous êtes le seul joueur à avoir atteint cette vague',
    )
    expect(standingLine(stats, 2)).toBe(
      'Vous faites partie des 100\u00a0% de joueurs à avoir atteint cette vague',
    )
  })
})
