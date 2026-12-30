/* What the screen of a station shows of its offers. */
import type { HudStation, HudTune } from "@/shared/types/hud"
import type { Game } from "@/game/core/game"
import { armIcon, KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { rerollPrice, supplyPrice, tunePrice, upgradePrice, weaponPrice } from "@/game/data/pricing"
import { RARITIES } from "@/game/data/rarities"
import { critChance, pierceChance, SUPPLIES, TUNE_LEVELS, tuneCap, tuneFactor, TUNES, tunesOf, type SupplyKind, type Tunes, type TuneStat } from "@/game/data/stations"
import { WEAPONS } from "@/game/data/weapons"
import type { Player } from "@/game/entities/player/player"
import type { WeaponRuntime } from "@/game/weapons/weapon-runtime"
import { KNIFE_ID } from "@/game/run/kit"

function weaponIcon(id: string) {
  const model = KINGDOM_ARMS[id]?.model ?? id
  return armIcon(model)
}

const weaponName = (id: string) => Object.values(WEAPONS).find((weapon) => weapon.id === id)?.name ?? id

const decimal = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 })

function hudRarity(index: number) {
  const { name, css } = RARITIES[index]!
  return { name, color: css }
}

/** Each characteristic of a weapon that has one, now and one level up. */
function hudTunes(weapon: WeaponRuntime, mods: readonly string[], wave: number): HudTune[] {
  const value: Record<TuneStat, (tunes: Tunes, current?: boolean) => string> = {
    damage: (tunes) => decimal.format(weapon.definition.stats.damage * weapon.damageMul * tuneFactor(tunes, "damage")),
    accuracy: (tunes) => `${Math.round(tuneFactor(tunes, "accuracy") * 100)} % de dispersion`,
    magazine: (tunes, current = false) => (weapon.magSize === Infinity ? "Sans chargeur" : `${current ? weapon.magSize : weapon.magazine(mods, tunes)} balles`),
    rate: (tunes) => `${Math.round(60 / (weapon.definition.stats.cooldown * tuneFactor(tunes, "rate")))} T/m`,
    reload: (tunes) => `${decimal.format((weapon.definition.stats.reload || 1) * tuneFactor(tunes, "reload"))} s`,
    crit: (tunes) => `${Math.round(critChance(tunes) * 100)} % de coups critiques`,
    pierce: (tunes) => `${Math.round(pierceChance(tunes) * 100)} % de chance de traverser`,
  }
  // The tiers the rarity of this weapon opens; the last ones wait for a better one.
  const cap = tuneCap(weapon.rarityIdx)
  const locked = cap >= TUNE_LEVELS ? "NIVEAU MAXIMUM" : "PALIER DÉBLOQUÉ PAR LA RARETÉ SUIVANTE"

  return tunesOf(weapon).map((stat) => {
    const level = weapon.tunes[stat] ?? 0
    const full = level >= cap
    return {
      stat,
      name: TUNES[stat].name,
      level,
      levels: cap,
      locked: full ? locked : null,
      price: tunePrice(stat, { id: weapon.id, rarity: weapon.rarityIdx }, wave),
      now: value[stat](weapon.tunes, true),
      next: value[stat]({ ...weapon.tunes, [stat]: Math.min(TUNE_LEVELS, level + 1) }),
    }
  })
}

export function stationHud(game: Game, player: Player): HudStation | null {
  // The beacon called the wave: the stations still stand, and serve nothing more.
  if (game.shop.calling) return null

  const station = game.shop.stations.near(player.position, player.yaw)

  if (!station) return null

  if (station.kind === "beacon") return {
    kind: station.kind,
    next: game.progression!.wave + 1,
  }

  // The knife is never worked on.
  const carried = player.weaponry.weapons.map((weapon) => (weapon?.id === KNIFE_ID ? null : weapon))

  if (station.kind === "workbench") {
    return {
      kind: station.kind,
      weapons: carried.flatMap((weapon, slot) =>
        weapon
          ? {
              slot,
              name: weaponName(weapon.id),
              image: weaponIcon(weapon.id),
              level: Math.max(0, ...Object.values(weapon.tunes)),
              rarity: hudRarity(weapon.rarityIdx),
              upgrade:
                weapon.rarityIdx < RARITIES.length - 1
                  ? { to: hudRarity(weapon.rarityIdx + 1), price: upgradePrice({ id: weapon.id, rarity: weapon.rarityIdx }, game.progression!.wave) }
                  : null,
            }
          : [],
      ),
      tunes: Object.fromEntries(carried.flatMap((weapon, slot) => (weapon ? [[slot, hudTunes(weapon, player.mods, game.progression!.wave)]] : []))),
    }
  }
  if (station.kind === "armory") {
    const wave = game.progression!.wave
    return {
      kind: station.kind,
      offers: game.shop
        .armoryOffers(player)
        .map((offer, index) => ({
          id: String(index),
          name: weaponName(offer.id),
          detail: RARITIES[offer.rarity]!.name,
          price: weaponPrice(offer, wave),
          image: weaponIcon(offer.id),
          sold: offer.owned ? "DÉJÀ SUR VOUS" : null,
        })),
      canThrow: Boolean(game.link),
      reroll: rerollPrice(wave),
      resale: carried.flatMap((weapon, slot) => {
        const price = weapon ? game.shop.resalePrice(weapon, wave) : null

        return price === null ? [] : [{ slot, name: weaponName(weapon!.id), price }]
      }),
    }
  }

  return {
    kind: station.kind,
    offers: (Object.keys(SUPPLIES) as SupplyKind[]).map((kind) => {
      const { name, carried: max } = SUPPLIES[kind]
      const count = kind === "ammo" ? 0 : player.supplies[kind]
      return {
        id: kind,
        name,
        detail: max ? `${count} / ${max}` : "",
        price: supplyPrice(kind, game.progression!.wave),
        image: `/assets/ui/stations/${kind}.png`,
        sold: game.shop.deal(player, { type: kind }) ? null : "PLEIN",
      }
    }),
  }
}
