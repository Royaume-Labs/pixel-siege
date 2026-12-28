import { beforeEach, describe, expect, it } from 'vitest'
import { TEST_DATABASE_URL, testStore } from './test-store.ts'

const testing = testStore('meta')

describe.skipIf(!TEST_DATABASE_URL)('PostgreSQL store', () => {
  beforeEach(() => testing.empty())

  it('keeps a value under a name, and the first one written', async () => {
    const store = await testing.open()

    expect(await store.meta('nothing')).toBeNull()
    expect(await store.remember('version', '0.2.0')).toBe('0.2.0')
    expect(await store.remember('version', '0.3.0')).toBe('0.2.0')
    expect(await store.meta('version')).toBe('0.2.0')
    await store.close()
  })

  it('finds it again after a restart', async () => {
    const first = await testing.open({ kept: true })

    await first.remember('turn-username', 'siege-abc')
    await first.close()

    const again = await testing.open({ kept: true })

    expect(await again.meta('turn-username')).toBe('siege-abc')
    expect(await again.remember('turn-username', 'siege-xyz')).toBe('siege-abc')
    await again.close()
  })
})
