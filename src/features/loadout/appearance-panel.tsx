import type { Arm, SkinDefinition } from "@/types/shop"
import { ALL_WEAPONS, COMMON_SKIN, skinFile, skinKey, skinsOf } from "@/data/shop/skin-offers"
import { SHOT_FINISHES, finishPicture } from "@/data/shop/finishes"
import { TONE_COLOUR } from "@/components/ui/tone"
import { Kicker } from "@/components/ui/kicker"
import { RarityIndicator } from "@/components/game/rarity-indicator"
import { WeaponIcon } from "@/components/game/weapon-icon"
import { usePlayer } from "@/app/providers/player-provider"
import { cn } from "@/lib/cn"

export interface AppearancePanelProps {
  arm: Arm
  className?: string
}

const ROW =
  "px-block px-notch px-focus flex w-full cursor-pointer items-center gap-12 px-14 py-10 text-left transition-colors [--px-fill:var(--color-bg)] [--px-line:var(--color-line)] hover:[--px-line:var(--color-steel)] aria-current:[--px-fill:var(--color-bg-overlay)] aria-current:[--px-line:var(--color-siege)]"

/** The look of the weapon: the skin worn on it among those the player holds, and the finish of its shot. */
export const AppearancePanel = ({ arm, className }: AppearancePanelProps) => {
  const player = usePlayer()
  const worn = player.skinLoadout[arm.id] ?? player.skinLoadout[ALL_WEAPONS]
  const bare = worn === undefined || worn === COMMON_SKIN
  const skins = skinsOf(arm.model).filter((skin) => player.owned.skins.includes(skinKey(arm, skin)))
  const finish = player.finishLoadout[arm.id]
  const finishes = SHOT_FINISHES.filter((entry) => player.owned.finishes.includes(entry.id))

  const skinRow = (skin: SkinDefinition | null) => {
    const on = skin ? worn === skin.id : bare
    return (
      <li key={skin?.id ?? COMMON_SKIN}>
        <button type="button" aria-current={on ? "true" : undefined} onClick={() => player.wearSkin(arm.id, skin?.id ?? COMMON_SKIN)} className={ROW}>
          {skin ? (
            <img src={skinFile(arm.model, skin.id, "-icon")} alt="" draggable={false} className="image-rendering-pixelated h-24 w-32 shrink-0 object-contain" />
          ) : (
            <WeaponIcon model={arm.model} className="w-32 shrink-0" />
          )}
          <span className="flex min-w-0 flex-1 flex-col gap-4">
            <span className="truncate text-md leading-tight text-text">{skin?.name ?? "Apparence de base"}</span>
            {skin ? <RarityIndicator rarity={skin.rarity} /> : <span className="text-2xs text-text-faint">L'arme telle que le royaume la forge</span>}
          </span>
        </button>
      </li>
    )
  }

  return (
    <div className={cn("scroll-quiet flex min-h-0 flex-col gap-20 overflow-y-auto p-12", className)}>
      <section className="flex flex-col gap-8">
        <Kicker tone="steel">Skin de l'arme</Kicker>
        <ul className="flex flex-col gap-4">
          {skinRow(null)}
          {skins.map((skin) => skinRow(skin))}
        </ul>
      </section>
      <section className="flex flex-col gap-8">
        <Kicker tone="roy">Finition de tir</Kicker>
        <ul className="flex flex-col gap-4">
          <li>
            <button type="button" aria-current={finish === undefined ? "true" : undefined} onClick={() => void player.wearFinish(arm.id, null)} className={ROW}>
              <span className="flex h-24 w-32 shrink-0 items-center justify-center font-mono text-2xs text-text-faint">—</span>
              <span className="truncate text-md leading-tight text-text-dim">Aucune</span>
            </button>
          </li>
          {finishes.map((entry) => {
            const picture = finishPicture(entry.id)
            return (
              <li key={entry.id}>
                <button
                  type="button"
                  aria-current={finish === entry.id ? "true" : undefined}
                  onClick={() => void player.wearFinish(arm.id, entry.id)}
                  className={ROW}
                  style={{ "--px-swatch": `var(${TONE_COLOUR[entry.rarity]})` } as React.CSSProperties}
                >
                  {picture ? (
                    <span className="flex h-24 w-32 shrink-0 items-center justify-center bg-bg">
                      <img src={picture} alt="" draggable={false} className="image-rendering-pixelated size-full object-contain" />
                    </span>
                  ) : (
                    <span className="px-block h-24 w-32 shrink-0 [--px-fill:var(--px-swatch)] [--px-line:var(--color-steel)] px-notch" />
                  )}
                  <span className="flex min-w-0 flex-1 flex-col gap-4">
                    <span className="truncate text-md leading-tight text-text">{entry.name}</span>
                    <RarityIndicator rarity={entry.rarity} />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
