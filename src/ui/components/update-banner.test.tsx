// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { UpdateBanner } from '@/ui/components/update-banner'
import { renderElement } from '@/ui/test-helpers/render-element'

describe('UpdateBanner', () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  it('tells a solo player to finish their wave and reload', () => {
    rendered = renderElement(<UpdateBanner inGame />)

    expect(rendered.container.textContent).toContain('terminez votre vague puis rechargez la page')
  })

  it('warns an online squad that the game will be cut', () => {
    rendered = renderElement(<UpdateBanner online inGame />)

    expect(rendered.container.textContent).toContain('partie en ligne va être coupée')
  })
})
