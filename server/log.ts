/*
 * One line per thing done on the server, written as it happens, for the log
 * view of the host: `[2026-12-27T19:42:10Z] roy purchase discord=1234
 * item=armory wave=7 price=340 result=paid`. A line is found by its event and
 * its `key=value` fields, so neither depends on who wrote the call. A secret
 * never reaches a line: a field named after one is dropped.
 */

export type LogFields = Record<string, string | number | boolean | null | undefined>

/** An event and what is known about it. */
export type Log = (event: string, fields?: LogFields) => void

export interface LogOptions {
  now?: () => number
  write?: (line: string) => void
}

/** `[2026-12-27T19:42:10Z]`: to the second, without the milliseconds nobody reads. */
const stamp = (at: number) => `${new Date(at).toISOString().slice(0, 19)}Z`

/** A value that could pass for two fields, or for the end of the line, is quoted. */
const shown = (value: string) => (/^[^\s"=]+$/.test(value) ? value : `"${value.replaceAll("\\", "\\\\").replaceAll('"', '\\"')}"`)

/** Names that never go on a line, whatever their value. */
const SECRET = /secret|token|password|receipt|api_?key|authorization|cookie/i

export const createLog = ({ now = Date.now, write = (line) => process.stdout.write(`${line}\n`) }: LogOptions = {}): Log => {
  return (event, fields = {}) => {
    const said = Object.entries(fields)
      .filter(([name, value]) => value !== undefined && value !== null && !SECRET.test(name))
      .map(([name, value]) => `${name}=${shown(String(value))}`)

    write(`[${stamp(now())}] ${[event, ...said].join(" ")}`)
  }
}

let clock = Date.now

/** The log of the server, on its standard output. */
export const log = createLog({
  now: () => clock(),
})

/** The clock the server's log reads: tests give it their own. */
export const setLogClock = (now: () => number) => void (clock = now)
