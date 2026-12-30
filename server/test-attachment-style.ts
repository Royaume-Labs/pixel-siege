/*
 * The catalogue of the styles as the tool writes it, for the tests of the
 * server: the MP5 as the Blockbench agent redid it, with the attachments an
 * SMG takes, and a GLOCK 17 as its delivery was read. The places are the
 * real ones of the MP5; the server reads none of them, only what each
 * weapon holds.
 */
import type { AttachmentMount } from "@/game/weapons/attachments"

const placed = (mount: AttachmentMount) => ({
  at: [0, 0, 0],
  turn: [0, 0, 0, 1],
  on: mount === "magazine" ? "mag" : "weapon",
  mount,
})

const hidden = (...hides: string[]) => ({
  at: [0, 0, 0],
  on: "weapon" as const,
  hides,
})

const onMag = (...hides: string[]) => ({
  at: [0, 0.165625, 0.0375],
  on: "mag" as const,
  hides,
})

export const ATTACHMENT_STYLE = {
  palette: { steel: "#393b47" },
  weapons: {
    mp5: {
      parts: {
        muzzle: placed("muzzle"),
        sights: placed("sight"),
        barrel: placed("barrel"),
        magazine: placed("magazine"),
        stock: placed("stock"),
        trigger: placed("fire"),
      },
      attachments: {
        suppressor: hidden("muzzle"),
        compensator: hidden("muzzle"),
        "red-dot-sight": hidden("sights"),
        "scope-x2": hidden("sights"),
        "short-barrel": hidden("barrel"),
        "extended-magazine": onMag("magazine"),
        "drum-magazine": onMag("magazine"),
        "vertical-grip": hidden(),
        laser: hidden(),
        "tactical-light": hidden(),
        "burst-selector": hidden("trigger"),
        "match-trigger": hidden("trigger"),
        "folding-stock": hidden("stock"),
      },
    },
    glock17: {
      parts: { muzzle: placed("muzzle"), sights: placed("sight"), magazine: placed("magazine"), trigger: placed("fire") },
      attachments: {
        suppressor: hidden("muzzle"),
        compensator: hidden("muzzle"),
        "red-dot-sight": hidden("sights"),
        "extended-magazine": {
          at: [0, 0.1, 0],
          on: "mag",
          hides: ["magazine"],
        },
        laser: hidden(),
        "tactical-light": hidden(),
        "trigger-job": hidden("trigger"),
        "match-trigger": hidden("trigger"),
      },
    },
  },
}
