// @vitest-environment jsdom
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderElement } from '@/ui/test-helpers/render-element'
import { ChangelogScreen } from '@/ui/screens/changelog-screen'

const MARKDOWN = `# Journal des modifications

## [0.2.0] - 2026-12-27

### À retenir

- Une carte courte.

### Jeu

- Premier point.
- Second point.

## [0.1.0] - 2026-12-20

- Tchat et vocal.
`

describe('ChangelogScreen', () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  it('lists the versions on the left and opens their notes on the right', () => {
    rendered = renderElement(<ChangelogScreen markdown={MARKDOWN} onBack={() => {}} />)

    expect(rendered.container.textContent).toContain('MISES À JOUR')
    expect([...rendered.container.querySelectorAll('[role="tab"]')].map((tab) => tab.textContent)).toEqual(['0.2.0', '0.1.0'])
    expect(rendered.container.textContent).toContain('Version 0.2.0')
    expect(rendered.container.textContent).toContain('27 décembre 2026')
    expect(rendered.container.querySelector('.changelog__section--highlights')!.textContent).toContain('Une carte courte.')

    act(() => rendered!.container.querySelector('[role="tab"]:last-of-type')!.dispatchEvent(new MouseEvent('click', { bubbles: true })))
    expect(rendered.container.textContent).toContain('Tchat et vocal.')
  })

  it('goes back with Escape, and has no RETOUR button of its own', () => {
    const back = vi.fn()
    rendered = renderElement(<ChangelogScreen markdown={MARKDOWN} onBack={back} />)

    expect([...rendered.container.querySelectorAll('button')].some((button) => button.textContent === 'RETOUR')).toBe(false)
    act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })))
    expect(back).toHaveBeenCalledOnce()
  })
})
