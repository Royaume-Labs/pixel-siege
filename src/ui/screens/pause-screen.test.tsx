// @vitest-environment jsdom
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderElement } from '../test-helpers/render-element.ts'
import { PauseScreen } from './pause-screen.tsx'
import { DEFAULT_SETTINGS } from '../../shared/constants/settings.ts'

describe('PauseScreen', () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  function render() {
    const handlers = { onResume: vi.fn(), onQuit: vi.fn(), onAbandon: vi.fn(), onChangeView: vi.fn(), onRestart: vi.fn() }
    rendered = renderElement(
      <PauseScreen
        run={{ wave: 2, waveCount: 10, difficulty: 'NORMAL', score: 0, kills: 0, ownKills: 0 }}
        weapons={[]}
        mods={[]}
        settings={DEFAULT_SETTINGS}
        onSettingsChange={() => {}}
        {...handlers}
      />,
    )
    return handlers
  }

  const click = (text: string) => act(() => [...document.querySelectorAll('button')].find((element) => element.textContent === text)!.click())
  const escape = () =>
    act(() => {
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
  const release = () =>
    act(() => {
      document.activeElement!.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape', bubbles: true }))
    })

  it('resumes once Escape is released', () => {
    const { onResume } = render()

    escape()
    expect(onResume).not.toHaveBeenCalled()
    release()

    expect(onResume).toHaveBeenCalledOnce()
  })

  it('ignores the release of the press that opened it', () => {
    const { onResume } = render()

    release()

    expect(onResume).not.toHaveBeenCalled()
  })

  it('leaves a page on Escape without resuming', () => {
    const { onResume } = render()

    act(() => (document.querySelector('[aria-label="Paramètres"]') as HTMLElement).click())
    escape()
    release()

    expect(document.body.textContent).toContain('ABANDONNER')
    expect(onResume).not.toHaveBeenCalled()
  })

  it('closes the confirmation on Escape without resuming or quitting', () => {
    const { onResume, onQuit } = render()

    click('ABANDONNER')
    escape()
    release()

    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(onResume).not.toHaveBeenCalled()
    expect(onQuit).not.toHaveBeenCalled()
  })

  it('restarts only once confirmed', () => {
    const { onRestart } = render()

    click('RECOMMENCER')
    expect(onRestart).not.toHaveBeenCalled()
    act(() => document.querySelector('[role="dialog"] .ui-button--primary')!.dispatchEvent(new MouseEvent('click', { bubbles: true })))

    expect(onRestart).toHaveBeenCalledOnce()
  })

  it('abandons once confirmed, without quitting', () => {
    const { onAbandon, onQuit } = render()

    click('ABANDONNER')
    act(() => document.querySelector('[role="dialog"] .ui-button--primary')!.dispatchEvent(new MouseEvent('click', { bubbles: true })))

    expect(onAbandon).toHaveBeenCalledOnce()
    expect(onQuit).not.toHaveBeenCalled()
  })

  it('quits once confirmed', () => {
    const { onQuit } = render()

    click('QUITTER')
    act(() => document.querySelector('[role="dialog"] .ui-button--primary')!.dispatchEvent(new MouseEvent('click', { bubbles: true })))

    expect(onQuit).toHaveBeenCalledOnce()
  })
})
