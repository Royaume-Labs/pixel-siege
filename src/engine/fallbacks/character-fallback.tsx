import { VoxelMannequin } from "@/engine/fallbacks/voxel-mannequin"
import { cn } from "@/lib/cn"

export interface CharacterFallbackProps {
  className?: string
  note?: string
  vox?: number
  feet?: string
}

/** What the slot of a soldier shows until the game brings its model: a mannequin on the grid of the workbench. */
export const CharacterFallback = ({ className, note = "Emplacement du modèle 3D", vox = 16, feet = "56%" }: CharacterFallbackProps) => (
  <div
    className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
    style={{ "--vox": `calc(${vox} * var(--ui-unit))` } as React.CSSProperties}
  >
    <div className="absolute inset-0 perspective-[2400px]" style={{ perspectiveOrigin: "50% 40%" }}>
      <div
        className="absolute left-1/2 size-[calc(28*var(--vox))] -translate-x-1/2 -translate-y-1/2 transform-3d"
        style={{
          top: feet,
          transform: "rotateX(78deg)",
          backgroundImage: "var(--px-texture-grid), radial-gradient(ellipse at center, rgb(240 32 48 / 0.3), transparent 55%)",
          backgroundSize: "calc(28*var(--ui-unit)) calc(28*var(--ui-unit)), 100% 100%",
          maskImage: "radial-gradient(ellipse 42% 50% at center, black 18%, transparent 60%)",
          WebkitMaskImage: "radial-gradient(ellipse 42% 50% at center, black 18%, transparent 60%)",
        }}
      />
      <div className="absolute left-1/2 h-[calc(6*var(--vox))] w-[calc(4*var(--vox))] -translate-x-1/2 animate-float transform-3d" style={{ top: feet }}>
        <VoxelMannequin />
      </div>
    </div>
    <span className="absolute top-16 right-12 font-pixel text-2xs tracking-[var(--track)] text-text-faint uppercase">{note}</span>
  </div>
)
