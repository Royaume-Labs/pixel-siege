import type { Settings } from "@/shared/types/settings"
import type { HudUpdate } from "@/shared/types/hud"
import type { Game } from "@/game/core/game"
import type { DifficultyDefinition } from "@/game/data/difficulties"
import type { ModelShowcase } from "@/game/render/model-showcase"
import type { Profile } from "@/ui/components/top-nav"
import type { BestiaryEntry } from "@/ui/screens/bestiary-types"
import type { BoostsScreenProps } from "@/ui/screens/boosts-screen"
import type { HudSnapshot } from "@/ui/screens/hud-types"
import { PauseScreen } from "@/ui/screens/pause-screen"
import type { TrophiesScreenProps } from "@/ui/screens/trophies-screen"

export interface RunPauseProps {
  game: Game
  /** What the game last published of the run, read by the inventory. */
  snapshot: HudSnapshot | null
  live: HudUpdate | null
  /** The run is a session's: it goes on while the pause stands, and leaving leaves it. */
  inSession: boolean
  /** Level of the player, which opens the tunes of the inventory. */
  level: number | undefined
  createShowcase?: (canvas: HTMLCanvasElement) => Promise<ModelShowcase>
  trophies: TrophiesScreenProps["weapons"]
  settings: Settings
  onSettingsChange: (settings: Settings) => void
  profile: Profile | undefined
  boosts?: BoostsScreenProps["boosts"]
  bestiary: readonly BestiaryEntry[]
  focusZombie: string | undefined
  resume: () => void
  leave: () => void
  /** The difficulty the run may be raised to, the next one the level of the player opens; absent on the last one. */
  raise?: DifficultyDefinition
  onRaiseDifficulty: () => void
}

/**
 * The pause of a run. Leaving keeps the run saved where it stands, and leaves
 * the session with it; the view changes and the run goes on; the difficulty
 * rises, one step, and never comes down.
 */
export const RunPause =
  ({ game, snapshot, live, inSession, level, createShowcase, trophies, settings, onSettingsChange, profile, boosts, bestiary, focusZombie, resume, leave, raise, onRaiseDifficulty }: RunPauseProps) => (
    <PauseScreen
      bestiary={bestiary}
      focusZombie={focusZombie}
      // By slot: the inventory shows the key of the weapon in hand.
      weapons={
        snapshot?.weapons ?? {
          activeSlot: 0,
          items: [],
        }
      }
      run={snapshot?.run}
      mods={live?.run?.mods ?? []}
      supplies={snapshot?.supplies}
      level={level}
      createShowcase={createShowcase}
      trophies={trophies}
      settings={settings}
      onSettingsChange={onSettingsChange}
      profile={profile}
      boosts={boosts}
      onResume={resume}
      multiplayer={inSession}
      raise={raise}
      onRaiseDifficulty={onRaiseDifficulty}
      onQuit={() => {
        game.flushCheckpoint()
        game.abandonRun()
        if (inSession) leave()
      }}
      onChangeView={() => {
        game.toggleView()
        resume()
      }}
    />
  )
