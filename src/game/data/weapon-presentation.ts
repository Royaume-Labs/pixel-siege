import { ARSENAL } from './arsenal.ts'
import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

/**
 * Presentation configuration of the 12 legacy weapons.
 *
 * Gameplay never reads this block: it is consumed by the render layer through
 * the weapon presentation resolver. Asset references stay optional and
 * declarative:
 *
 * - `modelAssetId`: identifier registered on the `AssetManager` once the
 *   external weapon model exists; `null` when no model is configured yet.
 * - `rarityAssets`: optional per-rarity overrides (`{ [rarityId]: {
 *   modelAssetId?, textureAssetId? } }`). Empty for now: no weapon asset has
 *   been delivered yet. Missing overrides fall back to `modelAssetId`, then
 *   to the renderer default presentation.
 * - `beam`: beams colour and life/thickness used by FX requests. Values are
 *   the legacy `spawnBeam` calls (`tryFire`, `doMelee`, `doTesla`).
 * - `sfx`: legacy sound family key (`SFX.shoot(w.def.sfx)`).
 */

const DEFAULT_BEAM = Object.freeze({
  color: 0xffe9a8,
  life: 0.06,
  thickness: 0.035,
  pierceLife: 0.18,
  pierceThickness: 0.07,
})

export interface BeamStyle {
  color: number
  life: number
  thickness: number
  pierceLife: number
  pierceThickness: number
  primaryThickness?: number
  chainThickness?: number
}

export interface WeaponPresentation {
  modelAssetId: string | null
  rarityAssets: Record<
    string,
    { modelAssetId?: string; textureAssetId?: string }
  >
  sfx: string
  beam: BeamStyle
}

function weaponPresentation({
  modelAssetId,
  sfx,
  beam,
}: {
  modelAssetId: string
  sfx: string
  beam?: Partial<BeamStyle>
}): WeaponPresentation {
  return {
    modelAssetId,
    rarityAssets: {},
    sfx,
    beam: { ...DEFAULT_BEAM, ...(beam ?? {}) },
  }
}

export const LEGACY_WEAPON_PRESENTATION: Readonly<
  Record<string, WeaponPresentation>
> = deepFreeze(
  withArsenal({
    pistol: weaponPresentation({
      modelAssetId: 'WEAPON_PISTOL',
      sfx: 'pistol',
    }),
    smg: weaponPresentation({ modelAssetId: 'WEAPON_SMG', sfx: 'smg' }),
    shotgun: weaponPresentation({
      modelAssetId: 'WEAPON_SHOTGUN',
      sfx: 'shotgun',
    }),
    rifle: weaponPresentation({ modelAssetId: 'WEAPON_RIFLE', sfx: 'pistol' }),
    sniper: weaponPresentation({
      modelAssetId: 'WEAPON_SNIPER',
      sfx: 'sniper',
      beam: { color: 0xb48cff },
    }),
    railgun: weaponPresentation({
      modelAssetId: 'WEAPON_RAILGUN',
      sfx: 'rail',
      beam: { color: 0x7df9ff },
    }),
    minigun: weaponPresentation({
      modelAssetId: 'WEAPON_MINIGUN',
      sfx: 'minigun',
    }),
    rocket: weaponPresentation({
      modelAssetId: 'WEAPON_ROCKET',
      sfx: 'rocket',
    }),
    flamer: weaponPresentation({
      modelAssetId: 'WEAPON_FLAMER',
      sfx: 'flamer',
    }),
    tesla: weaponPresentation({
      modelAssetId: 'WEAPON_TESLA',
      sfx: 'tesla',
      beam: {
        color: 0x9df5ff,
        life: 0.16,
        thickness: 0.07,
        primaryThickness: 0.07,
        chainThickness: 0.05,
      },
    }),
    axe: weaponPresentation({
      modelAssetId: 'WEAPON_AXE',
      sfx: 'melee',
      beam: { color: 0xfff2c0, life: 0.12, thickness: 0.05 },
    }),
    duals: weaponPresentation({ modelAssetId: 'WEAPON_DUALS', sfx: 'pistol' }),
    grenade: weaponPresentation({
      modelAssetId: 'WEAPON_GRENADE',
      sfx: 'melee',
    }),
    molotov: weaponPresentation({
      modelAssetId: 'WEAPON_MOLOTOV',
      sfx: 'melee',
    }),
  }),
)

/** A catalogue weapon looks and sounds like its base, with its own model. */
function withArsenal(presentations: Record<string, WeaponPresentation>) {
  for (const { id, base } of ARSENAL) {
    const modelAssetId = `WEAPON_${id.toUpperCase().replaceAll('-', '_')}`
    presentations[id] = { ...presentations[base], modelAssetId }
  }
  return presentations
}
