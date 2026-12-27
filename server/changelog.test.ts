import { describe, expect, it, vi } from 'vitest'
import { announceRelease, latestRelease, MESSAGE_MAX, messagesOf, messagesOfRelease } from './changelog.ts'
import { openGameStore } from './game-store.ts'

const FILE = `# Journal des modifications

Ce que les joueurs lisent : seulement ce qu'ils voient.

## [0.2.0] - 2026-12-27

### Multijoueur

- Reprendre une partie en ligne vous ramène dans votre
  salon, avec les autres.
- Pause collective.

### Jeu

- Seconde chance : une incluse au départ.

## [0.1.0] - 2026-12-20

- Tchat et vocal.
`

describe('the latest release of the changelog', () => {
  it('is the first heading, with the bullets of its version only', () => {
    expect(latestRelease(FILE)).toEqual({
      version: '0.2.0',
      date: '2026-12-27',
      bullets: ['Reprendre une partie en ligne vous ramène dans votre salon, avec les autres.', 'Pause collective.', 'Seconde chance : une incluse au départ.'],
    })
  })

  it('is nothing before a heading is there', () => {
    expect(latestRelease('# Journal\n\n- Bientôt.')).toBeNull()
    expect(latestRelease('')).toBeNull()
  })

  it('is said as the version and its date, then one message per bullet', () => {
    const [head, ...bullets] = messagesOfRelease(latestRelease(FILE)!)

    expect(head).toBe('🆕 **Pixel Siege 0.2.0** est en ligne — 27 décembre 2026')
    expect(bullets).toEqual([
      'Reprendre une partie en ligne vous ramène dans votre salon, avec les autres.',
      'Pause collective.',
      'Seconde chance : une incluse au départ.',
    ])
  })
})

describe('a message too long for Discord', () => {
  it('stays one message under the limit', () => {
    expect(messagesOf('Courte.')).toEqual(['Courte.'])
    expect(messagesOf('a'.repeat(MESSAGE_MAX))).toEqual(['a'.repeat(MESSAGE_MAX)])
  })

  it('is cut after a sentence', () => {
    const sentence = 'Une phrase qui dure un peu, avec des mots dedans pour la remplir. '
    const long = sentence.repeat(60).trimEnd()

    const messages = messagesOf(long, 200)

    expect(messages.length).toBeGreaterThan(1)
    expect(messages.every((message) => message.length <= 200)).toBe(true)
    expect(messages.join(' ')).toBe(long)
    expect(messages.every((message) => message.endsWith('.'))).toBe(true)
  })

  it('is cut after a word when no sentence ends in time', () => {
    const long = 'mot '.repeat(100).trimEnd()
    const messages = messagesOf(long, 50)

    expect(messages.every((message) => message.length <= 50 && !message.startsWith(' ') && !message.endsWith(' '))).toBe(true)
    expect(messages.join(' ')).toBe(long)
    expect(messagesOf('a'.repeat(120), 50)).toEqual([
      'a'.repeat(50),
      'a'.repeat(50),
      'a'.repeat(20),
    ])
  })
})

describe('the announcement of a release', () => {
  const post = async () => true

  it('is made once: a second start says nothing', async () => {
    const store = openGameStore(':memory:')
    const release = latestRelease(FILE)!

    expect(await announceRelease(store, release, post)).toBe(4)
    expect(await announceRelease(store, release, post)).toBe(0)

    // The next release, the next start.
    expect(await announceRelease(store, latestRelease(FILE.replace('0.2.0', '0.3.0'))!, post)).toBe(4)
    await store.close()
  })

  it('says nothing without a release', async () => {
    const store = openGameStore(':memory:')
    const said = vi.fn(post)

    expect(await announceRelease(store, latestRelease('Rien.'), said)).toBe(0)
    expect(said).not.toHaveBeenCalled()
    await store.close()
  })

  it('is not remembered when Discord refuses: the next start says it again, whole', async () => {
    const store = openGameStore(':memory:')
    const release = latestRelease(FILE)!
    let answers = 0

    expect(await announceRelease(store, release, async () => ++answers < 3)).toBe(2)
    expect(await store.meta('announced:0.2.0')).toBeNull()
    expect(await announceRelease(store, release, post)).toBe(4)
    expect(await store.meta('announced:0.2.0')).toBe('2026-12-27')
    await store.close()
  })
})
