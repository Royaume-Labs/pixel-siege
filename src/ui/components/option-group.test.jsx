// @vitest-environment jsdom
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderElement } from '../test-helpers/render-element.js'
import { OptionGroup } from './option-group.jsx'

const OPTIONS = [
  { value: 'easy', label: 'FACILE' },
  { value: 'hard', label: 'DIFFICILE' },
]

describe('OptionGroup', () => {
  let rendered = null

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
    const radios = rendered.container.querySelectorAll('input[type="radio"]')

    expect(radios[0].checked).toBe(true)
    expect(radios[0].name).toBe(radios[1].name)

    act(() => radios[1].click())
    expect(onChange).toHaveBeenCalledWith('hard')
  })
})
