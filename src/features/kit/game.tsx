import { BOOSTS } from "@/data/boosts"
import { DIFFICULTY_LIST } from "@/data/difficulties"
import { QUEST_BANK } from "@/data/quests"
import { CurrencyAmount } from "@/components/game/currency-amount"
import { BoostChip } from "@/components/game/boost-chip"
import { DifficultyTile } from "@/components/game/difficulty-tile"
import { QuestCard } from "@/components/game/quest-card"
import { RewardChips } from "@/components/game/reward-chips"
import { UnlockCondition } from "@/components/game/unlock-condition"
import { useToast } from "@/components/ui/toast-provider"
import { useNow } from "@/hooks/use-browser"
import { KitSection, KitRow } from "@/features/kit/section"

export const KitGame = () => {
  const { toast } = useToast()
  const now = useNow(1000)
  const quests = QUEST_BANK.slice(0, 4).map((quest, index) => ({
    ...quest,
    progress:
      [
        Math.round(quest.goal * 0.4),
        quest.goal,
        0,
        Math.round(quest.goal * 0.8),
      ][index] ?? 0,
    claimed: false,
  }))
  return (
    <KitSection title="Composants du jeu" subtitle="Ce que les écrans assemblent : une quête, une difficulté, une somme, un déblocage." columns={3}>
      <div className="col-span-2 grid grid-cols-2 gap-12">
        {quests.map((quest) => (
          <QuestCard key={quest.id} quest={quest} onClaim={() => toast({ title: "Récompense récupérée", tone: "roy", icon: "check" })} />
        ))}
      </div>
      <div className="flex flex-col gap-24">
        <KitRow label="Sommes">
          <CurrencyAmount amount={4250} size="lg" />
          <CurrencyAmount amount={150} kind="xp" sign />
        </KitRow>
        <KitRow label="Récompenses">
          <RewardChips
            rewards={[
              { kind: "xp", amount: 800 },
              { kind: "roy", amount: 500 },
            ]}
          />
        </KitRow>
        <KitRow label="Déblocage">
          <UnlockCondition level={10} current={27} />
          <UnlockCondition level={45} current={27} />
        </KitRow>
        <KitRow label="Boost">
          <BoostChip running={{ id: "xp-60", endsAt: now + 89 * 60_000 }} stock={[{ id: "xp-30", count: 2 }]} now={now} onClick={() => undefined} />
          <BoostChip running={null} stock={[{ id: "xp-180", count: 1 }]} now={now} />
        </KitRow>
        <div className="font-mono text-xs text-text-faint">{BOOSTS["xp-30"].price} ROY · 30 min</div>
      </div>
      <div className="col-span-3 grid grid-cols-4 gap-12">
        {DIFFICULTY_LIST.map((difficulty) => (
          <DifficultyTile key={difficulty.id} difficulty={difficulty} selected={difficulty.id === "hard"} level={27} onSelect={() => undefined} />
        ))}
      </div>
    </KitSection>
  )
}
