import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '../../shared/constants/settings.ts'
import { parseSettings } from './use-settings.ts'

describe('parseSettings', () => {
  it('falls back to the defaults on unreadable data', () => {
    expect(parseSettings('')).toEqual(DEFAULT_SETTINGS)
    expect(parseSettings('null')).toEqual(DEFAULT_SETTINGS)
    expect(parseSettings('{oops')).toEqual(DEFAULT_SETTINGS)
  })

  it('keeps valid values and rejects the others', () => {
    const { display, audio } = parseSettings(
      JSON.stringify({
        display: { fov: 500, quality: 'ultra', blood: false },
        audio: { master: '12' },
      }),
    )

    expect(display).toMatchObject({ fov: 100, quality: 'high', blood: false })
    expect(audio.master).toBe(80)
  })

  it('does not give a new action a key the player already uses', () => {
    const { bindings } = parseSettings(
      JSON.stringify({
        controls: {
          bindings: {
            reload: ['KeyT'],
          },
        },
      }),
    ).controls

    expect(bindings.reload).toEqual(['KeyT'])
    expect(bindings['open-chat']).toEqual([])
  })
})
