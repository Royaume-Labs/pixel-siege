import { WAVES } from "@/game/data/waves"
import type { GameMap, GameMode, ModeId, PlayWith } from "@/types/modes"

/**
 * The modes of the game, as the owner describes them. Only Opération Royaume
 * is played today: its wave count is the game's. Assaut rapide and Joueur
 * contre joueur are the interface's own, with their maps, drawn as they are
 * under `public/assets/maps/`: the game holds one map, `operation-royaume`.
 */
export const MODES: Readonly<Record<ModeId, GameMode>> = {
  kingdom: {
    id: "kingdom",
    name: "Opération Royaume",
    line: "Le royaume, vague après vague : cinq cents à tenir.",
    text: "Un kilomètre de terrain jouable, cinq cents vagues, un roi à abattre. Seul ou à plusieurs.",
    waves: WAVES.total,
    maps: [{ id: "operation-royaume", name: "Le Royaume", playable: "1 km × 1 km", theme: "Le royaume", environment: ["Un kilomètre de terrain jouable"] }],
    drawn: false,
    solo: true,
    multiplayer: true,
    players: "1 à 12",
  },
  rapid: {
    id: "rapid",
    name: "Assaut rapide",
    line: "Trente vagues dans un temple : vite, et jusqu'au bout.",
    text: "Le Temple Zeta, cinq cents mètres sur cinq cents, trente vagues au plus. Un assaut court et serré, à plusieurs seulement.",
    waves: 30,
    maps: [
      {
        id: "temple-zeta",
        name: "Temple Zeta",
        playable: "500 m × 500 m",
        theme: "Archéologique et futuriste",
        environment: ["Temple ancien", "Base militaire", "Ruines", "Artefacts technologiques"],
      },
    ],
    drawn: false,
    solo: false,
    multiplayer: true,
    players: "2 à 12",
  },
  duel: {
    id: "duel",
    name: "Joueur contre joueur",
    line: "Escouade contre escouade, sur une carte tirée au sort.",
    text: "Trois cartes de cinq cents mètres sur cinq cents, tirées au sort au lancement de la partie : un observatoire extraterrestre, une cité engloutie, une planète alien.",
    waves: null,
    maps: [
      {
        id: "operation-eclipse",
        name: "Opération Eclipse",
        playable: "500 m × 500 m",
        theme: "Observatoire extraterrestre",
        environment: ["Structures colossales", "Anneaux", "Îles flottantes", "Phénomènes célestes"],
      },
      {
        id: "operation-atlantis",
        name: "Opération Atlantis",
        playable: "500 m × 500 m",
        theme: "Cité engloutie, antique et futuriste",
        environment: ["Océan", "Ruines géantes", "Statues colossales", "Dôme", "Fosses marines"],
      },
      {
        id: "operation-voidcore",
        name: "Opération Voidcore",
        playable: "500 m × 500 m",
        theme: "Planète extraterrestre, biome alien",
        environment: ["Faune et flore aliens", "Arches naturelles", "Rivières luminescentes", "Cratères", "Planètes en collision"],
      },
    ],
    drawn: true,
    solo: false,
    multiplayer: true,
    players: "2 à 12",
  },
}

export const MODE_LIST: readonly GameMode[] = Object.values(MODES)

/** The modes a way of playing offers, in the order of the catalogue. */
export const modesFor = (with_: PlayWith): readonly GameMode[] => MODE_LIST.filter((mode) => mode[with_])

/** The mode an id names, the kingdom for one the catalogue does not know. */
export const modeOf = (id: string): GameMode => MODE_LIST.find((mode) => mode.id === id) ?? MODES.kingdom

/** The one map of a mode, or `null` when it draws among several. */
export const mapOf = (mode: GameMode): GameMap | null => (mode.maps.length === 1 ? (mode.maps[0] ?? null) : null)

/** The picture of a map, for the selectors of modes: `previews/<map>.webp`, 1920 by 1080. */
export const previewOf = (map: GameMap) => `/assets/maps/previews/${map.id}.webp`

/** The six faces of the sky of a map, in the order of the game: front, right, back, left, top, bottom. */
export const facesOf = (map: GameMap): readonly string[] => [0, 1, 2, 3, 4, 5].map((face) => `/assets/maps/panoramas/${map.id}/panorama_${face}.webp`)
