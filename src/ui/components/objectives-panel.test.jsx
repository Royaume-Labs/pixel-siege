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
        operation="Opération : Frontière Nord"
        main={{ label: 'Sécuriser le point de contrôle' }}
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

  it('renders the operation title and main objective label', () => {
    rendered = renderElement(
      <ObjectivesPanel
        operation="Opération : Frontière Nord"
        main={{ label: 'Sécuriser le point de contrôle' }}
        tasks={[]}
      />,
    )

    expect(rendered.container.textContent).toContain(
      'Opération : Frontière Nord',
    )
    expect(rendered.container.textContent).toContain(
      'Sécuriser le point de contrôle',
    )
  })
})
