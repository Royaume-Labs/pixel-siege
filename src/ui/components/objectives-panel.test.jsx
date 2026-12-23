// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { renderElement } from '../test-helpers/render-element.js'
import { ObjectivesPanel } from './objectives-panel.jsx'

describe('ObjectivesPanel', () => {
  let rendered = null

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

    const checkboxes = rendered.container.querySelectorAll(
      'input[type="checkbox"]',
    )
    expect(checkboxes).toHaveLength(2)
    expect(checkboxes[0].checked).toBe(true)
    expect(checkboxes[1].checked).toBe(false)
  })
})
