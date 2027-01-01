import { useMemo, useState } from "react"
import { usePlayer } from "@/app/providers/player-provider"
import { ARMS } from "@/data/shop/arms"
import { SKIN_RARITIES, UNIVERSAL_SKINS } from "@/data/shop/skins"
import { ALL_WEAPONS, skinFile, skinKey, skinPrice, skinsOf } from "@/data/shop/skin-offers"
import type { Arm, SkinDefinition } from "@/types/shop"
import { Kicker } from "@/components/ui/kicker"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Panel } from "@/components/ui/panel"
import { useToast } from "@/components/ui/toast-provider"
import { toneStyle } from "@/components/ui/tone"
import { SkinBadges } from "@/components/game/skin/badges"
import { SkinCard } from "@/components/game/skin/card"
import { WeaponIcon } from "@/components/game/weapon-icon"
import { Screen } from "@/components/layout/screen"
import { formatNumber } from "@/lib/format"
import { PreviewSlot } from "@/engine/preview-slot"
import type { WeaponSubject } from "@/engine/port"
import { BuyBar } from "@/features/shop/buy/bar"
import { BuyButton } from "@/features/shop/buy/button"
import { SectionBar } from "@/features/shop/section-bar"
import { WeaponList } from "@/features/shop/weapon/list"

/** The weapon a universal skin is tried on: the price is the same under all of them. */
const EXAMPLE = ARMS[0] as Arm

/** Skins d'armes: the arms on the left, the skin on the weapon in the middle with its purchase under it, what the weapon sells on the right. */
export const WeaponSkins = () => {
  const player = usePlayer()
  const { toast } = useToast()
  const [weapon, setWeapon] = useState(ALL_WEAPONS)
  const [picked, setPicked] = useState<SkinDefinition | null>(null)
  const [asking, setAsking] = useState(false)

  const arm = weapon === ALL_WEAPONS ? EXAMPLE : (ARMS.find((entry) => entry.id === weapon) as Arm)
  const skins = useMemo(() => (weapon === ALL_WEAPONS ? UNIVERSAL_SKINS : skinsOf(arm.model)), [arm.model, weapon])
  // Shown again from the top of the list when the weapon changed under the skin picked.
  const skin = (picked && skins.includes(picked) ? picked : skins[0]) as SkinDefinition
  const key = skinKey(arm, skin)
  const owned = player.owned.skins.includes(key)
  const worn = player.skinLoadout[skin.universal ? ALL_WEAPONS : arm.id] === skin.id
  const price = skinPrice(arm, skin)
  const applies = skin.universal ? "Pour toutes les armes" : `Pour ${arm.name}`
  const subject = useMemo<WeaponSubject>(() => ({ model: arm.model, skin }), [arm.model, skin])

  const buy = () => {
    setAsking(false)
    // The server sells it: said when it was paid, and why not by the provider.
    void player.buySkin(key).then((paid) => {
      if (paid) toast({ kicker: "Boutique", title: "Achat réussi", detail: `${skin.name} · ${applies}`, tone: skin.rarity, icon: "star" })
    })
  }

  return (
    <Screen label="Skins d'armes" padding="none" className="gap-16 px-32 pt-24 pb-16">
      <SectionBar title="Skins d'armes" subtitle="Un skin pour une arme, ou pour toutes à la fois." />
      <div className="grid min-h-0 flex-1 grid-cols-[calc(300*var(--ui-unit))_minmax(0,1fr)_calc(440*var(--ui-unit))] grid-rows-[minmax(0,1fr)] gap-24">
        <Panel variant="raised" texture="dither" padding="md" className="flex min-h-0 flex-col gap-16">
          <Kicker tone="siege">{ARMS.length} armes</Kicker>
          <WeaponList selected={weapon} onSelect={setWeapon} className="min-h-0 flex-1" />
        </Panel>
        <section aria-label="Skin choisi" className="flex min-h-0 flex-col gap-16">
          <div className="relative min-h-0 flex-1">
            <PreviewSlot
              kind="weapon"
              subject={subject}
              lower={0.16}
              label={`${arm.name} dans son skin ${skin.name}, à faire tourner en glissant`}
              fallback={
                <span className="absolute inset-0 flex items-center justify-center">
                  <WeaponIcon model={arm.model} className="h-160" />
                </span>
              }
              className="size-full"
            />
            <div className="pointer-events-none absolute inset-x-24 top-16 flex flex-col gap-8" style={toneStyle(skin.rarity)}>
              <span className="font-pixel text-2xs leading-none tracking-[var(--track-wide)] text-(--tone) uppercase">{SKIN_RARITIES[skin.rarity].label}</span>
              <span className="font-display text-3xl leading-none tracking-[var(--track-tight)] text-text uppercase [text-shadow:var(--px-lift)]">
                {skin.name}
              </span>
              <span className="flex items-center gap-12 text-md text-text-dim [text-shadow:var(--px-lift)]">
                {applies}
                <SkinBadges skin={skin} />
              </span>
            </div>
          </div>
          <BuyBar label="Prix" price={owned ? null : price}>
            <BuyButton
              label="Acheter"
              size="md"
              price={price}
              roy={player.profile.roy}
              onClick={() => setAsking(true)}
              held={
                owned
                  ? { action: "Équiper", worn: "Équipé", wornAlready: worn, onUse: () => player.wearSkin(skin.universal ? ALL_WEAPONS : arm.id, skin.id) }
                  : undefined
              }
            />
          </BuyBar>
        </section>
        <Panel variant="raised" texture="dither" padding="none" className="flex min-h-0 flex-col overflow-hidden">
          <div className="flex shrink-0 flex-col gap-8 px-20 pt-16 pb-12">
            <Kicker>{skins.length} skins</Kicker>
            <div className="flex items-center gap-12">
              {weapon === ALL_WEAPONS ? null : <WeaponIcon model={arm.model} className="h-20" />}
              <h2 className="truncate font-display text-2xl leading-none tracking-[var(--track-tight)] text-text uppercase">
                {weapon === ALL_WEAPONS ? "Toutes les armes" : arm.name}
              </h2>
            </div>
            <p className="text-sm text-text-dim">
              {weapon === ALL_WEAPONS ? "Achetés une fois, portés par toutes les armes." : "Cliquez un skin pour le voir sur l'arme."}
            </p>
          </div>
          <div className="scroll-quiet grid min-h-0 flex-1 grid-cols-2 content-start gap-12 overflow-y-auto px-12 pb-12">
            {skins.map((entry) => {
              const entryKey = skinKey(arm, entry)
              return (
                <SkinCard
                  key={entryKey}
                  skin={entry}
                  picture={skinFile(arm.model, entry.id, "-icon")}
                  price={skinPrice(arm, entry)}
                  owned={player.owned.skins.includes(entryKey)}
                  equipped={player.skinLoadout[entry.universal ? ALL_WEAPONS : arm.id] === entry.id}
                  selected={entry === skin}
                  onSelect={() => setPicked(entry)}
                />
              )
            })}
          </div>
        </Panel>
      </div>
      <ConfirmDialog
        open={asking}
        title="Acheter ce skin ?"
        message={`${skin.name} (${applies.toLowerCase()}) : ${formatNumber(price)} ROY`}
        confirmLabel="Acheter"
        onConfirm={buy}
        onClose={() => setAsking(false)}
      />
    </Screen>
  )
}
