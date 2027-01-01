import { KitSection } from "@/features/kit/section"
import { Kicker } from "@/components/ui/kicker"

/** The type of the interface at every size, in each of its voices. */
export const KitType = () => (
  <KitSection
    title="Typographie"
    subtitle="Bebas Neue porte les titres, Saira le texte, Share Tech Mono les chiffres ; Silkscreen et Jersey 10 apportent le pixel."
    columns={2}
  >
    <div className="flex flex-col gap-20">
      <Kicker>Kicker · Silkscreen 10 · tracking large</Kicker>
      <p className="font-display text-6xl leading-none tracking-[var(--track-tight)] uppercase">Display 112</p>
      <p className="font-display text-4xl leading-none tracking-[var(--track-tight)] uppercase">Display 48 · Niveau 27</p>
      <p className="font-display text-2xl leading-none tracking-[var(--track-tight)] uppercase">Display 28 · Reprendre ma partie</p>
      <p className="text-lg leading-tight font-semibold">Saira 18 · semi-bold : le nom d'une chose</p>
      <p className="text-base">Saira 14 : le texte courant des pages, lisible à toutes les tailles du jeu.</p>
      <p className="text-sm text-text-dim">Saira 13 atténué : les légendes, les aides, ce qui ne crie pas.</p>
    </div>
    <div className="flex flex-col gap-20">
      <Kicker>Chiffres</Kicker>
      <p className="font-mono text-md">Share Tech Mono · 0123456789 · 4 250 ROY</p>
      <p className="font-mono text-sm text-text-dim">Vague 47 / 500 · Score 12 480 · 1 h 29 min</p>
      <p className="font-pixel text-xs tracking-[var(--track)] uppercase">Silkscreen · label, badge, état</p>
      <p className="font-figure text-6xl leading-[0.8] text-roy">27 · 500 · 12480</p>
      <p className="font-figure text-4xl leading-[0.8]">×2 XP · 1 h 29</p>
    </div>
  </KitSection>
)
