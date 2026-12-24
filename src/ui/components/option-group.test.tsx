// @vitest-environment jsdom
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderElement } from '../test-helpers/render-element.ts'
import { OptionGroup } from './option-group.tsx'

const OPTIONS = [
  { value: 'easy', label: 'FACILE' },
  { value: 'hard', label: 'DIFFICILE' },
]

describe('OptionGroup', () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  it('checks the current value and reports the picked one', () => {
    const onChange = vi.fn()
    rendered = renderElement(
      <OptionGroup
        legend="Difficulté"
        options={OPTIONS}
        value="easy"
        onChange={onChange}
      />,
    )
    const radios =
      rendered.container.querySelectorAll<HTMLElement>('[role="radio"]')

    expect(radios[0].getAttribute('aria-checked')).toBe('true')

    act(() => radios[1].click())
    expect(onChange).toHaveBeenCalledWith('hard', expect.anything())
  })
})
