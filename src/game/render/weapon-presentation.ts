import { RARITIES } from '../data/rarities.ts'

/**
 * Weapon presentation resolver of the render layer.
 *
 * Gameplay never reads the `presentation` block of a weapon definition
 * (`data/weapon-presentation.ts` and the `rarityAssets` overrides a weapon may
 * declare): this module is the single place that turns it into asset
 * identifiers the renderer can load through the `AssetManager`.
 *
 * Resolution order of every asset slot (model, texture, and any slot added to
 * `PRESENTATION_SLOTS` later):
 *
 * 1. the weapon-specific override for the current rarity, when defined
 *    (`presentation.rarityAssets[rarityId][`${slot}AssetId`]`);
 * 2. the weapon default (`presentation[`${slot}AssetId`]`);
 * 3. the fallback: no asset (`assetId: null`), which tells the renderer to
 *    use its default presentation.
 *
 * An override that is declared but not registered on the `AssetManager` is
 * skipped, so a missing optional rarity texture never breaks weapon loading.
 * Rarity gameplay data (`data/rarities.ts`) and weapon definitions stay
 * untouched: everything rarity-specific here is presentation configuration.
 */

/** Asset slots resolved from a weapon definition, in fallback order. */
export const PRESENTATION_SLOTS = Object.freeze(['model', 'texture'])

/** Where the selected asset of a slot comes from. */
export const WEAPON_ASSET_SOURCES = Object.freeze({
  RARITY: 'rarity',
  DEFAULT: 'default',
  FALLBACK: 'fallback',
})

const RARITY_IDS: ReadonlySet<string> = new Set(
  RARITIES.map((rarity) => rarity.id),
)

export type PresentationAssetManager = {
  has?: (id: string) => boolean
  getPath?: (id: string) => string
}

/** Any object exposing the presentation block of a weapon definition. */
export interface PresentableWeapon {
  id?: string
  presentation?: SlotAssets & {
    rarityAssets?: Record<string, SlotAssets>
  }
}

/** The asset identifiers one presentation level may declare. */
interface SlotAssets {
  modelAssetId?: string | null
  textureAssetId?: string | null
}

export interface ResolvedWeaponAsset {
  assetId: string | null
  source: string
  path: string | null
}

export interface ResolvedWeaponPresentation {
  weaponId: string | null
  rarityId: string | null
  assets: Readonly<Record<string, ResolvedWeaponAsset>>
  usesFallback: boolean
}

function assetPath(
  assetManager: PresentationAssetManager | null,
  assetId: string,
) {
  if (!assetManager || typeof assetManager.getPath !== 'function') return null
  return assetManager.has!(assetId) ? assetManager.getPath(assetId) : null
}

function isUsable(
  assetManager: PresentationAssetManager | null,
  assetId: unknown,
): assetId is string {
  if (typeof assetId !== 'string' || assetId.length === 0) return false
  if (assetManager && typeof assetManager.has === 'function') {
    return assetManager.has(assetId)
  }
  return true
}

function resolveSlot(
  slot: string,
  override: SlotAssets | null,
  presentation: SlotAssets,
  assetManager: PresentationAssetManager | null,
): ResolvedWeaponAsset {
  const key = `${slot}AssetId` as keyof SlotAssets
  const candidates = [
    { assetId: override?.[key], source: WEAPON_ASSET_SOURCES.RARITY },
    { assetId: presentation?.[key], source: WEAPON_ASSET_SOURCES.DEFAULT },
  ]
  for (const candidate of candidates) {
    if (isUsable(assetManager, candidate.assetId)) {
      return {
        assetId: candidate.assetId,
        source: candidate.source,
        path: assetPath(assetManager, candidate.assetId),
      }
    }
  }
  return {
    assetId: null,
    source: WEAPON_ASSET_SOURCES.FALLBACK,
    path: null,
  }
}

/**
 * Resolve every presentation asset slot of a weapon definition for a rarity.
 *
 * @param definition Weapon definition (`defineWeapon()` result) or any object
 *   exposing `id` and `presentation`.
 * @param [options.rarityId] Rarity identifier from `data/rarities.ts`; unknown
 *   values resolve to the default assets only.
 * @param [options.assetManager] When supplied, asset identifiers missing from
 *   the manager are skipped.
 */
export function resolveWeaponPresentation(
  definition: PresentableWeapon | null | undefined,
  {
    rarityId = null,
    assetManager = null,
  }: {
    rarityId?: string | null
    assetManager?: PresentationAssetManager | null
  } = {},
): ResolvedWeaponPresentation {
  const presentation = definition?.presentation ?? {}
  const rarity = RARITY_IDS.has(rarityId!) ? rarityId : null
  const override = rarity ? (presentation.rarityAssets?.[rarity] ?? null) : null

  const assets: Record<string, ResolvedWeaponAsset> = {}
  let usesFallback = false
  for (const slot of PRESENTATION_SLOTS) {
    const resolved = resolveSlot(slot, override, presentation, assetManager)
    if (resolved.source === WEAPON_ASSET_SOURCES.FALLBACK) usesFallback = true
    assets[slot] = Object.freeze(resolved)
  }

  return Object.freeze({
    weaponId: definition?.id ?? null,
    rarityId: rarity,
    assets: Object.freeze(assets),
    usesFallback,
  })
}
