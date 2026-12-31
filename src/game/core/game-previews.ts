/*
 * The soldiers the menus show, drawn by the models of the game on canvases
 * of the interface: the arms in first person, the soldier of the wardrobe,
 * the one of the home. A game without models shows none.
 */
import type { SkinLoadout } from "@/game/data/skins"
import type { Game } from "@/game/core/game"
import { createHandsPreview as arms } from "@/game/render/hands-preview"
import { createHeroPreview as hero } from "@/game/render/hero-preview"
import { createWardrobePreview as wardrobe } from "@/game/render/wardrobe-preview"

/** The arms in first person on `canvas`, dressed as the player's soldier. */
export const createHandsPreview = (game: Game, canvas: HTMLCanvasElement) => {
  if (!game.modelFactory) throw new Error("No models to show")

  return arms(canvas, game.modelFactory, game.look)
}

/** The soldier of the wardrobe on `canvas`, to be turned and pictured. */
export const createWardrobePreview = (game: Game, canvas: HTMLCanvasElement) => {
  return game.modelFactory
    ? wardrobe(canvas, game.modelFactory)
    : Promise.reject(new Error("No models to show"))
}

/** The soldier of the home on `canvas`, with the skins of the weapons given. */
export const createHeroPreview = (game: Game, canvas: HTMLCanvasElement, skins: SkinLoadout = {}) => {
  return game.modelFactory
    ? hero(canvas, game.modelFactory, skins)
    : Promise.reject(new Error("No models to show"))
}
