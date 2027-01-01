/*
 * The map as the game's `World` takes one (`WorldGeneratorLike`): colliders,
 * ground and spawn. In the game, wrap each box in `new Collider(box)`.
 */
import { buildColliders, type ColliderBox } from "@/game/world/royaume/colliders"
import { MAP_ID, MAP_VERSION, PLAY, SPAWN } from "@/game/world/royaume/config"
import { Fixtures } from "@/game/world/royaume/fixtures"
import { heightAt } from "@/game/world/royaume/grid"

export class OperationRoyaumeMap {
  readonly id = MAP_ID
  readonly version = MAP_VERSION
  /** The doors, gates and panes: their `boxes` come beside the colliders, and change. */
  readonly fixtures = new Fixtures()
  #colliders: ColliderBox[] | null = null

  generate(seed: unknown) {
    this.#colliders ??= buildColliders()

    return {
      seedStr: String(seed || "ROYAUME"),
      colliders: this.#colliders,
      spawn: SPAWN,
      terrain: { halfExtent: PLAY, heightAt },
    }
  }
}
