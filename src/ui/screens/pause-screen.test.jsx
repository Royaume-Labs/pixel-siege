// @vitest-environment jsdom
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderElement } from '../test-helpers/render-element.js'
import { PauseScreen } from './pause-screen.jsx'
import { DEFAULT_SETTINGS } from './default-settings.js'

describe('PauseScreen', () => {
  let rendered = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  function render() {
    const handlers = { onResume: vi.fn(), onQuit: vi.fn() }
    rendered = renderElement(
      <PauseScreen
        run={{ wave: 2, waveCount: 10, difficulty: 'NORMAL' }}
        weapons={[]}
        mods={[]}
        settings={DEFAULT_SETTINGS}
        onSettingsChange={() => {}}
        {...handlers}
      />,
    )
    return handlers
  }

  const click = (text) =>
    act(() =>
      [...document.querySelectorAll('button')]
        .find((element) => element.textContent === text)
        .click(),
    )
  const escape = () =>
    act(() => {
      document.activeElement.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
      )
    })

  it('resumes on Escape', () => {
    const { onResume } = render()

    escape()

    expect(onResume).toHaveBeenCalledOnce()
  })

  it('leaves a page on Escape without resuming', () => {
    const { onResume } = render()

    click('PARAMÈTRES')
    escape()

    expect(document.body.textContent).toContain('ABANDONNER')
    expect(onResume).not.toHaveBeenCalled()
  })

  it('closes the confirmation on Escape without resuming or quitting', () => {
    const { onResume, onQuit } = render()

    click('ABANDONNER')
    escape()

    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(onResume).not.toHaveBeenCalled()
    expect(onQuit).not.toHaveBeenCalled()
  })

  it('quits once confirmed', () => {
    const { onQuit } = render()

    click('ABANDONNER')
    act(() =>
      document
        .querySelector('[role="dialog"] .ui-button--primary')
        .dispatchEvent(new MouseEvent('click', { bubbles: true })),
    )

    expect(onQuit).toHaveBeenCalledOnce()
  })
})
