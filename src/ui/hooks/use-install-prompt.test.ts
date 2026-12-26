import { describe, expect, it } from 'vitest'
import { isAppleMobile } from './use-install-prompt.ts'

describe('isAppleMobile', () => {
  it('knows iPhones and iPads, not Macs nor Android phones', () => {
    expect(isAppleMobile('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)', 5)).toBe(
      true,
    )
    expect(isAppleMobile('Mozilla/5.0 (Macintosh; Intel Mac OS X)', 5)).toBe(
      true,
    )
    expect(isAppleMobile('Mozilla/5.0 (Macintosh; Intel Mac OS X)', 0)).toBe(
      false,
    )
    expect(isAppleMobile('Mozilla/5.0 (Linux; Android 15)', 5)).toBe(false)
  })
})
