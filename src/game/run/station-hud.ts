/* What the screen of a station shows of its offers. */
import type { HudStation, HudTune } from '../../shared/types/hud.ts'
import type { Game } from '../core/game.ts'
import { armIcon, KINGDOM_ARMS } from '../data/kingdom-arms.ts'
import { rerollPrice, supplyPrice, tunePrice, upgradePrice, weaponPrice } from '../data/pricing.ts'
import { RARITIES } from '../data/rarities.ts'
import { SUPPLIES, TUNE_LEVELS, tuneFactor, TUNES, type SupplyKind, type Tunes, type TuneStat } from '../data/stations.ts'
import { WEAPONS } from '../data/weapons.ts'
import type { Player } from '../entities/player/player.ts'
import type { WeaponRuntime } from '../weapons/weapon-runtime.ts'

function weaponIcon(id: string) {
  const model = KINGDOM_ARMS[id]?.model ?? id
  return armIcon(model)
}

const weaponName = (id: string) => Object.values(WEAPONS).find((weapon) => weapon.id === id)?.name ?? id

const decimal = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })

function hudRarity(index: number) {
  const { name, css } = RARITIES[index]!
  return { name, color: css }
}

/** Each characteristic of a weapon, now and one level up. */
function hudTunes(weapon: WeaponRuntime, mods: readonly string[], wave: number): HudTune[] {
  const value: Record<TuneStat, (tunes: Tunes) => string> = {
    damage: (tunes) => decimal.format(weapon.definition.stats.damage * weapon.damageMul * tuneFactor(tunes, 'damage')),
    accuracy: (tunes) => `${Math.round(tuneFactor(tunes, 'accuracy') * 100)} % de dispersion`,
    magazine: (tunes) => (weapon.magSize === Infinity ? '—' : `${weapon.magazine(mods, tunes)} balles`),
    rate: (tunes) => `${Math.round(60 / (weapon.definition.stats.cooldown * tuneFactor(tunes, 'rate')))} T/m`,
    reload: (tunes) => `${decimal.format((weapon.definition.stats.reload || 1) * tuneFactor(tunes, 'reload'))} s`,
  }
  return (Object.keys(TUNES) as TuneStat[]).map((stat) => {
    const level = weapon.tunes[stat] ?? 0
    return {
      stat,
      name: TUNES[stat].name,
      level,
      levels: TUNE_LEVELS,
      price: tunePrice(stat, { id: weapon.id, rarity: weapon.rarityIdx }, wave),
      now: value[stat](weapon.tunes),
      next: value[stat]({ ...weapon.tunes, [stat]: Math.min(TUNE_LEVELS, level + 1) }),
    }
  })
}

export function stationHud(game: Game, player: Player): HudStation | null {
  const station = game.shop.stations.near(player.position, player.yaw)

  if (!station) return null

  const carried = player.weaponry.weapons

  if (station.kind === 'workbench') {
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
  if (station.kind === 'armory') {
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
          sold: offer.owned ? 'DÉJÀ SUR VOUS' : null,
        })),
      canThrow: Boolean(game.link),
      reroll: rerollPrice(wave),
    }
  }

  return {
    kind: station.kind,
    offers: (Object.keys(SUPPLIES) as SupplyKind[]).map((kind) => {
      const { name, carried: max } = SUPPLIES[kind]
      const count = kind === 'ammo' ? 0 : player.supplies[kind]
      return {
        id: kind,
        name,
        detail: max ? `${count} / ${max}` : '',
        price: supplyPrice(kind, game.progression!.wave),
        image: `/assets/ui/stations/${kind}.png`,
        sold: game.shop.deal(player, { type: kind }) ? null : 'PLEIN',
      }
    }),
  }
}
