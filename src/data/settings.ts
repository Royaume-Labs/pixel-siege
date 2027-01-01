import { DEFAULT_SETTINGS as GAME_DEFAULTS, SETTING_RANGES, type SettingRange } from "@/shared/constants/settings"
import type {
  ChoiceSetting,
  KeysSetting,
  RangeSetting,
  ResetSetting,
  Setting,
  SettingCategory,
  SettingOption,
  Settings,
  SettingValue,
  ToggleSetting,
  ValuedSetting,
} from "@/types/settings"

/** What a setting says besides its name: its hint alone, or nothing. */
type More = string | { hint?: string }

const said = (more: More) => (typeof more === "string" ? { hint: more } : more)

const toggle = (id: string, label: string, def: boolean, more: More = {}): ToggleSetting => ({ kind: "toggle", id, label, default: def, ...said(more) })
const range = (
  id: string,
  label: string,
  def: number,
  min: number,
  max: number,
  step: number,
  format: (value: number) => string,
  more: More = {},
): RangeSetting => ({ kind: "range", id, label, default: def, min, max, step, format, ...said(more) })
const choice = (id: string, label: string, def: string, options: readonly SettingOption[], more: More = {}): ChoiceSetting => ({
  kind: "choice",
  id,
  label,
  default: def,
  options,
  ...said(more),
})
const keys = (id: string, label: string, def: readonly string[], more: More = {}): KeysSetting => ({ kind: "keys", id, label, default: def, ...said(more) })
const reset = (id: string, label: string, hint: string): ResetSetting => ({ kind: "reset", id, label, action: "progress", hint })

/** A range on a setting the game holds too: what it holds by default, and the bounds of its slider, are the game's. */
const within =
  (bounds: SettingRange, format: (value: number) => string) =>
  (id: string, label: string, value: number, more: More = {}): RangeSetting =>
    range(id, label, value, bounds.min, bounds.max, bounds.step, format, more)

/** How the catalogue says the voice chat of the game: off, or on the mode the game holds. */
const voiceChat = () => {
  if (!GAME_DEFAULTS.voice.enabled) return "off"
  return GAME_DEFAULTS.voice.mode === "push-to-talk" ? "push" : "open"
}

const percent = (value: number) => `${value} %`
const degrees = (value: number) => `${value}°`
const millis = (value: number) => `${value} ms`
/** A multiplier as a French line writes it: two decimals at most, a comma. */
const multiplier = (value: number) => value.toLocaleString("fr-FR", { maximumFractionDigits: 2 })

const option = (value: string, label: string, swatch?: string): SettingOption => (swatch ? { value, label, swatch } : { value, label })

/** Every setting of the game, by category then by part: a row added here shows in the page of the settings. */
export const SETTINGS_CATEGORIES: readonly SettingCategory[] = [
  {
    id: "graphics",
    label: "Graphismes",
    icon: "display",
    description: "Ce que le royaume montre et comment : l'image, ses effets, et ce qu'il renvoie au joueur.",
    sections: [
      {
        title: "Écran",
        settings: [
          choice(
            "graphics.preset",
            "Qualité graphique",
            "high",
            [option("custom", "Personnalisée"), option("low", "Basse"), option("medium", "Moyenne"), option("high", "Élevée")],
            "Un préréglage règle d'un coup les lignes du rendu ; touchez à l'une d'elles et il passe en personnalisé.",
          ),
          toggle(
            "display.fullscreen",
            "Plein écran",
            GAME_DEFAULTS.display.fullscreen,
            "Toute la surface de l'écran, sans les barres du navigateur. La touche Échap ou F11 en fait autant pour en sortir.",
          ),
          range(
            "display.renderScale",
            "Échelle de rendu",
            100,
            50,
            200,
            5,
            percent,
            "La scène est calculée à cette taille puis agrandie : plus bas, plus fluide — utile sur un petit écran ou une vieille carte graphique.",
          ),
          range("display.brightness", "Luminosité", 100, 50, 150, 5, percent),
          choice(
            "display.fpsCap",
            "Limite d'images par seconde",
            String(GAME_DEFAULTS.display.maxFps),
            [option("30", "30"), option("60", "60"), option("120", "120"), option("144", "144"), option("240", "240"), option("0", "Illimitée")],
            "Au-delà de ce que l'écran affiche, ce sont des images calculées pour rien.",
          ),
        ],
      },
      {
        title: "Rendu",
        settings: [
          choice(
            "render.textures",
            "Qualité des textures",
            GAME_DEFAULTS.display.quality,
            [option("auto", "Automatique"), option("low", "Basses"), option("medium", "Moyennes"), option("high", "Hautes")],
            "En automatique, le jeu lit la machine et choisit la qualité lui-même. Les textures hautes sont plus belles et plus lourdes à charger.",
          ),
          within(SETTING_RANGES.fov, degrees)("render.fov", "Champ de vision", GAME_DEFAULTS.display.fov),
          choice("render.shadows", "Ombres", "high", [
            option("off", "Aucune"),
            option("low", "Basses"),
            option("medium", "Moyennes"),
            option("high", "Élevées"),
          ]),
          choice("render.particles", "Particules", "high", [option("low", "Peu"), option("medium", "Moyen"), option("high", "Beaucoup")]),
          choice("render.lighting", "Éclairage", "high", [option("low", "Simple"), option("medium", "Moyen"), option("high", "Avancé")]),
          toggle("render.motionBlur", "Flou de mouvement", true),
        ],
      },
      {
        title: "Retour en jeu",
        settings: [
          toggle("feedback.screenShake", "Secousses de l'écran", GAME_DEFAULTS.display.screenShake > 0, "L'image tremble aux explosions et aux coups reçus."),
          toggle("feedback.damageNumbers", "Dégâts affichés", true),
          toggle("feedback.hitMarker", "Marqueur de touche", true, "Un trait au viseur quand une balle touche."),
          toggle("hud.fps", "Compteur d'images par seconde", GAME_DEFAULTS.display.showFps),
          toggle("hud.ping", "Latence réseau affichée", false),
        ],
      },
    ],
  },
  {
    id: "audio",
    label: "Audio",
    icon: "sound",
    description: "Les volumes du royaume, et ce qu'il faut faire taire.",
    sections: [
      {
        title: "Volumes",
        settings: [
          within(SETTING_RANGES.master, percent)("volume.master", "Volume général", GAME_DEFAULTS.audio.master),
          within(SETTING_RANGES.music, percent)("volume.music", "Musique", GAME_DEFAULTS.audio.music),
          within(SETTING_RANGES.effects, percent)("volume.effects", "Effets", GAME_DEFAULTS.audio.effects),
          within(SETTING_RANGES.volume, percent)("volume.voice", "Voix et dialogues", GAME_DEFAULTS.voice.volume),
        ],
      },
      {
        title: "Lecture",
        settings: [
          toggle("audio.muteInBackground", "Couper le son en arrière-plan", false),
          choice(
            "audio.dynamicRange",
            "Compression dynamique",
            "normal",
            [option("night", "Mode nuit"), option("normal", "Normale"), option("full", "Pleine dynamique")],
            "Le mode nuit rapproche les sons forts des sons faibles : casque sur les oreilles sans réveiller la maison.",
          ),
          choice("voice.chat", "Chat vocal", voiceChat(), [option("off", "Désactivé"), option("push", "Appuyer pour parler"), option("open", "Micro ouvert")]),
        ],
      },
    ],
  },
  {
    id: "controls",
    label: "Commandes",
    icon: "gamepad",
    description: "La souris, le clavier et la manette : à quelle vitesse, et avec quelles touches.",
    sections: [
      {
        title: "Souris",
        settings: [
          within(SETTING_RANGES.sensitivity, multiplier)("mouse.sensitivity", "Sensibilité de la souris", GAME_DEFAULTS.controls.sensitivity),
          within(SETTING_RANGES.aimSensitivity, multiplier)("mouse.adsSensitivity", "Sensibilité en visée", GAME_DEFAULTS.controls.aimSensitivity),
          toggle("mouse.invertY", "Inverser l'axe vertical", GAME_DEFAULTS.controls.invertY),
          toggle("mouse.rawInput", "Entrée brute de la souris", true, "La souris parle au jeu sans passer par l'accélération de l'ordinateur."),
        ],
      },
      {
        title: "Clavier",
        settings: [
          choice(
            "keys.layout",
            "Déplacement",
            "azerty",
            [option("azerty", "ZQSD"), option("qwerty", "WASD"), option("arrows", "Flèches")],
            "Choisir une disposition replace les quatre touches de déplacement ; les autres restent les vôtres.",
          ),
          keys("keys.forward", "Avancer", ["Z"]),
          keys("keys.back", "Reculer", ["S"]),
          keys("keys.left", "Pas à gauche", ["Q"]),
          keys("keys.right", "Pas à droite", ["D"]),
          keys("keys.jump", "Sauter", ["Espace"]),
          keys("keys.sprint", "Courir", ["Maj"]),
          keys("keys.crouch", "S'accroupir", ["Ctrl"]),
          keys("keys.reload", "Recharger", ["R"]),
          keys("keys.interact", "Interagir", ["E"]),
          keys("keys.inventory", "Inventaire", ["Tab"]),
          keys("keys.map", "Carte", ["M"]),
          keys("keys.melee", "Corps à corps", ["V"]),
          keys("keys.drop", "Déposer l'arme en main", ["G"]),
          keys("keys.grenade", "Prendre une grenade", ["A"]),
          keys("keys.medkit", "Utiliser un soin", ["X"]),
          keys("keys.nextWeapon", "Arme suivante", ["W"]),
          keys("keys.weapon1", "L'arme principale", ["1"]),
          keys("keys.weapon2", "L'arme de poing", ["2"]),
          keys("keys.chat", "Ouvrir le tchat", ["T"]),
          keys("keys.talk", "Appuyer pour parler", ["B"]),
          keys("keys.voice", "Activer le tchat vocal", ["N"]),
          keys("keys.players", "Liste des joueurs (à maintenir)", ["Tab"]),
          keys("keys.view", "Vue 1re / 3e personne", ["V"]),
          keys("keys.audio", "Couper le son", [","]),
          keys("keys.nightVision", "Vision nocturne", ["L"]),
          keys("keys.check", "Geste : check", ["H"]),
          keys("keys.taunt", "Geste : provocation", ["J"]),
          keys("keys.pause", "Pause (Échap aussi)", ["P"]),
        ],
      },
      {
        title: "Manette",
        settings: [
          toggle("gamepad.enabled", "Manette activée", true),
          toggle("gamepad.vibration", "Vibration", true),
          range("gamepad.sensitivity", "Sensibilité du stick", 8, 1, 20, 1, String),
          range("gamepad.deadzone", "Zone morte", 10, 0, 30, 1, percent, "Ce que le stick peut bouger sans que le soldat en tienne compte."),
          choice("gamepad.aimAssist", "Aide à la visée", "light", [option("off", "Aucune"), option("light", "Légère"), option("strong", "Forte")]),
        ],
      },
    ],
  },
  {
    id: "interface",
    label: "Interface",
    icon: "layout",
    description: "Les menus et le HUD : leur taille, leur lisibilité, ce qu'ils montrent.",
    sections: [
      {
        title: "Menus",
        settings: [
          choice(
            "ui.scale",
            "Taille de l'interface",
            "100",
            [option("90", "90 %"), option("100", "100 %"), option("110", "110 %"), option("120", "120 %")],
            "Appliquée à ces menus aussitôt.",
          ),
          range(
            "ui.plateOpacity",
            "Opacité des plaques",
            86,
            60,
            100,
            2,
            percent,
            "Ce qui flotte au-dessus de la scène est translucide ; plus bas, la scène se voit davantage.",
          ),
          toggle("ui.hints", "Rappel des touches", true, "La légende des touches en bas de l'écran."),
        ],
      },
      {
        title: "HUD",
        settings: [
          toggle("ui.subtitles", "Sous-titres", true),
          choice("ui.subtitleSize", "Taille des sous-titres", "normal", [option("normal", "Normaux"), option("large", "Grands")]),
          toggle("ui.waveInfo", "Informations de vague", true),
          toggle("ui.killFeed", "Journal des éliminations", true),
          toggle("ui.compass", "Boussole", GAME_DEFAULTS.hud.compass),
          choice(
            "hud.preset",
            "Disposition du HUD",
            "classic",
            [option("minimal", "Minimal"), option("classic", "Classique"), option("full", "Complet")],
            "Ce que le HUD garde sur la scène ; la disposition se règle ensuite bloc par bloc, depuis la pause.",
          ),
          toggle(
            "hud.plates",
            "Fond des blocs",
            true,
            "Une plaque translucide sous chaque bloc du HUD ; sans elle, seuls leurs chiffres et leurs barres restent. Un bloc peut aussi se décider seul.",
          ),
        ],
      },
    ],
  },
  {
    id: "accessibility",
    label: "Accessibilité",
    icon: "eye",
    description: "Pour que le royaume se lise, s'entende et se joue par tous.",
    sections: [
      {
        title: "Lecture",
        settings: [
          choice("a11y.textSize", "Taille du texte du HUD", "normal", [
            option("normal", "Normale"),
            option("large", "Grande"),
            option("larger", "Très grande"),
          ]),
          toggle("a11y.highContrast", "Contraste élevé", false),
          choice("a11y.colorBlind", "Daltonisme", "none", [
            option("none", "Aucun filtre"),
            option("protanopia", "Protanopie · rouges"),
            option("deuteranopia", "Deutéranopie · verts"),
            option("tritanopia", "Tritanopie · bleus"),
          ]),
        ],
      },
      {
        title: "Mouvement et lumière",
        settings: [
          toggle("a11y.reduceFlash", "Réduire les flashes", false, "Les explosions et la foudre n'éblouissent plus."),
          toggle("a11y.reduceMotion", "Réduire les mouvements", false, "Les animations de ces menus passent à leur état final, sans transition."),
        ],
      },
      {
        title: "Visée",
        settings: [
          choice("a11y.crosshairColor", "Couleur du viseur", GAME_DEFAULTS.hud.crosshair, [
            option("white", "Blanc", "#f2e9ea"),
            option("red", "Rouge", "#ff3b47"),
            option("green", "Vert", "#6fcf7c"),
            option("cyan", "Cyan", "#7cc4e8"),
            option("yellow", "Jaune", "#ffd34d"),
            option("none", "Aucune"),
          ]),
          toggle(
            "a11y.holdToAim",
            "Maintenir pour viser",
            !GAME_DEFAULTS.controls.toggleAim,
            "Éteint, un appui suffit pour lever le viseur, un autre pour le baisser.",
          ),
        ],
      },
    ],
  },
  {
    id: "account",
    label: "Compte et général",
    icon: "user",
    description: "Le jeu dans le navigateur : comment il s'ouvre, où il cherche ses parties, et ce que les autres joueurs voient de vous.",
    sections: [
      {
        title: "Jeu",
        settings: [
          choice("general.onOpen", "À l'ouverture du jeu", "menu", [option("menu", "Le menu principal"), option("resume", "Reprendre la partie en cours")]),
          toggle(
            "general.pauseHidden",
            "Pause quand l'onglet est caché",
            true,
            "Le jeu se met en pause dès que l'onglet n'est plus à l'écran ; sans cela, la partie continue sans vous.",
          ),
          choice(
            "general.region",
            "Région préférée",
            "auto",
            [
              option("auto", "Automatique · la plus proche"),
              option("eu-west", "Europe de l'Ouest · Paris"),
              option("eu-north", "Europe du Nord · Stockholm"),
              option("na-east", "Amérique du Nord · New York"),
              option("na-west", "Amérique du Nord · Oregon"),
              option("asia", "Asie du Sud-Est · Singapour"),
            ],
            "Le serveur des parties à venir ; automatique prend le plus proche de vous.",
          ),
          choice("general.language", "Langue", "fr", [option("fr", "Français"), option("en", "English")]),
        ],
      },
      {
        title: "Réseau",
        settings: [range("general.matchmakingPing", "Latence maximale acceptée", 150, 50, 400, 25, millis, "Aucune partie au-delà n'est proposée.")],
      },
      {
        title: "Vie privée",
        settings: [
          choice("account.status", "Statut en ligne", "online", [option("online", "En ligne"), option("away", "Absent"), option("invisible", "Invisible")]),
          choice("account.invites", "Invitations de partie", "everyone", [
            option("everyone", "Tout le monde"),
            option("friends", "Amis seulement"),
            option("nobody", "Personne"),
          ]),
          choice("account.friendRequests", "Demandes d'ami", "everyone", [
            option("everyone", "Tout le monde"),
            option("friends", "Amis d'amis"),
            option("nobody", "Personne"),
          ]),
          toggle("account.languageFilter", "Filtre de langage", true),
          toggle("account.shareStats", "Partager mes statistiques", true),
        ],
      },
      {
        title: "Données",
        settings: [
          reset(
            "progress.reset",
            "Effacer la progression de ce navigateur",
            "Tout ce qui est gagné, gardé dans ce navigateur, repart à zéro : niveau, ROY, skins, pièces et bestiaire. Les paramètres sont gardés.",
          ),
        ],
      },
    ],
  },
]

export const ALL_SETTINGS: readonly Setting[] = SETTINGS_CATEGORIES.flatMap((category) => category.sections.flatMap((section) => section.settings))

const VALUED: readonly ValuedSetting[] = ALL_SETTINGS.filter((setting): setting is ValuedSetting => setting.kind !== "reset")

const BY_ID: Readonly<Record<string, Setting>> = Object.fromEntries(ALL_SETTINGS.map((setting) => [setting.id, setting]))

export const categoryOf = (id: string): SettingCategory | null => SETTINGS_CATEGORIES.find((category) => category.id === id) ?? null

export const settingsOfCategory = (id: string): readonly Setting[] => categoryOf(id)?.sections.flatMap((section) => section.settings) ?? []

/** The setting `id`, as the catalogue knows it. */
export const settingOf = (id: string): Setting => {
  const setting = BY_ID[id]
  if (!setting) throw new Error(`No setting ${id}`)
  return setting
}

/** The setting `id` among those that hold a value. */
export const valued = (id: string): ValuedSetting => {
  const setting = settingOf(id)
  if (setting.kind === "reset") throw new Error(`The setting ${id} holds no value`)
  return setting
}

/** What every setting holds before the player touches it. */
export const DEFAULT_SETTINGS: Settings = Object.fromEntries(VALUED.map((setting) => [setting.id, setting.default]))

/** What the player set, or what it holds by default: a profile saved before a setting existed still reads. */
export const valueOf = (settings: Settings, id: string): SettingValue => settings[id] ?? valued(id).default

export const flagOf = (settings: Settings, id: string) => valueOf(settings, id) === true
export const figureOf = (settings: Settings, id: string) => Number(valueOf(settings, id))
export const choiceOf = (settings: Settings, id: string) => String(valueOf(settings, id))
export const keysOf = (settings: Settings, id: string): readonly string[] => {
  const value = valueOf(settings, id)
  return typeof value === "object" ? value : [String(value)]
}

/** The lines of the rendering a quality preset sets at once; touched by hand, the preset is no longer one of them. */
export const PRESET_FIELDS: readonly string[] = [
  "display.renderScale",
  "render.textures",
  "render.shadows",
  "render.particles",
  "render.lighting",
  "render.motionBlur",
]

export const QUALITY_PRESETS: Readonly<Record<string, Readonly<Record<string, SettingValue>>>> = {
  low: {
    "display.renderScale": 75,
    "render.textures": "low",
    "render.shadows": "off",
    "render.particles": "low",
    "render.lighting": "low",
    "render.motionBlur": false,
  },
  medium: {
    "display.renderScale": 100,
    "render.textures": "medium",
    "render.shadows": "low",
    "render.particles": "medium",
    "render.lighting": "medium",
    "render.motionBlur": false,
  },
  high: {
    "display.renderScale": 100,
    "render.textures": "high",
    "render.shadows": "high",
    "render.particles": "high",
    "render.lighting": "high",
    "render.motionBlur": true,
  },
}

/** The four keys of movement, as each layout of keyboard places them. */
export const KEY_LAYOUTS: Readonly<Record<string, Readonly<Record<string, SettingValue>>>> = {
  azerty: { "keys.forward": ["Z"], "keys.back": ["S"], "keys.left": ["Q"], "keys.right": ["D"] },
  qwerty: { "keys.forward": ["W"], "keys.back": ["S"], "keys.left": ["A"], "keys.right": ["D"] },
  arrows: { "keys.forward": ["↑"], "keys.back": ["↓"], "keys.left": ["←"], "keys.right": ["→"] },
}

/** What else a setting sets once it is written: a preset its lines, a layout its keys; `null` for any other setting. */
export const follows = (id: string, value: SettingValue): Readonly<Record<string, SettingValue>> | null => {
  if (id === "graphics.preset" && typeof value === "string" && value in QUALITY_PRESETS) return QUALITY_PRESETS[value] ?? null
  if (id === "keys.layout" && typeof value === "string" && value in KEY_LAYOUTS) return KEY_LAYOUTS[value] ?? null
  return null
}
