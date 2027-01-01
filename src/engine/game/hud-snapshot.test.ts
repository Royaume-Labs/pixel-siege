import { describe, expect, it } from "vitest"
import { hudInteract, hudNotice, hudSnapshot } from "@/engine/game/hud-snapshot"
import { RARITIES } from "@/game/data/rarities"
import type { HudUpdate } from "@/shared/types/hud"

/** The keys of the actions a prompt names, as the settings bind them by default. */
const KEYS = { interact: "KeyF", station: "KeyU", jump: "Space" }
const held = { keys: KEYS, mouse: "held" } as const

/** What the game publishes to a player standing outside the gate, the first wave waiting, with what a case changes. */
const published = (changed: object = {}): HudUpdate =>
  ({
    scope: null,
    drop: null,
    nightVision: false,
    pickup: null,
    dashCooldown: 0,
    fps: 60,
    run: null,
    chestInReach: false,
    fixture: null,
    range: null,
    gate: { seconds: 42 },
    credits: 0,
    supplies: { grenade: 0, medkit: 0 },
    station: null,
    life: { winds: 0, reviveIn: null, out: false, watching: false, offer: null },
    swaps: false,
    minimap: {
      range: 48,
      blips: [{ x: 4, z: -6, kind: "enemy" }],
    },
    wholeMap: null,
    position: { x: -32, z: 400 },
    zone: { kind: "forest", name: "Forêt" },
    heading: 0,
    health: { current: 100, max: 100 },
    guard: 0,
    stamina: { current: 100, max: 100 },
    hurt: 0,
    dead: false,
    weapons: {
      activeSlot: 0,
      items: [null, null],
    },
    mapLimit: 512,
    players: null,
    playersShown: false,
    ...changed,
  }) as unknown as HudUpdate

describe("the notice at the centre of the HUD", () => {
  it("carries the gate as the game tells it: the seconds before the player outside is set inside", () => {
    expect(hudNotice(published())).toBe("Passez la porte · 42 s")
    expect(
      hudNotice(
        published({
          gate: { seconds: null },
        }),
      ),
    ).toBe("Passez la porte")
  })

  it("carries no gate once the wave goes or the player is inside: what the run says then, or nothing", () => {
    expect(hudNotice(published({ gate: null }))).toBeUndefined()
    expect(
      hudNotice(
        published({
          gate: null,
          run: { notice: "ARME TROUVÉE" },
        }),
      ),
    ).toBe("ARME TROUVÉE")
    // The gate stands over what the run says.
    expect(
      hudNotice(
        published({
          run: { notice: "ARME TROUVÉE" },
        }),
      ),
    ).toBe("Passez la porte · 42 s")
  })
})

describe("the prompt of the HUD", () => {
  const everything = published({
    gate: null,
    station: {
      kind: "workbench",
      weapons: [],
      tunes: {},
    },
    pickup: "AK-47",
    chestInReach: true,
    fixture: { kind: "door", open: false },
    range: { raised: false, score: 0 },
  })
  const without = (...gone: object[]): HudUpdate => Object.assign({}, everything, ...gone)

  it("shows one thing to do at a time, the nearest first: the station, the weapon, the chest, the door, the targets", () => {
    expect(hudInteract(everything, held)).toEqual({ key: "U", label: "ouvrir", detail: "l’établi" })

    expect(hudInteract(without({ station: null }), held)).toEqual({ key: "F", label: "ramasser", detail: "AK-47" })
    expect(hudInteract(without({ station: null, swaps: true }), held)).toEqual({ key: "F", label: "échanger", detail: "AK-47" })

    expect(hudInteract(without({ station: null, pickup: null }), held)).toEqual({ key: "F", label: "ouvrir", detail: "le coffre" })

    const atDoor = without({ station: null, pickup: null, chestInReach: false })
    expect(
      hudInteract(
        {
          ...atDoor,
          fixture: { kind: "door", open: true },
        },
        held,
      ),
    ).toEqual({ key: "F", label: "fermer", detail: "la porte" })
    expect(
      hudInteract(
        {
          ...atDoor,
          fixture: { kind: "gate", open: false },
        },
        held,
      ),
    ).toEqual({ key: "F", label: "lever", detail: "la grille" })

    const atRange = { ...atDoor, fixture: null }
    expect(hudInteract(atRange, held)).toEqual({ key: "F", label: "lever", detail: "les cibles du stand" })
    expect(
      hudInteract(
        {
          ...atRange,
          range: { raised: true, score: 1500 },
        },
        held,
      ),
    ).toEqual({ key: "F", label: "baisser", detail: "les cibles · score 1\u202f500" })

    expect(
      hudInteract(
        {
          ...everything,
          station: { kind: "beacon", next: 3 },
        },
        held,
      ),
    ).toEqual({ key: "U", label: "activer", detail: "la balise d’appel" })
  })

  it("gives the arrival its say: standing up and jumping on the key of the jump, passing on the one of the action", () => {
    const aboard = (drop: object) =>
      published({
        station: {
          kind: "workbench",
          weapons: [],
          tunes: {},
        },
        drop,
      })
    const prompt = (stage: string, asked: string | null, skip: object | null) => aboard({ stage, prompt: asked, skip })

    expect(hudInteract(prompt("seated", "stand", null), held)).toEqual({ key: "Espace", label: "Se lever" })
    expect(hudInteract(prompt("standing", "jump", null), held)).toEqual({ key: "Espace", label: "Sauter" })
    expect(hudInteract(prompt("seated", null, { votes: 1, players: 3 }), held)).toEqual({ key: "F", label: "Passer", detail: "1/3" })
    // Alone, the vote is nobody's to count; on the ground, the arrival is over.
    expect(hudInteract(prompt("seated", null, { votes: 1, players: 1 }), held)).toEqual({ key: "F", label: "Passer" })
    expect(hudInteract(prompt("landed", null, { votes: 1, players: 1 }), held)).toEqual({ key: "U", label: "ouvrir", detail: "l’établi" })
  })

  it("says how to take the mouse back when the run does not hold it, unless a second chance holds it for its buttons", () => {
    const free = { keys: KEYS, mouse: "free" } as const
    expect(hudInteract(published(), free)).toEqual({ key: "Clic gauche", label: "reprendre", detail: "la souris" })
    expect(
      hudInteract(
        published({
          life: {
            winds: 0,
            reviveIn: null,
            out: false,
            watching: false,
            offer: { seconds: 5, price: 100, paying: false },
          },
        }),
        free,
      ),
    ).toBeNull()
    expect(hudInteract(published(), held)).toBeNull()
  })

  it("names an action nobody bound a key to as keyless", () => {
    expect(
      hudInteract(published({ chestInReach: true }), {
        keys: { ...KEYS, interact: "" },
        mouse: "held",
      }),
    ).toEqual({ key: "Aucune", label: "ouvrir", detail: "le coffre" })
  })
})

describe("the HUD snapshot", () => {
  it("carries what the game publishes under the names of the interface, and nothing it does not", () => {
    const snapshot = hudSnapshot(published(), { ...held, fps: 60 })

    expect(snapshot).toEqual({
      heading: 0,
      notice: "Passez la porte · 42 s",
      vitals: {
        health: { current: 100, max: 100 },
        guard: 0,
        stamina: { current: 100, max: 100 },
      },
      dead: false,
      credits: 0,
      supplies: { grenade: 0, medkit: 0 },
      weapons: {
        activeSlot: 0,
        items: [null, null],
      },
      players: null,
      playersShown: false,
      crosshair: { spread: 0.2 },
      interact: null,
      // The mini-carte as the game marks it: nothing of it is made here.
      minimap: published().minimap,
      zone: "Forêt",
      hurt: 0,
      fps: 60,
    })
    // Outside a run: no waves, no boss, no announcement, no second winds; the frames only when asked.
    expect(snapshot.run).toBeUndefined()
    expect(snapshot.winds).toBeUndefined()
    expect(snapshot.boss).toBeUndefined()
    expect(snapshot.announcement).toBeUndefined()
    expect(hudSnapshot(published(), held).fps).toBeUndefined()
  })

  it("carries the run with its boss, its announcement and where the player stands; the winds only once it has waves", () => {
    const run = {
      wave: 3,
      waveCount: 500,
      score: 1250,
      kills: 40,
      ownKills: 12,
      remaining: 7,
      difficulty: "Normal",
      seed: "ROYAUME-001",
      victory: false,
      mods: [],
      offer: [],
      notice: null,
      announcement: { wave: 3, total: 500, headline: null },
      boss: { kind: "king", name: "Le Roi", health: 1000, maxHealth: 2000, stage: 1, stages: 3, guarded: false },
      breakSeconds: null,
      chests: [],
      enemies: [],
    }
    const snapshot = hudSnapshot(
      published({
        gate: null,
        run,
        life: { winds: 2, reviveIn: 3, out: false, watching: false, offer: null },
      }),
      { ...held, standing: "Vous faites partie des 5\u202f% de joueurs à avoir atteint cette vague" },
    )

    expect(snapshot.run).toMatchObject({ wave: 3, remaining: 7, breakSeconds: null })
    expect(snapshot.boss).toMatchObject({ name: "Le Roi", stage: 1 })
    expect(snapshot.announcement).toEqual({
      wave: 3,
      total: 500,
      headline: null,
      standing: "Vous faites partie des 5\u202f% de joueurs à avoir atteint cette vague",
    })
    expect(snapshot).toMatchObject({ winds: 2, reviveIn: 3 })
  })

  it("folds the five rarities of the game onto the four of the interface", () => {
    const items = RARITIES.map((rarity, at) => ({
      id: `weapon-${at}`,
      name: `Arme ${at}`,
      type: "rifle",
      model: `model-${at}`,
      rarity: { name: rarity.name, color: rarity.css },
      magazine: 30,
      reserve: 90,
      skin: "base",
      tunes: {},
      tuneLevels: 3,
    }))
    const snapshot = hudSnapshot(
      published({
        weapons: { activeSlot: 1, items },
      }),
      held,
    )

    expect(snapshot.weapons.items.map((weapon) => weapon?.rarity)).toEqual(["common", "rare", "rare", "epic", "legendary"])
    expect(snapshot.weapons.items[0]).toEqual({ id: "weapon-0", name: "Arme 0", model: "model-0", rarity: "common", magazine: 30, reserve: 90, skin: "base" })
    expect(snapshot.weapons.activeSlot).toBe(1)
  })
})
