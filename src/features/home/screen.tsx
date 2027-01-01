import { useCallback, useState } from "react"
import type { ScreenComponentProps } from "@/app/router/screen-registry"
import { navigate } from "@/app/router/navigation"
import { usePlayer } from "@/app/providers/player-provider"
import { useEngine } from "@/engine/port"
import { useNow } from "@/hooks/use-browser"
import { useToast } from "@/components/ui/toast-provider"
import { Screen } from "@/components/layout/screen"
import { Kicker } from "@/components/ui/kicker"
import { DIFFICULTIES } from "@/data/difficulties"
import { modeOf } from "@/data/modes"
import { PlayPanel } from "@/features/home/play-panel"
import { HeroStage } from "@/features/home/hero-stage"
import { QuestsPanel } from "@/features/home/quests-panel"
import { NewRunDialog } from "@/features/home/new-run-dialog"
import { ReleaseChip } from "@/features/home/release-chip"
import { UnlockTile } from "@/features/home/unlock-tile"
import { OperatorSlots } from "@/features/home/operator/slots"

/** The home of the player: the run to take up again, the operator, the quests of the day. */
export const HomeScreen = (_props: ScreenComponentProps) => {
  const player = usePlayer()
  const engine = useEngine()
  const { toast } = useToast()
  const now = useNow(1000)
  const [deploying, setDeploying] = useState(false)
  const [claiming, setClaiming] = useState<string | null>(null)

  const claim = useCallback(
    (id: string) => {
      const quest = player.quests.slots.find((slot) => slot.id === id)
      if (!quest || claiming) return
      setClaiming(id)
      window.setTimeout(() => {
        setClaiming(null)
        // The server counts the reward: said when it paid.
        void player.claimQuest(id).then((paid) => {
          if (paid) toast({ kicker: "Quête", title: "Récompense récupérée", detail: `+${quest.xp} XP · +${quest.roy} ROY`, tone: "roy", icon: "check" })
        })
      }, 420)
    },
    [player, claiming, toast],
  )

  const resume = () => {
    engine.playSound?.("ui-click")
    if (player.run) engine.resumeRun?.(player.run.id)
    toast({
      kicker: "Partie",
      title: player.run ? "Reprise de la partie" : "Aucune partie à reprendre",
      detail: player.run ? `Vague ${player.run.wave} · ${DIFFICULTIES[player.run.difficulty].label}` : undefined,
      tone: "siege",
      icon: "play",
    })
  }

  const markReleasesRead = () => player.notifications.filter((notice) => notice.kind === "release").forEach((notice) => player.markRead(notice.id))
  const unreadRelease = player.notifications.some((notice) => notice.kind === "release" && !notice.read)

  return (
    <Screen label="Menu principal" padding="none" className="px-32 pt-24 pb-16">
      <div className="grid min-h-0 flex-1 grid-cols-[calc(340*var(--ui-unit))_minmax(0,1fr)_calc(340*var(--ui-unit))] gap-24">
        <div className="flex min-h-0 flex-col gap-16">
          <PlayPanel grow run={player.run} onResume={resume} onNewRun={() => setDeploying(true)} onMultiplayer={() => navigate("multiplayer")} />
          <UnlockTile profile={player.profile} />
        </div>
        <HeroStage look={player.look}>
          <Kicker tone="steel" className="absolute top-16 left-12">
            Votre opérateur
          </Kicker>
          <OperatorSlots profile={player.profile} look={player.look} now={now} onOutfit={() => navigate("locker-room")} onClass={() => navigate("loadout")} />
          <ReleaseChip
            unread={unreadRelease}
            onRead={() => {
              markReleasesRead()
              navigate("updates")
            }}
            className="absolute top-40 right-12"
          />
        </HeroStage>
        <QuestsPanel series={player.quests} level={player.profile.standing.level} onClaim={claim} />
      </div>
      <NewRunDialog
        open={deploying}
        onClose={() => setDeploying(false)}
        level={player.profile.standing.level}
        hasRun={player.run !== null}
        onDeploy={(difficulty, mode) => {
          engine.startRun?.(difficulty, mode)
          setDeploying(false)
          toast({
            kicker: "Déploiement",
            title: "La partie démarre",
            detail: `${DIFFICULTIES[difficulty].label} · ${modeOf(mode).name}`,
            tone: "siege",
            icon: "play",
          })
        }}
      />
    </Screen>
  )
}
