// @vitest-environment jsdom
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderElement } from '../test-helpers/render-element.js'
import { MenuScreen } from './menu-screen.jsx'

describe('MenuScreen', () => {
  let rendered = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  function render(props) {
    rendered = renderElement(<MenuScreen onPlay={() => {}} {...props} />)
    return rendered.container
  }

  const click = (element) => act(() => element.click())
  const playButton = (container) =>
    container.querySelector('button[type="submit"]')

  it('starts with the picked difficulty and a generated seed', () => {
    const onPlay = vi.fn()
    const container = render({ onPlay })

    click(container.querySelector('input[value="hard"]'))
    click(playButton(container))

    expect(onPlay).toHaveBeenCalledWith({
      seed: expect.stringMatching(/^[A-Z]+-\d{3}$/),
      difficulty: 'hard',
    })
  })

  it('starts with the seed drawn by the random button', () => {
    const onPlay = vi.fn()
    const container = render({ onPlay })

    click(container.querySelector('.menu-screen__seed button'))
    const drawn = container.querySelector('input[type="text"]').value
    click(playButton(container))

    expect(onPlay).toHaveBeenCalledWith({ seed: drawn, difficulty: 'normal' })
  })

  it('lists best scores, or says there is none', () => {
    expect(render().textContent).toContain('Aucun record enregistré')
    rendered.unmount()

    const container = render({
      bestScores: [{ difficulty: 'nightmare', score: 900 }],
    })
    expect(container.textContent).toContain('CAUCHEMAR : 900')
  })
})
