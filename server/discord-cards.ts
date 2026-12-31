/*
 * The cards of the Discord bot, built with Components V2: the profile of a
 * player, the leaderboard with its tabs, the numbers of the game, the room of
 * a party, the maintenance and the help. Everything the player reads is
 * French, as in the game.
 */
import { PLAY_MODES, type PlayMode } from "@/shared/types/telemetry"
import { SKIN_RARITIES } from "@/game/data/skins"
import { WARDROBE_RARITIES } from "@/game/data/wardrobe"
import { GAME_COLOR, profileAccent, type ModeStats, type PlayerProfile } from "./discord-profile.ts"
import { block, button, caption, card, divider, EPHEMERAL, gallery, IS_COMPONENTS_V2, link, plainCommand, row, text, thumbnail, type CommandRef } from "./discord-v2.ts"

const nf = new Intl.NumberFormat("fr-FR")

/** The gold of the game's HUD: the leaderboard and the numbers of the game wear it. */
const GOLD = 0xf0b43c
/** The red of the game's danger: the card of a failure. */
const DANGER = 0xbf1722

/** The leaderboards the bot shows, one tab each. Victories are kept in the store, and not shown: a chapter is too long to be won yet. */
export type Board = "zombies" | "vagues"

export const BOARDS: readonly Board[] = ["zombies", "vagues"]

/** What the player reads for a mode of play. */
export const MODE_LABELS: Readonly<Record<PlayMode, string>> = { solo: "Solo", multiplayer: "Multijoueur" }

/** The prefix of the tabs of a leaderboard: the mode and the board they open, whichever row they stand on. */
export const boardTab = (mode: PlayMode, by: Board) => `classement:${mode}:${by}`
/** The custom id of a tab of the leaderboard: the board or the mode it asks for, and its row, since the board and the mode of one tab would otherwise share an id. */
export const boardCustom = (mode: PlayMode, by: Board, row: "board" | "mode") => `${boardTab(mode, by)}:${row}`
/** The custom id of the button that shows the profile of whoever clicks it. */
export const PROFILE_CUSTOM = "profil:moi"

/** A button to the game, when the game is public, with whatever comes with it. */
export const playRow = (publicUrl: string | undefined, ...extra: object[]): object[] =>
  publicUrl || extra.length ? [row([...(publicUrl ? [link("Jouer", publicUrl, "🎮")] : []), ...extra])] : []

/** What a player did in a mode, three lines under the title of the mode; `null` when they never played it. */
const statsOf = (mode: PlayMode, { counters, ranks }: ModeStats): string | null => {
  if (!counters.kills && !counters.runs && !counters.bestWave) return null

  const title = mode === "solo" ? "⚔️ Solo" : "🤝 Multijoueur"
  const lines = [
    `🧟 Zombies tués : **${nf.format(counters.kills)}**${ranks.kills > 0 ? ` · N° ${nf.format(ranks.kills)}` : ""}`,
    `🌊 Meilleure vague : **${nf.format(counters.bestWave)}**${ranks.wave > 0 ? ` · N° ${nf.format(ranks.wave)}` : ""}`,
    `🎮 Parties : **${nf.format(counters.runs)}**`,
  ]

  return `### ${title}\n${lines.join("\n")}`
}

/** The profile of a player: who they are, what they did alone and in a squad, what they wear and own. */
export const profileCard = (profile: PlayerProfile, publicUrl: string | undefined, command: CommandRef = plainCommand): object => {
  const modes = PLAY_MODES.map((mode) => statsOf(mode, profile[mode])).filter((stats): stats is string => stats !== null)

  const stats = modes.length ? modes.join("\n\n") : "### 📊 Statistiques\n-# Ce soldat n’a pas encore combattu."
  // The outfit the look is, when it is one sold as a whole.
  const rarity = profile.rarity ? ` — ${WARDROBE_RARITIES[profile.rarity].name}` : ""
  const tenueTitle = profile.outfit
    ? `**${profile.outfit.name}**${rarity}`
    : profile.pieces.length
      ? `**Tenue personnalisée**${rarity}`
      : "Tenue de base du Royaume"
  const tenuePieces = profile.pieces.map(({ label, name }) => `${label} : ${name}`).join(" · ")
  const armeLines = profile.weaponSkins.length
    ? profile.weaponSkins.map(({ weaponName, skinName, rarity: of }) => `**${weaponName}** — ${skinName} (${SKIN_RARITIES[of].name})`)
    : ["-# Toutes les armes au skin Standard."]
  const compte = [
    `🎨 Skins d’armes possédés : **${nf.format(profile.ownedSkins)}**`,
    `👕 Pièces de tenue : **${nf.format(profile.ownedPieces)}**`,
    ...(profile.gifts > 0 ? [`🎁 Cadeaux en attente : **${nf.format(profile.gifts)}**`] : []),
  ].join("\n")
  const tenue = block(
    [
      text("### 🎽 Tenue portée"),
      text(tenueTitle),
      ...(tenuePieces ? [caption(tenuePieces)] : []),
    ],
    profile.portraitUrl ? thumbnail(profile.portraitUrl, "Le soldat dans sa tenue") : undefined,
  )

  return card(profileAccent(profile), [
    ...block(
      [
        text(`## 🪖 ${profile.name}`),
        caption(`Soldat du Royaume · <@${profile.discordId}>`),
      ],
      thumbnail(profile.avatarUrl, "Avatar Discord du joueur"),
    ),
    ...(profile.balance !== null
      ? [
          text(`## 🪙 ${nf.format(profile.balance)} ROY`),
          caption("Solde à la banque"),
        ]
      : []),
    ...playRow(publicUrl, button("Classement", boardCustom("solo", "zombies", "board"), 2, { emoji: "🏆" })),
    divider(),
    text(stats),
    divider(),
    ...tenue,
    text(`### 🔫 Armes\n${armeLines.join("\n")}`),
    text(`### 🎒 Compte\n${compte}`),
    caption(`🪖 Pixel Siege · ${command("classement")} pour le top du serveur`),
  ])
}

/** The leaderboard of a board in a mode, its lines ready, with the tabs to the others. */
export const leaderboardCard = (mode: PlayMode, by: Board, lines: readonly string[]): object => {
  const title = by === "zombies" ? "🧟 Zombies" : "🌊 Vagues"
  const where = mode === "solo" ? "⚔️ Solo" : "🤝 Multijoueur"

  return card(GOLD, [
    ...block([
      text("## 🏆 Classement"),
      caption(`${title} · ${where}`),
    ]),
    divider(),
    text(lines.length ? lines.join("\n") : "-# Personne encore : soyez les premiers."),
    divider(),
    row([
      ...BOARDS.map((board) =>
        button(board === "zombies" ? "Zombies" : "Vagues", boardCustom(mode, board, "board"), board === by ? 1 : 2, {
          emoji: board === "zombies" ? "🧟" : "🌊",
          disabled: board === by,
        }),
      ),
      ...PLAY_MODES.map((of) =>
        button(MODE_LABELS[of], boardCustom(of, by, "mode"), of === mode ? 1 : 2, { emoji: of === "solo" ? "⚔️" : "🤝", disabled: of === mode }),
      ),
      button("Mon profil", PROFILE_CUSTOM, 3, { emoji: "🪖" }),
    ]),
    caption("Cliquez sur un onglet pour changer de tableau."),
  ])
}

/** The game in numbers, with the best of each board alone. */
export const statsCard = (
  totals: {
    players: number
    runs: number
    kills: number
  },
  bests: readonly string[],
  publicUrl: string | undefined,
): object => {
  return card(GOLD, [
    ...block([
      text("## 📊 Pixel Siege en chiffres"),
      caption("Tous modes confondus"),
    ]),
    divider(),
    text(
      [`👥 Joueurs : **${nf.format(totals.players)}**`, `🕹️ Parties : **${nf.format(totals.runs)}**`, `🧟 Zombies tués : **${nf.format(totals.kills)}**`].join(
        "\n",
      ),
    ),
    divider(),
    text(`### 🏅 Les meilleurs, en solo\n${bests.length ? bests.join("\n") : "-# Personne encore : soyez les premiers."}`),
    ...playRow(publicUrl, button("Classement", boardCustom("solo", "zombies", "board"), 2, { emoji: "🏆" })),
  ])
}

/** A room and how to join it. */
export const playCard = (code: string, publicUrl: string | undefined): object => {
  return card(GAME_COLOR, [
    ...block([
      text(`## 🚁 Salon \`${code}\``),
      caption("Le salon attend ses joueurs : rejoignez-le depuis le jeu, ou cliquez."),
    ]),
    ...(publicUrl ? [row([link("Rejoindre la partie", `${publicUrl}/?code=${code}`, "🎮")])] : []),
  ])
}

/** When the server cannot make a room. */
export const noRoomCard = (): object =>
  card(GAME_COLOR, [
    text("## 🚁 Pixel Siege"),
    text("⚠️ Le serveur ne peut pas créer de partie pour le moment."),
  ])

/** The state of the maintenance, or its refusal. */
export const maintenanceCard = (said: string): object =>
  card(GAME_COLOR, [
    text("## 🔧 Pixel Siege — Maintenance"),
    text(said),
  ])

/** The commands of the bot and where the game is. */
export const helpCard = (publicUrl: string | undefined, command: CommandRef = plainCommand): object => {
  return card(GAME_COLOR, [
    ...block([
      text("## 🪖 Pixel Siege"),
      caption("Le jeu se joue dans le navigateur, en escouade jusqu’à 12 : 500 vagues, un royaume à tenir."),
    ]),
    divider(),
    text(
      [
        "### 🎮 Les commandes",
        `🪖 ${command("profil")} \`[membre]\` — la fiche d’un joueur : statistiques solo et multijoueur, tenue, skins`,
        `🏆 ${command("classement")} — le top du serveur, par mode et par onglet`,
        `📊 ${command("stats")} — le jeu en chiffres`,
        `🚁 ${command("jouer")} — crée un salon de partie`,
        `❓ ${command("aide")} — cette fiche`,
      ].join("\n"),
    ),
    ...(publicUrl
      ? [
          row([
            link("Jouer", publicUrl, "🎮"),
            link("Mises à jour", `${publicUrl}/?updates`, "🆕"),
          ]),
        ]
      : []),
  ])
}

/** What the runner of a failed command sees, and nobody else. */
export const errorCard = (): object =>
  card(
    DANGER,
    [
      ...block([
        text("## ⚠️ Oups"),
        text("Le serveur n’a pas répondu : réessayez dans un instant."),
      ]),
    ],
    IS_COMPONENTS_V2 | EPHEMERAL,
  )

/** Members of a room shown in the gallery: Discord caps a gallery at ten items. */
const GALLERY = 10
/** The avatar, bigger than the tiny one of the sign-in. */
const bigAvatar = (url: string) => url.replace("size=32", "size=128")

/** The announcement of a room, as the members change: who is in, and how to come. */
export const roomCard = (
  code: string,
  members: readonly {
    name: string
    avatarUrl: string
  }[],
  publicUrl: string | undefined,
): object => {
  const online = `${nf.format(members.length)} joueur(s) en ligne`
  const by = members[0]?.name ?? "un inconnu"

  return card(GAME_COLOR, [
    ...block([
      text(`## 🚁 Rejoignez le salon \`${code}\``),
      caption(`${online} — créé par **${by}**`),
    ]),
    ...(members.length > 0 ? [gallery(members.slice(0, GALLERY).map((member) => bigAvatar(member.avatarUrl)))] : []),
    ...(publicUrl ? [row([link("Rejoindre la partie", `${publicUrl}/?code=${code}`, "🎮")])] : []),
  ])
}
