/*
 * The PostgreSQL of the tests, once for a run: with `TEST_DATABASE_URL` unset
 * and Docker there, a throwaway container is started and named by the variable,
 * which the test workers inherit. Runs go on together, each over its own
 * database. Without either, the tests that need a database skip themselves.
 */
import { execFile } from "node:child_process"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { setTimeout as sleep } from "node:timers/promises"
import { promisify } from "node:util"

/** The image of `compose.yaml`: the tests run on the PostgreSQL of the server. */
const IMAGE = "postgres:17-alpine"
/** Marks the containers of the tests, so that a run interrupted leaves nothing behind. */
const LABEL = "pixel-siege.test=1"
/** The image may have to be pulled before its server answers. */
const READY_TIMEOUT_MS = 90_000
const RETRY_MS = 500

const run = promisify(execFile)

/** What `docker` answered, or why it could not. */
const docker = async (args: string[]) => {
  const { stdout } = await run("docker", args, { windowsHide: true }).catch((error: Error & { stderr?: string }) => {
    throw new Error(error.stderr?.trim() || error.message)
  })

  return stdout.trim()
}

/** A run names its container after its own process: one that still runs keeps its database. */
const nameOf = (pid: number) => `pixel-siege-test-pid-${pid}-${Date.now()}`

const ownerOf = (name: string) => Number(/-pid-(\d+)-/.exec(name)?.[1] ?? 0)

/** Whether a process is still there, whichever way it would answer a signal. */
const running = (pid: number) => {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

/** The containers of the runs that never ended, stopped: a run whose process lives keeps its database. */
const stopLeftovers = async () => {
  const left = (await docker(["ps", "--all", "--filter", `label=${LABEL}`, "--format", "{{.ID}} {{.Names}}"])).split("\n").filter(Boolean)

  for (const container of left) {
    const [id, name] = container.split(" ")
    const owner = ownerOf(name ?? "")

    if (!owner || !running(owner)) await docker(["stop", id!])
  }
}

/** A container of its own, waited for until its server answers. */
const startDatabase = async () => {
  const name = nameOf(process.pid)
  const deadline = Date.now() + READY_TIMEOUT_MS

  await docker([
    "run",
    "--rm",
    "--detach",
    "--name",
    name,
    "--label",
    LABEL,
    "--env",
    "POSTGRES_PASSWORD=test",
    // The loopback of the host alone, on a port nobody uses yet.
    "--publish",
    "127.0.0.1::5432",
    IMAGE,
  ])

  while (Date.now() < deadline) {
    // Over TCP, not over the socket of the container: the image starts a first
    // server on that socket alone while it initialises the cluster.
    const ready = await docker(["exec", name, "pg_isready", "--host", "127.0.0.1", "--username", "postgres"]).then(
      () => true,
      () => false,
    )

    if (ready) {
      const address = (await docker(["port", name, "5432/tcp"])).split("\n")[0]!

      return {
        name,
        url: `postgres://postgres:test@127.0.0.1:${address.slice(address.lastIndexOf(":") + 1)}/postgres`,
      }
    }

    await sleep(RETRY_MS)
  }

  await docker(["stop", name]).catch(() => undefined)
  throw new Error(`${IMAGE} answered nothing in ${READY_TIMEOUT_MS / 1000} seconds`)
}

const setup = async () => {
  if (process.env.TEST_DATABASE_URL) return

  const available = await docker(["version"]).then(
    () => true,
    (error: Error) => {
      const skipped = serverSuitesSkipping()
      console.warn(
        [
          "",
          "=".repeat(72),
          `No TEST_DATABASE_URL and no Docker to start a PostgreSQL (${error.message}).`,
          `The database suites of ${skipped} server test file${skipped === 1 ? "" : "s"} SKIP THEMSELVES.`,
          "CI starts one through Docker: these tests are real there, and only here do they pass silently unfought.",
          "=".repeat(72),
          "",
        ].join("\n"),
      )
      // CI is promised a Docker: a database that cannot be had there is a failure, not a skip.
      if (process.env.CI) throw new Error(`CI has no Docker to start the PostgreSQL the tests need (${error.message})`)
      return false
    },
  )

  if (!available) return

  await stopLeftovers()

  const database = await startDatabase()

  process.env.TEST_DATABASE_URL = database.url
  console.log(`The tests run on a throwaway PostgreSQL, ${database.name}.`)

  return () => docker(["stop", database.name]).catch(() => undefined)
}

/** How many server test files hold a suite that skips itself without a database. */
const serverSuitesSkipping = () => {
  const tests = readdirSync(new URL("./server", import.meta.url))
  return tests.filter((name) => name.endsWith(".test.ts")).filter((name) => readFileSync(join("./server", name), "utf8").includes("skipIf(!TEST_DATABASE_URL)"))
    .length
}

export default setup
