// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { renderElement } from '../test-helpers/render-element.ts'
import { ObjectivesPanel } from './objectives-panel.tsx'

describe('ObjectivesPanel', () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  it('checks each sub-objective checkbox according to its done state', () => {
    rendered = renderElement(
      <ObjectivesPanel
        tasks={[
          { label: 'Éliminer les ennemis (12/12)', done: true },
          { label: 'Capturer la zone', done: false },
        ]}
      />,
    )

    const checkboxes = rendered.container.querySelectorAll<HTMLInputElement>(
      'input[type="checkbox"]',
    )
    expect(checkboxes).toHaveLength(2)
    expect(checkboxes[0].checked).toBe(true)
    expect(checkboxes[1].checked).toBe(false)
  })
})
