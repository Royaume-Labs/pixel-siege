import { describe, expect, it } from 'vitest'
import { createLog, log, setLogClock } from './log.ts'

describe('the log', () => {
  it('writes one line per action, stamped, with its fields', () => {
    const lines: string[] = []
    const write = createLog({
      now: () => Date.UTC(2026, 11, 27, 19, 42, 10),
      write: (line) => lines.push(line),
    })

    write('roy purchase', { discord: '1234', item: 'armory', wave: 7, price: 340, result: 'paid' })
    write('server listening', { port: 4173 })
    write('sign-in', { discord: '1234', result: 'ok', failure: undefined, cookie: 'a=b' })

    expect(lines).toEqual([
      '[2026-12-27T19:42:10Z] roy purchase discord=1234 item=armory wave=7 price=340 result=paid',
      '[2026-12-27T19:42:10Z] server listening port=4173',
      '[2026-12-27T19:42:10Z] sign-in discord=1234 result=ok',
    ])
  })

  it('quotes a value that would read as several fields', () => {
    const lines: string[] = []
    const write = createLog({
      now: () => 0,
      write: (line) => lines.push(line),
    })

    write('skin purchase', { item: 'skin Sakura (légendaire)', note: 'say "hi"', plain: 'rifle:sakura-2' })

    expect(lines).toEqual(['[1970-01-01T00:00:00Z] skin purchase item="skin Sakura (légendaire)" note="say \\"hi\\"" plain=rifle:sakura-2'])
  })

  it('reads the clock it is given', () => {
    const written: string[] = []
    const write = process.stdout.write.bind(process.stdout)

    process.stdout.write = ((chunk: string) => (written.push(chunk), true)) as typeof process.stdout.write

    try {
      setLogClock(() => Date.UTC(2026, 0, 2, 3, 4, 5))
      log('room hosted', { code: 'ABCDE', public: true })
    } finally {
      setLogClock(Date.now)
      process.stdout.write = write
    }

    expect(written).toEqual(['[2026-01-02T03:04:05Z] room hosted code=ABCDE public=true\n'])
  })
})
