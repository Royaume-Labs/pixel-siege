import { describe, expect, it } from "vitest"
import type { LiveRun } from "@/engine/port"
import { runLiveOf } from "@/app/providers/live-run"

const profile = { name: "Joueur essai", standing: { level: 27, prestige: 1, into: 1240, needed: 2600, ready: false } }

describe("the run the game holds", () => {
  it("is read as a run left where it was, from its first wave and before any save", () => {
    const live: LiveRun = {
      wave: 3,
      waveCount: 500,
      score: 1240,
      kills: 41,
      difficulty: "nightmare",
      startedAt: 5000,
      players: [
        { seat: 0, name: null },
        { seat: 1, name: "Météore" },
      ],
    }

    expect(runLiveOf(live, "", profile)).toEqual({
      id: "",
      mode: "Opération Royaume",
      difficulty: "nightmare",
      wave: 3,
      waveCount: 500,
      score: 1240,
      kills: 41,
      startedAt: 5000,
      // A player the sign-in does not name is a blank; the local seat is the host.
      players: [
        { name: "", level: 27, host: true },
        { name: "Météore", level: 27, host: false },
      ],
    })

    // Before the first wave the game publishes no run: the difficulty it holds is the normal one's word only.
    expect(runLiveOf({ ...live, wave: 0, difficulty: "sideways" }, "stub-game-1", profile)).toMatchObject({ id: "stub-game-1", wave: 0, difficulty: "normal" })
  })
})
