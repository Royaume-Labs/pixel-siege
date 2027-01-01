import { useMemo, useState } from "react"
import type { ScreenComponentProps } from "@/app/router/screen-registry"
import { usePlayer } from "@/app/providers/player-provider"
import { CLASSES, SLOT_LEVELS } from "@/data/classes"
import { COMMON_SKIN, skinOf } from "@/data/shop/skin-offers"
import { SHOT_FINISHES } from "@/data/shop/finishes"
import { armsOf } from "@/data/shop/loadout"
import { Screen } from "@/components/layout/screen"
import { ScreenHeading } from "@/components/layout/screen-heading"
import { Panel } from "@/components/ui/panel"
import { Tabs } from "@/components/ui/tabs"
import { AppearancePanel } from "@/features/loadout/appearance-panel"
import { AttachmentPanel } from "@/features/loadout/attachment/panel"
import { ClassList, type Hand } from "@/features/loadout/class-list"
import { WeaponStage } from "@/features/loadout/weapon-stage"

const HANDS: readonly Hand[] = ["main", "side"]
const PARTS = [
  { value: "attachments", label: "Accessoires", icon: "patch" },
  { value: "appearance", label: "Apparence", icon: "star" },
] as const

/** The casier: a class among those the level opened, one of its two weapons on the stage with what is mounted on it, and on the right its attachments or its look. */
export const LoadoutScreen = (_props: ScreenComponentProps) => {
  const player = usePlayer()
  const level = player.profile.standing.level
  const [slot, setSlot] = useState(() => CLASSES.find((kit) => (SLOT_LEVELS[kit.slot - 1] ?? 0) <= level)?.slot ?? CLASSES[0]!.slot)
  const [hand, setHand] = useState<Hand>("main")
  const [part, setPart] = useState<string>("attachments")
  const kit = CLASSES.find((entry) => entry.slot === slot) ?? CLASSES[0]!
  const arms = useMemo(() => armsOf(kit), [kit])
  const at = HANDS.indexOf(hand)
  const arm = arms[at]

  const skin = useMemo(() => {
    if (!arm) return undefined
    const worn = player.skinLoadout[arm.id] ?? player.skinLoadout["*"]
    return worn && worn !== COMMON_SKIN ? skinOf(arm.model, worn) : undefined
  }, [arm, player.skinLoadout])
  const attachments = useMemo(() => (arm ? (player.attachmentLoadout[arm.id] ?? {}) : {}), [arm, player.attachmentLoadout])
  const finish = useMemo(() => SHOT_FINISHES.find((entry) => entry.id === (arm ? player.finishLoadout[arm.id] : undefined)), [arm, player.finishLoadout])
  const mounted = useMemo(() => arms.map((entry) => Object.keys(entry ? (player.attachmentLoadout[entry.id] ?? {}) : {}).length), [
    arms,
    player.attachmentLoadout,
  ])

  return (
    <Screen label="Casier" padding="none" className="px-32 pt-24 pb-16">
      <ScreenHeading
        label="Casier"
        title={kit.name}
        subtitle={`Classe ${kit.slot} sur ${CLASSES.length} · ${kit.main.name} et ${kit.side.name}, ce qu'elles portent et comment elles tirent.`}
      />
      <div className="grid min-h-0 flex-1 grid-cols-[calc(300*var(--ui-unit))_minmax(0,1fr)_calc(440*var(--ui-unit))] grid-rows-[minmax(0,1fr)] gap-24">
        <ClassList level={level} kit={kit} arms={arms} mounted={mounted} hand={hand} onSelect={setSlot} onHand={setHand} />
        {arm ? <WeaponStage arm={arm} hand={hand} skin={skin} attachments={attachments} finish={finish} /> : null}
        <Panel variant="raised" texture="dither" padding="none" className="flex min-h-0 flex-col overflow-hidden">
          <Tabs label="Partie de l'arme" look="blocks" value={part} onValueChange={setPart} items={PARTS} className="shrink-0 p-12" />
          {arm ? (
            part === "appearance" ? (
              <AppearancePanel arm={arm} className="min-h-0 flex-1" />
            ) : (
              <AttachmentPanel arm={arm} mounted={attachments} className="min-h-0 flex-1" />
            )
          ) : null}
        </Panel>
      </div>
    </Screen>
  )
}
