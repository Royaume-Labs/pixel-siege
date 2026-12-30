import { describe, expect, it, vi } from "vitest"
import { latestRelease, releasesOf, type Release } from "@/shared/changelog"
import { announceRelease, announcedKey, channelsOf, FIELD_MAX, FIELDS_MAX, HIGHLIGHTS_MAX, highlightsOf, MESSAGE_MAX, messagesOf, messagesOfRelease, RELEASE_COLOR } from "./changelog.ts"
import { IS_COMPONENTS_V2 } from "./discord-v2.ts"
import { TEST_DATABASE_URL, testStore } from "./test-store.ts"

/** Every text display of a card, deep in its components. */
const textsOf = (components: object[] = []): string[] =>
  (
    components as {
      type?: number
      content?: string
      components?: object[]
    }[]
  ).flatMap(({ type, content, components: inside }) => [...(type === 10 && content ? [content] : []), ...textsOf(inside ?? [])])

const testing = testStore("changelog")

const CHANNEL = "1584032155766497400"
const OTHER = "1584032155766497401"

const FILE = `# Journal des modifications

Ce que les joueurs lisent : seulement ce qu'ils voient.

## [0.2.0] - 2026-12-27

### À retenir

- Une carte courte.

### Multijoueur

- Reprendre une partie en ligne vous ramène dans votre
  salon, avec les autres.
- Pause collective.

### Jeu

- Seconde chance : une incluse au départ.

## [0.1.0] - 2026-12-20

- Tchat et vocal.
`

describe("the releases of the changelog", () => {
  it("are read newest first, with their bullets grouped under their section", () => {
    const [latest, older] = releasesOf(FILE)

    expect(latest).toEqual({
      version: "0.2.0",
      date: "2026-12-27",
      sections: [
        {
          title: "À retenir",
          bullets: ["Une carte courte."],
        },
        {
          title: "Multijoueur",
          bullets: ["Reprendre une partie en ligne vous ramène dans votre salon, avec les autres.", "Pause collective."],
        },
        {
          title: "Jeu",
          bullets: ["Seconde chance : une incluse au départ."],
        },
      ],
    })
    expect(older).toEqual({
      version: "0.1.0",
      date: "2026-12-20",
      sections: [
        {
          title: null,
          bullets: ["Tchat et vocal."],
        },
      ],
    })
    expect(latestRelease(FILE)).toEqual(latest)
  })

  it("is nothing before a heading is there", () => {
    expect(latestRelease("# Journal\n\n- Bientôt.")).toBeNull()
    expect(latestRelease("")).toBeNull()
    expect(releasesOf("Rien.")).toEqual([])
  })
})

describe("the highlights of a release", () => {
  it("are the bullets of its « À retenir » section, whatever the accents or case", () => {
    const release = latestRelease(FILE)!

    expect(highlightsOf(release)).toEqual(["Une carte courte."])
    expect(
      highlightsOf({
        ...release,
        sections: [
          {
            title: "A RETENIR",
            bullets: ["Un point."],
          },
        ],
      }),
    ).toEqual(["Un point."])
  })

  it("fall back to one bullet per section, or the first bullets of a single section", () => {
    const sections = [
      {
        title: "Multijoueur",
        bullets: ["Premier multijoueur.", "Second multijoueur."],
      },
      {
        title: "Jeu",
        bullets: ["Premier jeu."],
      },
    ]

    expect(highlightsOf({ version: "1.0.0", date: "2027-01-01", sections })).toEqual(["Premier multijoueur.", "Premier jeu."])
    expect(
      highlightsOf({
        version: "1.0.0",
        date: "2027-01-01",
        sections: [{ title: null, bullets: Array.from({ length: 10 }, (_, index) => `Point ${index}.`) }],
      }),
    ).toEqual(Array.from({ length: HIGHLIGHTS_MAX }, (_, index) => `Point ${index}.`))
  })
})

describe("the announcement of a release", () => {
  it("is one short card: version, date, and only the highlights", () => {
    const messages = messagesOfRelease(latestRelease(FILE)!)

    expect(messages).toEqual([
      {
        flags: IS_COMPONENTS_V2,
        components: [
          {
            type: 17,
            accent_color: RELEASE_COLOR,
            components: [
              { type: 10, content: "## 🆕 Pixel Siege 0.2.0" },
              { type: 10, content: "-# En ligne le 27 décembre 2026 — toutes les nouveautés dans le jeu, page « Mises à jour »." },
              { type: 14, divider: true, spacing: 1 },
              { type: 10, content: "### À retenir\n• Une carte courte." },
            ],
          },
        ],
        allowed_mentions: {
          parse: [],
        },
      },
    ])
  })

  it("adds a button to the full changelog when the game has an address", () => {
    const [message] = messagesOfRelease(latestRelease(FILE)!, "https://play.example/?updates")
    const [container] = message!.components as { components: object[] }[]

    expect(container!.components.at(-1)).toEqual({
      type: 1,
      components: [
        {
          type: 2,
          style: 5,
          label: "Voir le changelog complet",
          url: "https://play.example/?updates",
          emoji: { name: "🧾" },
        },
      ],
    })
  })

  it("keeps a card under the limits of Discord, whatever the release holds", () => {
    const release: Release = {
      version: "1.0.0",
      date: "2027-01-01",
      sections: [{ title: "À retenir", bullets: Array.from({ length: 30 }, (_, index) => `Point ${index} : ${"mot ".repeat(60).trim()}.`) }],
    }
    const messages = messagesOfRelease(release)

    expect(messages).toHaveLength(1)
    const texts = textsOf(messages[0]!.components)
    expect(texts.length).toBeLessThanOrEqual(FIELDS_MAX + 2)
    expect(texts.every((line) => line.length <= FIELD_MAX + 260)).toBe(true)
    expect(texts.join("").length).toBeLessThanOrEqual(4000)
  })
})

describe("a message too long for Discord", () => {
  it("stays one message under the limit", () => {
    expect(messagesOf("Courte.")).toEqual(["Courte."])
    expect(messagesOf("a".repeat(MESSAGE_MAX))).toEqual(["a".repeat(MESSAGE_MAX)])
  })

  it("is cut after a sentence", () => {
    const sentence = "Une phrase qui dure un peu, avec des mots dedans pour la remplir. "
    const long = sentence.repeat(60).trimEnd()

    const messages = messagesOf(long, 200)

    expect(messages.length).toBeGreaterThan(1)
    expect(messages.every((message) => message.length <= 200)).toBe(true)
    expect(messages.join(" ")).toBe(long)
    expect(messages.every((message) => message.endsWith("."))).toBe(true)
  })

  it("is cut after a word when no sentence ends in time", () => {
    const long = "mot ".repeat(100).trimEnd()
    const messages = messagesOf(long, 50)

    expect(messages.every((message) => message.length <= 50 && !message.startsWith(" ") && !message.endsWith(" "))).toBe(true)
    expect(messages.join(" ")).toBe(long)
    expect(messagesOf("a".repeat(120), 50)).toEqual([
      "a".repeat(50),
      "a".repeat(50),
      "a".repeat(20),
    ])
  })
})

describe.skipIf(!TEST_DATABASE_URL)("the announcement of a release", () => {
  const post = async () => true

  it("is made once: a second start says nothing", async () => {
    const store = await testing.open()

    const release = latestRelease(FILE)!
    const said = vi.fn(post)

    expect(await announceRelease(store, release, said)).toBe(1)
    expect(said).toHaveBeenCalledOnce()
    expect(said).toHaveBeenCalledWith(messagesOfRelease(release)[0])
    expect(await announceRelease(store, release, said)).toBe(0)
    expect(said).toHaveBeenCalledOnce()
    expect(await store.meta("announced:0.2.0")).toBe("2026-12-27")

    // The next release, the next start.
    expect(await announceRelease(store, latestRelease(FILE.replace("0.2.0", "0.3.0"))!, post)).toBe(1)
    await store.close()
  })

  it("says nothing without a release", async () => {
    const store = await testing.open()

    const said = vi.fn(post)

    expect(await announceRelease(store, latestRelease("Rien."), said)).toBe(0)
    expect(said).not.toHaveBeenCalled()
    await store.close()
  })

  it("is not remembered when Discord refuses: the next start says it again", async () => {
    const store = await testing.open()

    const release = latestRelease(FILE)!
    const refused = vi.fn(async () => false)

    expect(await announceRelease(store, release, refused)).toBe(0)
    expect(await store.meta("announced:0.2.0")).toBeNull()
    expect(await announceRelease(store, release, post)).toBe(1)
    expect(await store.meta("announced:0.2.0")).toBe("2026-12-27")
    await store.close()
  })

  it("is said once on each channel it is given", async () => {
    const store = await testing.open()

    const release = latestRelease(FILE)!
    const said = vi.fn(post)

    expect(await announceRelease(store, release, said, undefined, OTHER)).toBe(1)
    expect(await announceRelease(store, release, said, undefined, OTHER)).toBe(0)
    // The other channel was not told yet.
    expect(await announceRelease(store, release, said, undefined, CHANNEL)).toBe(1)
    expect(said).toHaveBeenCalledTimes(2)
    expect(await store.meta(`announced:0.2.0:${OTHER}`)).toBe("2026-12-27")
    expect(await store.meta(`announced:0.2.0:${CHANNEL}`)).toBe("2026-12-27")
    await store.close()
  })
})

describe("the channels of the announcements", () => {
  it("are read out of the variable, whatever separates them", () => {
    expect(channelsOf(undefined)).toEqual([])
    expect(channelsOf("  ")).toEqual([])
    expect(channelsOf(CHANNEL)).toEqual([CHANNEL])
    expect(channelsOf(`${CHANNEL},${OTHER}`)).toEqual([CHANNEL, OTHER])
    expect(channelsOf(`${CHANNEL} ${OTHER}\n`)).toEqual([CHANNEL, OTHER])
  })

  it("keep each their own mark of a release said", () => {
    expect(announcedKey("0.2.0")).toBe("announced:0.2.0")
    expect(announcedKey("0.2.0", OTHER)).toBe(`announced:0.2.0:${OTHER}`)
  })
})
