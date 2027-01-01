/* What a link may touch of the run it is wired into. */
import type { EventBus } from "@/game/core/event-bus"
import type { Player } from "@/game/entities/player/player"
import type { Session } from "@/game/net/session"
import type { WeaponRegistry } from "@/game/weapons/weapon-registry"
import type { World } from "@/game/world/world"
import type { EnemySystem } from "@/game/systems/enemies/enemy-system"
import type { GroundWeaponSystem } from "@/game/systems/ground-weapon-system"
import type { Checkpoint, Parked, Rejoin } from "@/game/systems/multiplayer/checkpoint"
import type { Point, SceneAction } from "@/game/systems/multiplayer/messages"
import type { DropSystem } from "@/game/systems/drop/drop-system"
import type { ProjectileInput } from "@/game/systems/combat/projectile-system"
import type { LootSystem } from "@/game/systems/progression/loot-system"
import type { ProgressionSystem } from "@/game/systems/progression/progression-system"

export interface LinkContext {
  session: Session
  events: EventBus
  player: Player
  world: World
  weapons: WeaponRegistry
  enemies: () => EnemySystem
  progression: () => ProgressionSystem
  loot: () => LootSystem
  ground: () => GroundWeaponSystem | null
  /** Draw the shot another player fired. */
  gunfire(shot: Extract<SceneAction, { type: "gunfire" }>): void
  /** Show a round another player sent flying, without its damage. */
  ghostRound(round: ProjectileInput): void
  /** Another player's blast went off here. */
  /** Show an explosion another machine set off. */
  boom(x: number, y: number, z: number, radius: number): void
  /** What is kept for the player who takes seat `id`. */
  rejoin(id: number): Rejoin | null
  /** Take back what was kept: kit and place. */
  restore(saved: Rejoin): void
  /** Player `id` left: keep what they had. */
  park(id: number, parked: Parked): void
  /** The whole run as it stands, `null` before its first wave. */
  checkpoint(others: [number, Parked][]): Checkpoint | null
  /** The arrival under way or done; `null` in a run without one. */
  drop?(): DropSystem | null
  /** A player asks to stand, jump or skip. */
  dropAction?(from: number, action: "stand" | "jump" | "skip"): void
  /** The door or the lever within the reach of a player of the session: only the host decides of it. */
  use?(who: Player): void
  /** The state of the doors, gates and panes as the host keeps it with the run. */
  fixturesState?(): string
  /** The state the host published, replayed as it changes. */
  replay?(state: unknown): void
  /** The seconds before a player outside the gate is set inside, as the host counts them; `-1` while none runs. */
  gateSeconds?(): number
  /** What the host said of them, on a guest. */
  gateSecondsOf?(seconds: number): void
  /** The run is over for everyone. */
  end(): void
}

/** The part a session plays in a run, on the host or on a guest. */
export interface Link {
  readonly role: "host" | "guest"
  /** The players on the other machines. */
  readonly others: readonly Player[]
  update(dt: number): void
  /** Send the server the state of the run; the host alone holds it. */
  checkpoint?(): void
  /** A guest asks the host for a part of the arrival. */
  ask?(action: "stand" | "jump" | "skip"): void
  /** A guest asks the host for the door or the lever within their reach. */
  use?(): void
  /** A scenery change made by the local player. */
  act(action: SceneAction): void
  /** The local player opens or leaves their pause menu. */
  setPaused(paused: boolean): void
  /** Everybody plays behind their pause menu, or leaves it: nothing moves. */
  frozen(): boolean
  /** Vote for an offered mod, for the whole squad. */
  vote(mod: string): void
  /** Call the next wave from the beacon at `at`; the host alone decides of it. */
  call(at: Point): void
  /** The host sets the player of seat `id` down at `at`, as one who takes their seat again is. */
  setDown?(
    id: number,
    at: Readonly<{
      x: number
      z: number
    }>,
  ): void
  dispose(): void
}
