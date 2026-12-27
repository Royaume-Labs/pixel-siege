import { describe, expect, it, vi } from 'vitest'
import { openPostgresStore } from './postgres-store.ts'

describe('the PostgreSQL store', () => {
  it('asks again while the database refuses, then gives up', async () => {
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {})

    // Nothing listens there: every attempt is refused at once.
    await expect(openPostgresStore('postgres://nobody@127.0.0.1:1/none', { connectAttempts: 3, connectDelayMs: 1 })).rejects.toThrow(
      'PostgreSQL answered nothing after 3 attempts',
    )
    expect(warned).toHaveBeenCalledTimes(2)

    warned.mockRestore()
  })
})
