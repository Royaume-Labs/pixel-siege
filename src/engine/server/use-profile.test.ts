// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"
import type { Profile } from "@/engine/server/profile"
import { useProfile } from "@/engine/server/use-profile"

const profile: Profile = {
  standing: { level: 6, prestige: 0, into: 120, needed: 1700, ready: false },
  xpToday: { day: "2026-12-28", earned: 120, softCap: 5000 },
  roy: { cap: 300, share: 0.025, earnedToday: 0 },
  unlocks: {
    level: 6,
    weapons: ["pistol"],
    mods: [],
    tunes: ["damage"],
    difficulties: ["easy", "normal"],
    features: [],
  },
  classes: [
    {
      slot: 1,
      name: "Classe 1",
      main: {
        id: "smg",
        rarity: 0,
        tunes: {},
      },
      side: {
        id: "pistol",
        rarity: 0,
        tunes: {},
      },
    },
    null,
    null,
  ],
  classSlot: 1,
  boosts: {
    stock: [],
    running: null,
  },
  finishes: {
    owned: [],
    worn: null,
  },
  attachments: {
    owned: [],
  },
}

afterEach(() => vi.unstubAllGlobals())

/** A server answering each route by its status and body. */
const serve = (
  routes: Record<
    string,
    {
      status: number
      body?: object
    }
  >,
) => {
  const calls: {
    url: string
    init?: RequestInit
    body: unknown
  }[] = []
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, init, body: init?.body ? JSON.parse(String(init.body)) : undefined })
      const route = Object.entries(routes).find(([path]) => url === path)
      // 204 says nothing: a body would make the answer a broken one.
      return route
        ? route[1].status === 204
          ? new Response(null, { status: 204 })
          : Response.json(route[1].body ?? {}, { status: route[1].status })
        : new Response("", { status: 404 })
    }),
  )
  return calls
}

const mount = () => {
  let latest: ReturnType<typeof useProfile> | null = null
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const root = createRoot(document.createElement("div"))
  const Probe = () => {
    latest = useProfile()
    return null
  }
  const show = () => act(async () => root.render(createElement(Probe)))
  return {
    show,
    get: () => latest!,
    unmount: () => act(() => root.unmount()),
  }
}

test("reads the route once and keeps the profile", async () => {
  const calls = serve({
    "/api/profile": { status: 200, body: profile },
  })
  const hook = mount()
  await hook.show()

  expect(calls.map(({ url }) => url)).toEqual(["/api/profile"])
  expect(hook.get().profile).toEqual(profile)
  expect(hook.get().failed).toBe(false)
  hook.unmount()
})

test("a player not signed in has no profile", async () => {
  serve({
    "/api/profile": { status: 401 },
  })
  const hook = mount()
  await hook.show()

  expect(hook.get().profile).toBeNull()
  expect(hook.get().failed).toBe(false)
  hook.unmount()
})

test("a failure never loops: it is read again by the next action alone", async () => {
  const calls = serve({
    "/api/profile": { status: 502 },
  })
  const hook = mount()
  await hook.show()
  await act(async () => new Promise((resolve) => setTimeout(resolve, 20)))

  expect(calls).toHaveLength(1)
  expect(hook.get().profile).toBeNull()
  expect(hook.get().failed).toBe(true)

  await act(async () => hook.get().refresh())
  expect(calls).toHaveLength(2)
  hook.unmount()
})

test("applies the standing the XP route answers", async () => {
  const calls = serve({
    "/api/profile": { status: 200, body: profile },
    "/api/profile/xp": {
      status: 200,
      body: {
        gained: 150,
        standing: { level: 7, prestige: 0, into: 70, needed: 1900, ready: false },
        levelUps: [7],
      },
    },
  })
  const hook = mount()
  await hook.show()

  let gain: unknown
  await act(async () => {
    gain = await hook.get().reportXp(5, "normal", 40)
  })

  expect(calls.at(-1)).toMatchObject({
    url: "/api/profile/xp",
    body: { wave: 5, difficulty: "normal", kills: 40 },
  })
  expect(gain).toMatchObject({
    levelUps: [7],
  })
  expect(hook.get().profile?.standing.level).toBe(7)
  hook.unmount()
})

test("a wave never reached gives nothing and keeps the profile", async () => {
  serve({
    "/api/profile": { status: 200, body: profile },
    "/api/profile/xp": { status: 403 },
  })
  const hook = mount()
  await hook.show()

  let gain: unknown = "kept"
  await act(async () => {
    gain = await hook.get().reportXp(900, "normal", 1)
  })

  expect(gain).toBeNull()
  expect(hook.get().profile?.standing.level).toBe(6)
  hook.unmount()
})

test("the class routes keep the profile they answer, and say why they did not", async () => {
  serve({
    "/api/profile": { status: 200, body: profile },
    "/api/profile/classes": {
      status: 200,
      body: { ...profile, classSlot: 2 },
    },
    "/api/profile/adopt-class": {
      status: 409,
      body: { error: "adopted" },
    },
    "/api/boosts/start": {
      status: 409,
      body: { error: "running" },
    },
  })
  const hook = mount()
  await hook.show()

  await act(async () => {
    expect(
      await hook.get().changeClass({
        slot: 1,
        main: { id: "rifle", rarity: 0 },
      }),
    ).toMatchObject({ classSlot: 2 })
  })
  expect(hook.get().profile?.classSlot).toBe(2)

  await act(async () => {
    expect(
      await hook.get().adoptClass({
        main: { id: "rifle", rarity: 0 },
        side: { id: "pistol", rarity: 0 },
        tunes: {},
      }),
    ).toBe(false)
    expect(await hook.get().startBoost("xp-30")).toBe("running")
  })
  hook.unmount()
})

test("starting a boost keeps what runs and the stock left", async () => {
  serve({
    "/api/profile": { status: 200, body: profile },
    "/api/boosts/start": {
      status: 200,
      body: {
        running: { id: "xp-60", endsAt: 1000 },
        stock: [{ id: "xp-30", count: 1 }],
      },
    },
  })
  const hook = mount()
  await hook.show()

  await act(async () => {
    expect(await hook.get().startBoost("xp-60")).toBe("started")
  })
  expect(hook.get().profile?.boosts).toEqual({
    running: { id: "xp-60", endsAt: 1000 },
    stock: [{ id: "xp-30", count: 1 }],
  })
  hook.unmount()
})

test("buys a tune for a weapon of a class: the body sent, the answer kept, the refusals named", async () => {
  const tuned = {
    ...profile.classes[0]!,
    main: {
      id: "smg",
      rarity: 0,
      tunes: { damage: 1 },
    },
  }
  const calls = serve({
    "/api/profile": { status: 200, body: profile },
    "/api/shop/tunes": {
      status: 200,
      body: { result: "paid", balance: 300, class: tuned },
    },
  })
  const hook = mount()
  await hook.show()

  await act(async () => {
    expect(await hook.get().buyTune({ slot: 1, weapon: "main", stat: "damage" })).toBe("paid")
  })
  expect(calls.at(-1)).toMatchObject({
    url: "/api/shop/tunes",
    body: { slot: 1, weapon: "main", stat: "damage" },
  })
  expect(hook.get().profile?.classes[0]).toEqual(tuned)
  hook.unmount()

  // The refusals of the workbench, by their status and their body.
  for (const [status, body, answer] of [
    [402, { error: "insufficient" }, "insufficient"],
    [403, { error: "locked" }, "locked"],
    [409, { error: "maxed" }, "maxed"],
    [409, { error: "under-way" }, "failed"],
    [404, { error: "unknown-player" }, "unknown-player"],
    [503, { error: "no-roy" }, "unknown-player"],
  ] as const) {
    serve({
      "/api/profile": { status: 200, body: profile },
      "/api/shop/tunes": { status, body },
    })
    const refused = mount()
    await refused.show()
    await act(async () => {
      expect(await refused.get().buyTune({ slot: 1, weapon: "side", stat: "rate" })).toBe(answer)
    })
    refused.unmount()
  }
})

test("mounts an attachment on a weapon of a class and takes it off: the body sent, the profile answered kept", async () => {
  const mounted = {
    ...profile.classes[0]!,
    main: {
      id: "smg",
      rarity: 0,
      tunes: {},
      attachments: { muzzle: "compensator" },
    },
  }
  const calls = serve({
    "/api/profile": { status: 200, body: profile },
    "/api/profile/attachments": {
      status: 200,
      body: {
        ...profile,
        classes: [mounted, null, null],
      },
    },
  })
  const hook = mount()
  await hook.show()

  await act(async () => {
    expect(await hook.get().mountAttachment({ slot: 1, weapon: "main", mount: "muzzle", attachment: "compensator" })).not.toBeNull()
  })
  expect(calls.at(-1)).toMatchObject({
    url: "/api/profile/attachments",
    body: { slot: 1, weapon: "main", mount: "muzzle", attachment: "compensator" },
  })
  expect(hook.get().profile?.classes[0]).toEqual(mounted)
  hook.unmount()

  // A refusal of the server is said as the classes are.
  serve({
    "/api/profile": { status: 200, body: profile },
    "/api/profile/attachments": {
      status: 403,
      body: { error: "locked" },
    },
  })
  const refused = mount()
  await refused.show()
  await act(async () => {
    expect(await refused.get().mountAttachment({ slot: 1, weapon: "main", mount: "muzzle", attachment: null })).toBe("locked")
  })
  refused.unmount()
})

test("buys an attachment for ROY: the player kept as the owner once paid, the refusals named", async () => {
  const calls = serve({
    "/api/profile": { status: 200, body: profile },
    "/api/shop/attachments": {
      status: 200,
      body: {
        result: "paid",
        balance: 300,
        owned: ["scope-x2"],
      },
    },
  })
  const hook = mount()
  await hook.show()

  await act(async () => {
    expect(await hook.get().buyAttachment("scope-x2")).toBe("paid")
  })
  expect(calls.at(-1)).toMatchObject({
    url: "/api/shop/attachments",
    body: { attachment: "scope-x2" },
  })
  expect(hook.get().profile?.attachments?.owned).toEqual(["scope-x2"])
  hook.unmount()

  for (const [status, body, answer] of [
    [402, { error: "insufficient" }, "insufficient"],
    [404, { error: "unknown-player" }, "unknown-player"],
    [409, { error: "owned" }, "owned"],
    [409, { error: "under-way" }, "failed"],
    [503, { error: "no-roy" }, "failed"],
  ] as const) {
    serve({
      "/api/profile": { status: 200, body: profile },
      "/api/shop/attachments": { status, body },
    })
    const refused = mount()
    await refused.show()
    await act(async () => {
      expect(await refused.get().buyAttachment("scope-x2")).toBe(answer)
    })
    expect(refused.get().profile?.attachments?.owned).toEqual([])
    refused.unmount()
  }
})

test("puts a finish of shot on or off through the server, and reads the profile again", async () => {
  const worn = {
    ...profile,
    finishes: {
      owned: ["ember"],
      worn: "ember",
    },
  }
  const calls = serve({
    "/api/profile": { status: 200, body: worn },
    "/api/profile/finish": { status: 204 },
  })
  const hook = mount()
  await hook.show()
  const reads = () => calls.filter(({ url }) => url === "/api/profile").length
  const before = reads()

  let wornOk: boolean | undefined
  await act(async () => {
    wornOk = await hook.get().wearFinish("ember")
  })
  expect(calls.find(({ url }) => url === "/api/profile/finish")).toMatchObject({
    body: { finish: "ember" },
  })
  expect(wornOk).toBe(true)
  expect(reads()).toBe(before + 1)
  expect(hook.get().profile?.finishes.worn).toBe("ember")
  hook.unmount()

  serve({
    "/api/profile": { status: 200, body: profile },
    "/api/profile/finish": { status: 403 },
  })
  const refused = mount()
  await refused.show()
  await act(async () => {
    expect(await refused.get().wearFinish(null)).toBe(false)
  })
  refused.unmount()
})
