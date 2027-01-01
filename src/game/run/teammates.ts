import type { Game } from "@/game/core/game"
import { seatOf } from "@/game/net/seats"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { weaponOf } from "@/game/data/weapons"
import type { Player } from "@/game/entities/player/player"
import { reloadSteps } from "@/game/render/arm-clips"
import { hasPage } from "@/game/render/page"
import { PlayerTag, TAG_HEIGHT } from "@/game/render/player-tag"
import { SoldierView } from "@/game/render/soldier-view"

/** The players of the other machines, as this one draws them. */
export class Teammates {
  readonly #game: Game
  readonly #views = new Map<Player, SoldierView>()
  readonly #tags = new Map<Player, PlayerTag>()
  /** Shots and reloads already shown of each of them. */
  readonly #handled = new WeakMap<
    Player,
    {
      shots: number
      reloads: number
    }
  >()

  constructor(game: Game) {
    this.#game = game
  }

  /** The players of the other machines as this one draws them, with their characters. */
  get views() {
    return this.#views
  }

  /** Characters of the players on the other machines. */
  update(dt: number) {
    const others = this.#game.link?.others ?? []

    for (const [other, view] of this.#views) {
      if (others.includes(other)) continue

      view.dispose()
      this.#views.delete(other)
      this.#tags.get(other)?.dispose()
      this.#tags.delete(other)
    }

    if (!this.#game.modelFactory || !this.#game.sceneManager) return

    for (const other of others) {
      let view = this.#views.get(other)

      if (!view) {
        view = new SoldierView({ modelFactory: this.#game.modelFactory, look: other.look, remote: true })
        this.#game.sceneManager.add(view.group)
        void view.load().catch((error: unknown) => {
          this.#game.views.characterLoadError = error
        })
        this.#views.set(other, view)
      }
      // A player's number is their seat plus one: the tag names them by it, the session knows their skins by the seat.
      const seat = seatOf(other.id)
      view.skins = this.#game.session?.skinsOf(seat) ?? {}
      this.#showHandling(view, other)
      view.update(dt, other)
      // A fallen player stays on the ground until they spectate.
      view.group.visible = other.alive || !other.out
      this.#tag(view, other)
    }
  }

  /** Who a teammate is and how they are doing, over their head. */
  #tag(view: SoldierView, other: Player) {
    if (!hasPage()) return

    let tag = this.#tags.get(other)

    if (!tag) {
      // The number over their head is the player's: their seat plus one.
      tag = new PlayerTag(`JOUEUR ${other.id}`)
      this.#tags.set(other, tag)
      view.group.add(tag.sprite)
    }

    tag.update(other.alive ? other.hp / other.maxHp : 0)
    // The tag follows the body as it is drawn, gliding between two snapshots.
    const at = view.thirdPerson?.root.position ?? other.position
    tag.sprite.position.set(at.x, at.y + TAG_HEIGHT, at.z)
  }

  /** A teammate shoots, strikes and reloads where the others can see it. */
  #showHandling(view: SoldierView, other: Player) {
    const { shots, reloads, reloadSeconds } = other.handling
    const seen = this.#handled.get(other)
    const id = other.weaponry.current?.id
    // Nothing of what happened before they were first seen.
    if (!seen || !id) {
      this.#handled.set(other, seen ?? { shots, reloads })
      return
    }

    if (reloads > seen.reloads) {
      view.arms.act(reloadSteps(reloadSeconds, null))
    } else if (shots > seen.shots) {
      const arm = KINGDOM_ARMS[id]

      if (weaponOf(id)?.melee) {
        view.arms.swing("stab")
      } else {
        view.arms.shoot(!!arm?.shells)
      }
    }

    seen.shots = shots
    seen.reloads = reloads
  }

  hide() {
    for (const view of this.#views.values()) view.group.visible = false
  }

  clear() {
    for (const view of this.#views.values()) view.dispose()

    this.#views.clear()

    for (const tag of this.#tags.values()) tag.dispose()

    this.#tags.clear()
  }
}
