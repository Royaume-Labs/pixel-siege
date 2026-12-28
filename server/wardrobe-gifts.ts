/*
 * The skins the owner gives: a bot of the kingdom to whoever runs it. Written
 * down at each start of the shop, so a restart never loses one not taken yet.
 */

/** A gift: the outfit, as `collection:number`, to the Discord account of that id. */
export interface Given {
  discord: string
  outfit: string
}

export const GIVEN: readonly Given[] = [
  { discord: "233351173665456129", outfit: "bots:2" },
  { discord: "161097653214511104", outfit: "bots:1" },
  { discord: "504392983244832780", outfit: "bots:4" },
  { discord: "965544860528562216", outfit: "bots:3" },
]
