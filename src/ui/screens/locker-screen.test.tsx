// @vitest-environment jsdom
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderElement } from '../test-helpers/render-element.ts'
import { LockerScreen, SHOWN_MS } from './locker-screen.tsx'

describe('LockerScreen', () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
    vi.useRealTimers()
  })

  it('dresses every weapon, showing one after the other', () => {
    vi.useFakeTimers()
    const show = vi.fn(async () => {})
    const wear = vi.fn()
    rendered = renderElement(
      <LockerScreen
        account={{
          currency: 'test',
          balance: 0,
          owned: ['*:sakura', 'rifle:roi-debene'],
          equipped: {},
        }}
        createPreview={() => ({ show, dispose: () => {} })}
        onWear={wear}
        onBack={() => {}}
      />,
    )
    const click = (text: string) =>
      act(() =>
        [...rendered!.container.querySelectorAll('button')]
          .find((button) => button.textContent!.startsWith(text))!
          .click(),
      )

    click('APPLIQUER À TOUTES')
    // A skin of one weapon cannot go on all of them.
    expect(rendered.container.textContent).not.toContain("Roi d'Ébène")
    click('Sakura')
    expect(wear).toHaveBeenCalledWith('*', 'sakura')
    expect(show).toHaveBeenLastCalledWith('rifle', 'sakura')
    act(() => vi.advanceTimersByTime(SHOWN_MS))
    expect(show).toHaveBeenLastCalledWith('heavy-assault-rifle', 'sakura')
  })
})
