import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createUpdateNotice } from './update-notice.ts'

let now = 0
let server: Server
let url: string

beforeAll(async () => {
  const notice = createUpdateNotice('secret', () => now)

  server = createServer((request, response) => {
    if (!notice.handle(request, response)) response.end('other')
  })
  await new Promise<void>((resolve) => server.listen(0, resolve))
  url = `http://localhost:${(server.address() as AddressInfo).port}`
})

afterAll(() => {
  server.close()
})

const active = async () =>
  (await (await fetch(`${url}/api/update-notice`)).json()) as {
    active: boolean
    until: number | null
  }

describe('update notice', () => {
  it('is inactive until a deployment announces it', async () => {
    expect(await active()).toEqual({ active: false, until: null })
  })

  it('needs the deployment secret to start a notice', async () => {
    const refused = await fetch(`${url}/api/update-notice`, { method: 'POST' })
    expect(refused.status).toBe(401)
    expect((await active()).active).toBe(false)

    const accepted = await fetch(`${url}/api/update-notice?minutes=10`, {
      method: 'POST',
      headers: { Authorization: 'Bearer secret' },
    })
    expect(accepted.status).toBe(200)
    expect(await accepted.json()).toEqual({ active: true, until: 10 * 60_000 })
    expect(await active()).toEqual({ active: true, until: 10 * 60_000 })
  })

  it('expires on its own, and leaves other paths alone', async () => {
    now = 10 * 60_000
    expect(await active()).toEqual({ active: false, until: null })
    expect(await (await fetch(`${url}/api/maps`)).text()).toBe('other')
  })

  it('stays off when no secret is configured', async () => {
    const off = createUpdateNotice('', () => now)
    let status = 0
    let body = ''

    off.handle(
      {
        method: 'POST',
        url: '/api/update-notice',
        headers: {},
      } as never,
      {
        writeHead(code: number) {
          status = code
          return this
        },
        end(text?: string) {
          body = text ?? ''
          return this
        },
      } as never,
    )
    expect(status).toBe(503)
    expect(body).toContain('not configured')
  })
})
