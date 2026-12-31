import { useCallback, useEffect, useRef, useState } from "react"
import { adoptSavedClass } from "@/app/adopt-class"
import { classWeaponNames } from "@/app/profile-run"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import type { Game } from "@/game/core/game"
import { GAME_STATES, type GameState } from "@/game/core/constants"
import type { SaveEntry } from "@/ui/hooks/use-saved-games"
import { useProfile, type AttachmentOrder, type ProfileAnswer, type TuneOrder } from "@/ui/hooks/use-profile"
import type { ClassBlockProps, ClassChange } from "@/ui/components/class-block"
import type { ClassOffer } from "@/ui/screens/end-screen"
import { classRefusal } from "@/ui/screens/class-wording"

/** What the profile of the player changes in the page: the classes, the boost, the class of a run that ended. */
export const useProgression = (
  player: ReturnType<typeof useProfile>,
  {
    game,
    state,
    savedGames,
  }: {
    game: Game | null
    state: GameState
    savedGames: readonly SaveEntry[]
  },
) => {
  const { profile, adoptClass } = player

  // A player of before: the kit of their last saved game becomes their first class, once.
  useEffect(() => {
    void adoptSavedClass(profile, savedGames, adoptClass)
  }, [profile, savedGames, adoptClass])

  // A profile that could not be read is read again on the next action: a return to the menu.
  const { failed, refresh } = player
  useEffect(() => {
    if (state === GAME_STATES.MENU && failed) void refresh()
  }, [state, failed, refresh])

  /** Why the server changed no class, as the player reads it. */
  const [classError, setClassError] = useState("")
  const said = useCallback((answer: ProfileAnswer) => setClassError(classRefusal(answer)), [])

  /** The weapon of the run to put in the class, asked once a run. */
  const [classOffer, setClassOffer] = useState<
    | (ClassOffer & {
        id: string
        rarity: number
      })
    | null
  >(null)
  const classAsked = useRef(false)
  useEffect(() => {
    if (state !== GAME_STATES.END || classAsked.current || !game) return

    const change = game.runClassChange()
    const held = profile?.classes[profile.classSlot - 1]

    if (!change || !held) return

    classAsked.current = true
    setClassOffer({ ...change, weapon: KINGDOM_ARMS[change.id]?.name ?? change.id, className: held.name })
  }, [state, game, profile])

  /** Forgets the question of the last run: the next one asks its own. */
  const forgetClassOffer = () => {
    classAsked.current = false
  }

  const answerClassOffer = (accept: boolean) => {
    const offer = classOffer
    setClassOffer(null)

    if (!accept || !offer) return

    void player
      .changeClass({
        slot: profile?.classSlot ?? 1,
        main: { id: offer.id, rarity: offer.rarity },
      })
      .then(said)
  }

  const classBlock: ClassBlockProps | undefined = profile
    ? {
        level: profile.standing.level,
        ready: profile.standing.ready,
        classes: profile.classes,
        classSlot: profile.classSlot,
        unlocked: profile.unlocks.weapons,
        onChooseSlot: (slot: number) => void player.chooseSlot(slot).then(said),
        onChangeWeapons: (change: ClassChange & { slot: number }) => void player.changeClass(change).then(said),
        onPrestige: () => void player.goPrestigious().then(said),
        error: classError,
      }
    : undefined

  /** What the casier needs of the profile: the classes, the finishes, the attachments bought, and the routes it calls. */
  const locker = {
    classes: classBlock,
    finishes: profile?.finishes,
    onWearFinish: (finish: string | null) => void player.wearFinish(finish),
    onBuyTune: async (order: TuneOrder) => {
      const purchase = await player.buyTune(order)
      // The class was paid for: its levels are the server's, read again.
      if (purchase === "paid") void refresh()
      return purchase
    },
    // A profile of before the attachments, or not read yet, owns none.
    attachments: profile?.attachments?.owned ?? [],
    onMountAttachment: (order: AttachmentOrder) => player.mountAttachment(order),
    onBuyAttachment: (attachment: string) => player.buyAttachment(attachment),
  }

  return {
    classOffer,
    answerClassOffer,
    forgetClassOffer,
    locker,
    openDifficulties: profile?.unlocks.difficulties,
    deploymentWeapons: classWeaponNames(profile),
  }
}
