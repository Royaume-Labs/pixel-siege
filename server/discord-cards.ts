/*
 * The cards of the Discord bot, built with Components V2: the profile of a
 * player, the leaderboard with its tabs, the numbers of the game, the room of
 * a party, the maintenance and the help. Everything the player reads is
 * French, as in the game.
 */
import { SKIN_RARITIES } from "@/game/data/skins"
import { WARDROBE_RARITIES } from "@/game/data/wardrobe"
import { profileAccent, type PlayerProfile } from "./discord-profile.ts"

/** The Discord flag that switches a message to Components V2. */
export const IS_COMPONENTS_V2 = 1 << 15
/** The Discord flag that makes the answer visible to its runner only. */
const EPHEMERAL = 1 << 6
/** The colour of the game, a green. */
const GAME_COLOR = 0x3ba55d

const nf = new Intl.NumberFormat("fr-FR")

const text = (content: string) => ({ type: 10, content })

const DIVIDER = { type: 14, divider: true } as const

const container = (accentColor: number, components: object[]) => ({ type: 17, accent_color: accentColor, components })

const card = (components: object[]) => ({ flags: IS_COMPONENTS_V2, components })

const row = (components: object[]) => ({ type: 1, components })

const thumbnail = (url: string, description: string) => ({
  type: 11,
  media: { url },
  description,
})

const button = (label: string, customId: string, style: 1 | 2 | 3 = 2, disabled = false) => ({ type: 2, style, label, custom_id: customId, disabled })

const link = (label: string, url: string) => ({ type: 2, style: 5, label, url })

/** The leaderboards the bot shows, one tab each. */
export type Board = "zombies" | "vagues" | "victoires"

export const BOARDS: readonly Board[] = ["zombies", "vagues", "victoires"]
/** The custom id of the button that switches the message to a board. */
export const boardCustom = (by: Board) => `classement:${by}`
/** The custom id of the button that shows the profile of whoever clicks it. */
export const PROFILE_CUSTOM = "profil:moi"

/** A button to the game, when the game is public, with whatever comes with it. */
export const playRow = (publicUrl: string | undefined, ...extra: object[]): object[] =>
  publicUrl ? [row([link("Jouer", publicUrl), ...extra])] : extra.length ? [row(extra)] : []

/** The profile of a player: who they are, what they did, what they wear and own. */
export function profileCard(profile: PlayerProfile, publicUrl: string | undefined): object {
  const { counters, ranks } = profile
  const subtitle = [
    "Soldat du Royaume",
    ranks.kills > 0 ? `N° ${nf.format(ranks.kills)} des zombies` : null,
    ranks.wave > 0 ? `N° ${nf.format(ranks.wave)} des vagues` : null,
    ranks.victories > 0 ? `N° ${nf.format(ranks.victories)} des victoires` : null,
  ]
    .filter(Boolean)
    .join(" · ")
  const played = counters.kills || counters.runs
  const stats = played
    ? [
        `Zombies tués : **${nf.format(counters.kills)}**${ranks.kills > 0 ? ` · N° ${nf.format(ranks.kills)}` : ""}`,
        `Meilleure vague : **${nf.format(counters.bestWave)}**${ranks.wave > 0 ? ` · N° ${nf.format(ranks.wave)}` : ""} · Parties : **${nf.format(counters.runs)}** · Victoires : **${nf.format(counters.victories)}**`,
      ].join("\n")
    : "Ce soldat n’a pas encore combattu."
  // The outfit the look is, when it is one sold as a whole.
  const rarity = profile.rarity ? ` — ${WARDROBE_RARITIES[profile.rarity].name}` : ""
  const tenueTitle = profile.outfit
    ? `**${profile.outfit.name}**${rarity}`
    : profile.pieces.length
      ? `**Tenue personnalisée**${rarity}`
      : "Tenue de base du Royaume"
  const tenuePieces = profile.pieces.map(({ label, name }) => `${label} : ${name}`).join(" · ")
  const armeLines = profile.weaponSkins.length
    ? profile.weaponSkins.map(({ weaponName, skinName, rarity: of }) => `${weaponName} — ${skinName} (${SKIN_RARITIES[of].name})`)
    : ["Toutes les armes au skin Standard."]
  const compte = [
    `Skins d'armes possédés : **${nf.format(profile.ownedSkins)}** · Pièces de tenue : **${nf.format(profile.ownedPieces)}**${profile.gifts > 0 ? ` · Cadeaux en attente : **${nf.format(profile.gifts)}**` : ""}`,
    ...(profile.balance !== null ? [`Solde : **${nf.format(profile.balance)} ROY**`] : []),
  ].join("\n")

  return card([
    container(profileAccent(profile), [
      {
        type: 9,
        components: [
          text(`## ${profile.name}`),
          text(subtitle),
        ],
        accessory: thumbnail(profile.avatarUrl, "Avatar Discord du joueur"),
      },
      DIVIDER,
      text(`### Statistiques\n${stats}`),
      DIVIDER,
      // The portrait of the soldier, when the player sent one and the game is public.
      profile.portraitUrl
        ? {
            type: 9,
            components: [text(`### Tenue portée\n${tenueTitle}`), ...(tenuePieces ? [text(tenuePieces)] : [])],
            accessory: thumbnail(profile.portraitUrl, "Le soldat dans sa tenue"),
          }
        : text(`### Tenue portée\n${tenueTitle}${tenuePieces ? `\n${tenuePieces}` : ""}`),
      DIVIDER,
      text(`### Armes\n${armeLines.join("\n")}`),
      text(`### Compte\n${compte}`),
      ...playRow(publicUrl, button("Classement", boardCustom("zombies"))),
    ]),
  ])
}

/** The leaderboard of a board, its lines ready, with the tabs to the others. */
export function leaderboardCard(by: Board, lines: readonly string[]): object {
  const title = by === "zombies" ? "Zombies" : by === "vagues" ? "Vagues" : "Victoires"

  return card([
    container(GAME_COLOR, [
      text(`## Classement — ${title}\n${lines.length ? lines.join("\n") : "Personne encore : soyez les premiers."}`),
      DIVIDER,
      row([
        ...BOARDS.map((board) =>
          button(board === "zombies" ? "Zombies" : board === "vagues" ? "Vagues" : "Victoires", boardCustom(board), board === by ? 1 : 2, board === by),
        ),
        button("Mon profil", PROFILE_CUSTOM, 3),
      ]),
    ]),
  ])
}

/** The game in numbers, with the best of each board. */
export function statsCard(
  totals: {
    players: number
    runs: number
    victories: number
    kills: number
  },
  bests: readonly string[],
  publicUrl: string | undefined,
): object {
  return card([
    container(GAME_COLOR, [
      text(
        `## Pixel Siege en chiffres\nJoueurs : **${nf.format(totals.players)}** · Parties : **${nf.format(totals.runs)}** · Victoires : **${nf.format(totals.victories)}** · Zombies tués : **${nf.format(totals.kills)}**`,
      ),
      DIVIDER,
      text(`### Les meilleurs\n${bests.length ? bests.join("\n") : "Personne encore : soyez les premiers."}`),
      ...playRow(publicUrl, button("Classement", boardCustom("zombies"))),
    ]),
  ])
}

/** A room and how to join it. */
export function playCard(code: string, publicUrl: string | undefined): object {
  return card([
    container(GAME_COLOR, [
      text(`## 🚁 Salon \`${code}\`\nLe salon attend ses joueurs : rejoignez-le depuis le jeu, ou cliquez.`),
      ...(publicUrl ? [row([link("Rejoindre la partie", `${publicUrl}/?code=${code}`)])] : []),
    ]),
  ])
}

/** When the server cannot make a room. */
export const noRoomCard = (): object => card([container(GAME_COLOR, [text("## Pixel Siege\nLe serveur ne peut pas créer de partie pour le moment.")])])

/** The state of the maintenance, or its refusal. */
export const maintenanceCard = (said: string): object => card([container(GAME_COLOR, [text(`## Pixel Siege — Maintenance\n${said}`)])])

/** The commands of the bot and where the game is. */
export function helpCard(publicUrl: string | undefined): object {
  return card([
    container(GAME_COLOR, [
      text("## Pixel Siege\nLe jeu se joue dans le navigateur, en escouade jusqu’à 12 : 500 vagues, un royaume à tenir."),
      DIVIDER,
      text(
        [
          "### Les commandes",
          "/profil [membre] — la fiche d’un joueur : statistiques, tenue, skins",
          "/classement — le top du serveur, onglet par onglet",
          "/stats — le jeu en chiffres",
          "/jouer — crée un salon de partie",
          "/aide — cette fiche",
        ].join("\n"),
      ),
      ...(publicUrl
        ? [
            row([
              link("Jouer", publicUrl),
              link("Mises à jour", `${publicUrl}/?updates`),
            ]),
          ]
        : []),
    ]),
  ])
}

/** What the runner of a failed command sees, and nobody else. */
export const errorCard = (): object => ({
  flags: IS_COMPONENTS_V2 | EPHEMERAL,
  components: [container(0xbf1722, [text("Le serveur n’a pas répondu : réessayez dans un instant.")])],
})

/** Members of a room shown in the gallery: Discord caps a gallery at ten items. */
const GALLERY = 10
/** The avatar, bigger than the tiny one of the sign-in. */
const bigAvatar = (url: string) => url.replace("size=32", "size=128")

/** The announcement of a room, as the members change: who is in, and how to come. */
export function roomCard(
  code: string,
  members: readonly {
    name: string
    avatarUrl: string
  }[],
  publicUrl: string | undefined,
): object {
  return {
    flags: IS_COMPONENTS_V2,
    components: [
      {
        type: 17,
        accent_color: GAME_COLOR,
        components: [
          text(`## 🚁 Rejoignez le salon \`${code}\`\n**${nf.format(members.length)}** joueur(s) en ligne — créé par **${members[0]?.name ?? "un inconnu"}**`),
          DIVIDER,
          ...(members.length > 0
            ? [
                {
                  type: 12,
                  items: members.slice(0, GALLERY).map((member) => ({
                    media: { url: bigAvatar(member.avatarUrl) },
                  })),
                },
              ]
            : []),
          ...(publicUrl ? [row([link("Rejoindre la partie", `${publicUrl}/?code=${code}`)])] : []),
        ],
      },
    ],
  }
}
