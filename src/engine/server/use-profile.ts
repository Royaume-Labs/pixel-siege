/*
 * The profile of a player, as the server keeps it: their standing, what it
 * opens, their classes, their boosts. The browser only shows what is
 * answered and never computes a level; a route that fails is read again on
 * the next action of the player, never by itself.
 */
import { useCallback, useEffect, useRef, useState } from "react"
import type { BoostId } from "@/game/data/boosts"
import type { DifficultyId } from "@/game/data/difficulties"
import type { PlayMode } from "@/shared/types/telemetry"
import type { AdoptedClass, AttachmentOrder, AttachmentPurchase, BoostStart, ClassChange, Profile, ProfileAnswer, ProfileClass, TuneOrder, TunePurchase, XpGain } from "@/engine/server/profile"
import { answerOf, jsonBody, type Answer } from "@/engine/server/answer"

/** The profile of an answer that went through; `null` for a request that cannot be true, `"locked"` while a level shuts it, `"empty"` for a slot without a class. */
const profileOf = ({ ok, status, body }: Answer): ProfileAnswer => {
  if (ok) return (body as Profile | null) ?? null
  if (status === 403) return "locked"
  if (status === 404) return "empty"

  return null
}

/**
 * Reads the profile and keeps it: `null` while it is not read, and for a
 * player not signed in or a server that cannot answer. `refresh` reads it
 * again; `reportXp` sends a cleared wave and keeps the standing it gives;
 * the class routes answer the profile they changed, kept when they do.
 */
export const useProfile = () => {
  const [profile, setProfile] = useState<Profile | null>(null)
  /** The last read failed: the next action of the player reads again. */
  const [failed, setFailed] = useState(false)
  /** True until the server answered once. */
  const [pending, setPending] = useState(true)
  const [busy, setBusy] = useState(false)
  const mounted = useRef(true)
  /** How far the server's clock is from the browser's, read from its Date header. */
  const clockOffset = useRef(0)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const read = useCallback(async () => {
    try {
      const response = await fetch("/api/profile")

      if (response.status === 401 || response.status === 503) {
        if (mounted.current) {
          setProfile(null)
          setFailed(false)
        }

        return null
      }
      if (!response.ok) throw new Error(`Status ${response.status}`)

      // The server's time, by its Date header: a browser's clock ahead would cut a boost short.
      const sent = Date.parse(response.headers.get("Date") ?? "")
      if (Number.isFinite(sent)) clockOffset.current = sent - Date.now()

      const read: Profile = await response.json()

      if (mounted.current) {
        setProfile(read)
        setFailed(false)
      }

      return read
    } catch (error) {
      console.error("Cannot read the profile", error)

      if (mounted.current) {
        setProfile(null)
        setFailed(true)
      }

      return null
    } finally {
      if (mounted.current) setPending(false)
    }
  }, [])

  useEffect(() => {
    void read()
  }, [read])

  const refresh = useCallback(() => read(), [read])
  /** The time on the server, from its last Date header; the browser's before it answered. */
  const clock = useCallback(() => Date.now() + clockOffset.current, [])

  /** Sends a cleared wave; `king` when it was the king's fall that ended the run, paid once by the server, which then counts the run. */
  const reportXp = useCallback(async (wave: number, difficulty: DifficultyId, kills: number, king?: { mode: PlayMode }): Promise<XpGain | null> => {
    try {
      const answer = await answerOf(
        await fetch("/api/profile/xp", jsonBody("POST", { wave, difficulty, kills, ...(king ? { king: true, mode: king.mode } : {}) })),
      )
      // A wave never reached gives nothing: the server alone knows them.
      if (!answer.ok) return null

      const gain = answer.body as XpGain | null
      if (gain?.standing && mounted.current) setProfile((held) => (held ? { ...held, standing: gain.standing } : held))
      return gain ?? null
    } catch (error) {
      console.error("Cannot report the wave", error)
      return null
    }
  }, [])

  /** Sends a change, and keeps the profile it answers. */
  const change = useCallback(async (route: string, body: object): Promise<ProfileAnswer> => {
    setBusy(true)

    try {
      const answer = profileOf(await answerOf(await fetch(route, jsonBody("POST", body))))

      if (typeof answer === "object" && answer && mounted.current) {
        setProfile(answer)
        setFailed(false)
      }

      return answer
    } catch (error) {
      console.error("Cannot change the profile", error)
      return null
    } finally {
      if (mounted.current) setBusy(false)
    }
  }, [])

  const changeClass = useCallback((sent: ClassChange) => change("/api/profile/classes", sent), [change])

  const chooseSlot = useCallback((slot: number) => change("/api/profile/class-slot", { slot }), [change])

  const goPrestigious = useCallback(() => change("/api/profile/prestige", {}), [change])

  /** Adopts the kit of a saved game as the first class; `false` once it was, as the server says with a 409. */
  const adoptClass = useCallback(async (adopted: AdoptedClass): Promise<ProfileAnswer | false> => {
    try {
      const answer = await answerOf(await fetch("/api/profile/adopt-class", jsonBody("POST", adopted)))

      if (answer.status === 409) return false

      const kept = profileOf(answer)
      if (typeof kept === "object" && kept && mounted.current) setProfile(kept)
      return kept
    } catch (error) {
      console.error("Cannot adopt the class", error)
      return null
    }
  }, [])

  const startBoost = useCallback(async (boost: BoostId): Promise<BoostStart> => {
    try {
      const answer = await answerOf(await fetch("/api/boosts/start", jsonBody("POST", { boost })))

      if (answer.status === 409) return answer.code === "running" ? "running" : "empty"
      if (!answer.ok) return "failed"

      const { running, stock } = answer.body as Pick<Profile["boosts"], "running" | "stock">

      if (mounted.current) setProfile((held) => (held ? { ...held, boosts: { stock, running } } : held))
      return "started"
    } catch (error) {
      console.error("Cannot start the boost", error)
      return "failed"
    }
  }, [])

  /** Buys one more level of a tune for a weapon of a class: what the server answered, the class kept when it was paid. */
  const buyTune = useCallback(async (order: TuneOrder): Promise<TunePurchase> => {
    try {
      const answer = await answerOf(await fetch("/api/shop/tunes", jsonBody("POST", order)))

      if (answer.status === 402) return "insufficient"
      if (answer.status === 403) return "locked"
      if (answer.status === 409) return answer.code === "maxed" ? "maxed" : "failed"
      if (answer.status === 404 || answer.status === 503) return "unknown-player"
      if (!answer.ok) return "failed"

      const paid = answer.body as {
        result?: string
        class?: ProfileClass | null
      }

      if (paid.result !== "paid") return "failed"

      if (mounted.current && paid.class) {
        const tuned = paid.class
        setProfile((held) => (held ? { ...held, classes: held.classes.map((at, index) => (index === order.slot - 1 ? tuned : at)) } : held))
      }

      return "paid"
    } catch (error) {
      console.error("Cannot buy the tune", error)
      return "failed"
    }
  }, [])

  /** Puts an attachment on a weapon of a class, or takes it off with `null`: the profile is answered, kept when it is. */
  const mountAttachment = useCallback((order: AttachmentOrder): Promise<ProfileAnswer> => change("/api/profile/attachments", order), [change])

  /** Buys an attachment for ROY, as the shop sells the rest: what the server answered, the player kept as the owner once paid. */
  const buyAttachment = useCallback(async (attachment: string): Promise<AttachmentPurchase> => {
    try {
      const answer = await answerOf(await fetch("/api/shop/attachments", jsonBody("POST", { attachment })))

      if (answer.status === 402) return "insufficient"
      if (answer.status === 404) return "unknown-player"
      if (answer.status === 409) return answer.code === "owned" ? "owned" : "failed"
      if (!answer.ok) return "failed"

      const paid = answer.body as {
        result?: string
        owned?: string[]
      }

      if (paid.result !== "paid") return "failed"

      if (mounted.current && Array.isArray(paid.owned)) {
        setProfile((held) => (held ? { ...held, attachments: { owned: paid.owned! } } : held))
      }

      return "paid"
    } catch (error) {
      console.error("Cannot buy the attachment", error)
      return "failed"
    }
  }, [])

  /** Puts a finish of shot on, or takes it off with `null`; `false` when it is not owned. The profile is read again. */
  const wearFinish = useCallback(async (finish: string | null): Promise<boolean> => {
    try {
      const response = await fetch("/api/profile/finish", jsonBody("POST", { finish }))

      if (response.status === 403) return false
      if (!response.ok) throw new Error(`Status ${response.status}`)

      await read()
      return true
    } catch (error) {
      console.error("Cannot wear the finish", error)
      return false
    }
  }, [read])

  return {
    profile,
    failed,
    pending,
    busy,
    refresh,
    clock,
    reportXp,
    changeClass,
    chooseSlot,
    goPrestigious,
    adoptClass,
    startBoost,
    buyTune,
    mountAttachment,
    buyAttachment,
    wearFinish,
  }
}
