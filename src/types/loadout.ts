/** Where an attachment goes on a weapon, as the owner lists their categories; the order is the owner's. */
export type AttachmentMount = "sight" | "muzzle" | "barrel" | "underbarrel" | "magazine" | "rear-grip" | "stock" | "side" | "fire" | "comb" | "buttplate"

/** What a weapon is for the attachments made for its kind. */
export type WeaponFamily = "handgun" | "smg" | "rifle" | "shotgun" | "sniper" | "machine-gun" | "launcher" | "melee" | "special"

/** A characteristic of a weapon the workbench raises a level at a time. */
export type TuneStat = "damage" | "accuracy" | "magazine" | "rate" | "reload" | "crit" | "pierce"

/** Levels on characteristics; under zero a loss. */
export type Tunes = Readonly<Partial<Record<TuneStat, number>>>

/** What a fire mod changes on the trigger and the recoil of a weapon. */
export interface FireMod {
  /** The trigger the weapon fires with while the mod is mounted, in place of its own. */
  trigger?:
    | {
        type: "burst"
        count: number
        reset: number
      }
    | { type: "automatic" }
  /** Share of the recoil taken off, or added, on every shot. */
  recoil?: number
  /** The trigger of a match: a shot `after` seconds or more since the last recoils by `rested`, a shot within by `chained`. */
  match?: {
    after: number
    rested: number
    chained: number
  }
}

/** An attachment of the game: where it goes, what it is made for, what it changes, and what opens it. */
export interface Attachment {
  id: string
  name: string
  mount: AttachmentMount
  /** One sentence on what it is. */
  line: string
  /** The kinds of weapon it is made for; a weapon's delivery says which it holds among them. */
  fits: readonly WeaponFamily[]
  /** What it changes on the weapon, in levels of the workbench: above 0 a gain, under it a loss. */
  effects: Tunes
  /** The trigger and the recoil it changes, for a fire mod. */
  fire?: FireMod
  /** What opens it: the level of the player, or the ROY it costs, once for every weapon it is made for. */
  unlock: { level: number } | { price: number }
}

/** Where an attachment made for a weapon stands on it, in the frame of the bone it follows. */
export interface AttachmentPlacement {
  at: readonly [number, number, number]
  /** A turn about its place, as a quaternion `[x, y, z, w]`. */
  turn?: readonly [number, number, number, number]
  on: "weapon" | "mag"
  /** The parts of the base the attachment hides. */
  hides: readonly string[]
  /** For a barrel: where the piece on the muzzle then stands. */
  muzzle?: { at: readonly [number, number, number] }
}

/** What is mounted on a weapon, by mount: at most one attachment a mount. */
export type AttachmentLoadout = Readonly<Partial<Record<AttachmentMount, string>>>
