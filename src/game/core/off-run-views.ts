/*
 * What the game shows outside a run, and where its voices come from: the
 * game is created once and keeps these whatever the profile becomes.
 */
import type { VoiceScene } from "@/shared/types/voice"
import { createHandsPreview } from "@/game/render/hands-preview"
import { createHeroPreview } from "@/game/render/hero-preview"
import { createWardrobePreview } from "@/game/render/wardrobe-preview"
import type { SkinLoadout } from "@/game/data/skins"
import type { Game } from "@/game/core/game"

const NO_MODELS = "No models to show"

/** The hands of the player's soldier on a canvas of the interface. */
export const handsPreview = (game: Game, canvas: HTMLCanvasElement) => {
  if (!game.modelFactory) throw new Error(NO_MODELS)

  return createHandsPreview(canvas, game.modelFactory, game.look)
}

/** A piece of the wardrobe to try on; `null` when its canvas left the page. */
export const wardrobePreview = (game: Game, canvas: HTMLCanvasElement | null) =>
  game.modelFactory
    ? createWardrobePreview(canvas, game.modelFactory)
    : Promise.reject(new Error(NO_MODELS))

/** The whole soldier, with the skins given; `null` when its canvas left the page. */
export const heroPreview = (game: Game, canvas: HTMLCanvasElement | null, skins: SkinLoadout = {}) =>
  game.modelFactory
    ? createHeroPreview(canvas, game.modelFactory, skins)
    : Promise.reject(new Error(NO_MODELS))

/** Where the local player hears from, and where the others speak from. */
export function voiceSceneOf(game: Game): VoiceScene {
  const { player, link } = game

  if (!player || !link) {
    return {
      listener: null,
      speakers: [],
    }
  }

  return {
    listener: { ...player.position, yaw: player.yaw },
    // A remote player is numbered after its place in the session, from 1.
    speakers: link.others.map((other) => ({ id: other.id - 1, ...other.position })),
  }
}
