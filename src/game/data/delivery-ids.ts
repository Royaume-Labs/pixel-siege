/*
 * The ids the deliveries give in French, and the ids of the game since. The
 * tools read a delivery through them, and the store renames what a database
 * born before holds. The French is the deliveries' alone, kept to these keys:
 * the names the player reads are theirs, in French, elsewhere.
 */
import { deepFreeze } from "@/shared/utils/deep-freeze"

/** A weapon the deliveries name in French, by the id of its files, and the model of the game. */
export const WEAPON_MODELS: Readonly<Record<string, string>> = deepFreeze({ arbalete: "crossbow", impulsion: "impulse", couteau: "knife", hache: "axe" })

/** The model of the game for the id of a delivery; itself when the delivery names it in English. */
export const modelOf = (delivered: string): string => WEAPON_MODELS[delivered] ?? delivered

/** The file of a delivery that carries a model of the game. */
export const deliveredModel = (model: string): string => Object.keys(WEAPON_MODELS).find((delivered) => WEAPON_MODELS[delivered] === model) ?? model

/** A skin of the skins delivery, by the id it gives it, and the id of the game. */
export const SKIN_IDS: Readonly<Record<string, string>> = deepFreeze({
  "acier-bleu": "blue-steel",
  "acier-givre": "frosted-steel",
  arctique: "arctic",
  basilic: "basilisk",
  biochimie: "biochemistry",
  "bois-brut": "raw-wood",
  "braise-sombre": "dark-ember",
  braquage: "heist",
  brule: "burnt",
  "camo-nuit": "night-camo",
  "camo-urbain": "urban-camo",
  "canard-de-bataille": "battle-duck",
  "carbone-forge": "carbon-forge",
  chantier: "construction-site",
  "chene-royal": "royal-oak",
  classique: "classic",
  "colosse-royal": "royal-colossus",
  "couronne-dor": "golden-crown",
  "couronne-sanglante": "bloody-crown",
  "cuivre-use": "worn-copper",
  "dague-du-roi": "kings-dagger",
  "damas-royal": "royal-damascus",
  "desert-classique": "desert-classic",
  diamant: "diamond",
  "dragon-de-glace": "ice-dragon",
  "drake-rouge": "red-drake",
  "eclat-saphir": "sapphire-gleam",
  emeraude: "emerald",
  "energie-verte": "green-energy",
  enfer: "hell",
  "fer-ancien": "ancient-iron",
  "foret-ancienne": "ancient-forest",
  "foret-pixel": "pixel-forest",
  forteresse: "fortress",
  "garde-royale": "royal-guard",
  "gardien-du-royaume": "kingdom-guardian",
  "givre-celeste": "celestial-frost",
  "givre-polaire": "polar-frost",
  "guerre-urbaine": "urban-warfare",
  "hiver-royal": "royal-winter",
  "industrie-royale": "royal-industry",
  jugement: "judgment",
  "lame-de-braise": "ember-blade",
  "lame-du-roi": "kings-blade",
  "lame-spectrale": "spectral-blade",
  licorne: "unicorn",
  "loup-hivernal": "winter-wolf",
  "marais-putride": "putrid-marsh",
  "marbre-royal": "royal-marble",
  "maree-noire": "black-tide",
  militaire: "military",
  "neon-chat": "neon-cat",
  "neon-urbain": "urban-neon",
  noel: "christmas",
  "nuit-ecarlate": "scarlet-night",
  obsidienne: "obsidian",
  "oeil-du-roi": "kings-eye",
  "ombre-carmine": "carmine-shadow",
  "or-massif": "solid-gold",
  orage: "storm",
  "ornement-royal": "royal-ornament",
  osseux: "bony",
  phenix: "phoenix",
  "relique-royale": "royal-relic",
  requin: "shark",
  "roi-de-coeur": "king-of-hearts",
  "roi-debene": "ebony-king",
  "ronce-sauvage": "wild-bramble",
  rubis: "ruby",
  "ruines-anciennes": "ancient-ruins",
  "sable-ardent": "blazing-sand",
  "sang-royal": "royal-blood",
  scintillant: "glittering",
  "spectre-royal": "royal-specter",
  survivant: "survivor",
  "tempete-hivernale": "winter-storm",
  "tempete-violette": "violet-storm",
  "tireur-delite": "elite-shooter",
  toxicite: "toxicity",
  toxique: "toxic",
  "urbain-numerique": "urban-digital",
  "use-de-guerre": "war-worn",
  "void-nebuleuse": "void-nebula",
  volcanique: "volcanic",
})

/**
 * The id of the game for the id of a skin of the delivery: the table is keyed
 * as the game wrote the French, with dashes; an id already in English keeps
 * its own, its underscores as dashes.
 */
export const skinId = (delivered: string): string => SKIN_IDS[delivered.replaceAll("_", "-")] ?? delivered.replaceAll("_", "-")

/** The weapon the game called by a French name, and its name since. */
export const WEAPON_IDS: Readonly<Record<string, string>> = deepFreeze({ hache: "battle-axe" })

/** A slot of the wardrobe delivery, by the name it gives it, and the id of the game. */
export const SLOT_IDS: Readonly<Record<string, string>> = deepFreeze({
  casque: "helmet",
  visage: "face",
  haut: "top",
  pantalon: "pants",
  gants: "gloves",
  bottes: "boots",
  dos: "back",
  ecusson: "patch",
})

/** A collection of the wardrobe delivery, by the id it gives it: its id is the name of its model. `giletsjaunes` is the one the game made itself under a French name. */
export const COLLECTION_IDS: Readonly<Record<string, string>> = deepFreeze({
  royaume: "kingdom",
  gendarmerie: "gendarmerie",
  bots: "bots",
  chevaliers: "knights",
  romains: "romans",
  samourais: "samurai",
  pirates: "pirates",
  alchimistes: "alchemists",
  mecaniciens: "mechanics",
  explorateurs: "explorers",
  survivants: "survivors",
  cultes: "cults",
  gardiens: "guardians",
  elementaires: "elementals",
  esprits: "spirits",
  steampunk: "steampunk",
  cyberpunk: "cyberpunk",
  biomecaniques: "biomechanics",
  saisonniers: "seasonal",
  rainette: "rainette",
  giletsjaunes: "yellow-vests",
})

/** The crates of the shop, by the id the game gave up and the one it bears: the chest of the kingdom. */
export const CRATE_IDS: Readonly<Record<string, string>> = deepFreeze({ royaume: "kingdom" })

/** The initials a piece of the wardrobe delivery stands under, and the collection of the game. */
export const PIECE_PREFIX_IDS: Readonly<Record<string, string>> = deepFreeze({
  gn: "gendarmerie",
  bot: "bots",
  ch: "knights",
  ro: "romans",
  sa: "samurai",
  pi: "pirates",
  al: "alchemists",
  me: "mechanics",
  ex: "explorers",
  su: "survivors",
  cu: "cults",
  ga: "guardians",
  el: "elementals",
  es: "spirits",
  st: "steampunk",
  cy: "cyberpunk",
  bm: "biomechanics",
  sn: "seasonal",
  rn: "rainette",
  gj: "yellow_vests",
})

/** A piece of the wardrobe delivery: `[initials_]slot_number`. */
const DELIVERED_PIECE = new RegExp(`^((?:${Object.keys(PIECE_PREFIX_IDS).join("|")})_)?(${Object.keys(SLOT_IDS).join("|")})(_\\d+)$`)

/** Whether a piece is named as the delivery names one. */
export const isDeliveredPiece = (piece: string): boolean => DELIVERED_PIECE.test(piece)

/**
 * The id of the game for a piece of the delivery: its slot in English, under
 * its collection when it has one; anything else stays as it is.
 */
export const pieceId = (piece: string): string => {
  const match = piece.match(DELIVERED_PIECE)

  if (!match) return piece

  return `${match[1] ? `${PIECE_PREFIX_IDS[match[1].slice(0, -1)]}_` : ""}${SLOT_IDS[match[2]!]}${match[3]}`
}
