import { deepFreeze } from "@/shared/utils/deep-freeze"
import { ABYSSAL_ZOMBIE } from "@/game/data/zombies/abyssal"
import { ALBINO_ZOMBIE } from "@/game/data/zombies/albino"
import { ALPHA_ZOMBIE } from "@/game/data/zombies/alpha"
import { ANCIENT_ZOMBIE } from "@/game/data/zombies/ancient"
import { AQUATIC_ZOMBIE } from "@/game/data/zombies/aquatic"
import { ARMORED_ZOMBIE } from "@/game/data/zombies/armored"
import { ASHEN_ZOMBIE } from "@/game/data/zombies/ashen"
import { BIOCHEMICAL_ZOMBIE } from "@/game/data/zombies/biochemical"
import { BLIND_ZOMBIE } from "@/game/data/zombies/blind"
import { BLIZZARD_ZOMBIE } from "@/game/data/zombies/blizzard"
import { BLOATED_ZOMBIE } from "@/game/data/zombies/bloated"
import { BLOOMING_ZOMBIE } from "@/game/data/zombies/blooming"
import { BONY_ZOMBIE } from "@/game/data/zombies/bony"
import { BURNING_ZOMBIE } from "@/game/data/zombies/burning"
import { BURNT_ZOMBIE } from "@/game/data/zombies/burnt"
import { CARNIVOROUS_ZOMBIE } from "@/game/data/zombies/carnivorous"
import { CAVE_ZOMBIE } from "@/game/data/zombies/cave"
import { CHAINED_ZOMBIE } from "@/game/data/zombies/chained"
import { CHROMATIC_ZOMBIE } from "@/game/data/zombies/chromatic"
import { CORAL_ZOMBIE } from "@/game/data/zombies/coral"
import { CORRUPTED_ZOMBIE } from "@/game/data/zombies/corrupted"
import { CRACKED_ZOMBIE } from "@/game/data/zombies/cracked"
import { CRACKED_ICE_ZOMBIE } from "@/game/data/zombies/cracked-ice"
import { CRAWLING_ZOMBIE } from "@/game/data/zombies/crawling"
import { CRYSTAL_ZOMBIE } from "@/game/data/zombies/crystal"
import { DARK_ZOMBIE } from "@/game/data/zombies/dark"
import { DEVOURER_ZOMBIE } from "@/game/data/zombies/devourer"
import { DUNE_ZOMBIE } from "@/game/data/zombies/dune"
import { EGG_SACS_ZOMBIE } from "@/game/data/zombies/egg-sacs"
import { ELECTRIC_ZOMBIE } from "@/game/data/zombies/electric"
import { ETHEREAL_ZOMBIE } from "@/game/data/zombies/ethereal"
import { FLESHY_ZOMBIE } from "@/game/data/zombies/fleshy"
import { FRAGMENTED_ZOMBIE } from "@/game/data/zombies/fragmented"
import { FROZEN_ZOMBIE } from "@/game/data/zombies/frozen"
import { FUNGAL_ZOMBIE } from "@/game/data/zombies/fungal"
import { GOLD_ZOMBIE, GOLD_ZOMBIE_KIND } from "@/game/data/zombies/gold"
import { GEL_ZOMBIE } from "@/game/data/zombies/gel"
import { GEODE_ZOMBIE } from "@/game/data/zombies/geode"
import { GRAVEL_ZOMBIE } from "@/game/data/zombies/gravel"
import { HEMATIC_ZOMBIE } from "@/game/data/zombies/hematic"
import { HIVE_ZOMBIE } from "@/game/data/zombies/hive"
import { HORNED_ZOMBIE } from "@/game/data/zombies/horned"
import { HYBRID_ZOMBIE } from "@/game/data/zombies/hybrid"
import { INDUSTRIAL_ZOMBIE } from "@/game/data/zombies/industrial"
import { INSECTOID_ZOMBIE } from "@/game/data/zombies/insectoid"
import { LACERATED_ZOMBIE } from "@/game/data/zombies/lacerated"
import { LITHIC_ZOMBIE } from "@/game/data/zombies/lithic"
import { LUMINOUS_ZOMBIE } from "@/game/data/zombies/luminous"
import { MAGNETIC_ZOMBIE } from "@/game/data/zombies/magnetic"
import { MANY_EYED_ZOMBIE } from "@/game/data/zombies/many-eyed"
import { METAMORPH_ZOMBIE } from "@/game/data/zombies/metamorph"
import { MIRROR_ZOMBIE } from "@/game/data/zombies/mirror"
import { MUTANT_ZOMBIE } from "@/game/data/zombies/mutant"
import { MYCELIUM_ZOMBIE } from "@/game/data/zombies/mycelium"
import { NEBULOUS_ZOMBIE } from "@/game/data/zombies/nebulous"
import { NECROTIC_ZOMBIE } from "@/game/data/zombies/necrotic"
import { PARASITE_ZOMBIE } from "@/game/data/zombies/parasite"
import { POLYMORPH_ZOMBIE } from "@/game/data/zombies/polymorph"
import { PUTRID_ZOMBIE } from "@/game/data/zombies/putrid"
import { RADIOACTIVE_ZOMBIE } from "@/game/data/zombies/radioactive"
import { REGENERATING_ZOMBIE } from "@/game/data/zombies/regenerating"
import { RESIN_ZOMBIE } from "@/game/data/zombies/resin"
import { ROOT_ZOMBIE } from "@/game/data/zombies/root"
import { RUNIC_ZOMBIE } from "@/game/data/zombies/runic"
import { RUNNER_ZOMBIE } from "@/game/data/zombies/runner"
import { SANDY_ZOMBIE } from "@/game/data/zombies/sandy"
import { SCRAP_ZOMBIE } from "@/game/data/zombies/scrap"
import { SCREAMER_ZOMBIE } from "@/game/data/zombies/screamer"
import { SERPENT_ZOMBIE } from "@/game/data/zombies/serpent"
import { SKINNED_ZOMBIE } from "@/game/data/zombies/skinned"
import { SLIMY_ZOMBIE } from "@/game/data/zombies/slimy"
import { SMOKING_ZOMBIE } from "@/game/data/zombies/smoking"
import { SPECTRAL_ZOMBIE } from "@/game/data/zombies/spectral"
import { STANDARD_ZOMBIE } from "@/game/data/zombies/standard"
import { STORMY_ZOMBIE } from "@/game/data/zombies/stormy"
import { SWAMP_ZOMBIE } from "@/game/data/zombies/swamp"
import { SWARM_ZOMBIE } from "@/game/data/zombies/swarm"
import { TAR_ZOMBIE } from "@/game/data/zombies/tar"
import { THORNY_ZOMBIE } from "@/game/data/zombies/thorny"
import { THORNY_PLUS_ZOMBIE } from "@/game/data/zombies/thorny-plus"
import { TOXIC_ZOMBIE } from "@/game/data/zombies/toxic"
import { VEGETAL_ZOMBIE } from "@/game/data/zombies/vegetal"
import { VOLATILE_ZOMBIE } from "@/game/data/zombies/volatile"
import { VOLCANIC_ZOMBIE } from "@/game/data/zombies/volcanic"
import { WINGED_ZOMBIE } from "@/game/data/zombies/winged"
import { KING_ZOMBIE } from "@/game/data/zombies/king"
import { TIGER_ZOMBIE } from "@/game/data/zombies/tiger"
import type { ZombieSpec } from "@/game/data/zombies/zombie-spec"

export type { ZombieAttack, ZombieSpec } from "@/game/data/zombies/zombie-spec"

/** Keyed by enemy kind, which is also the name of the model file. */
export const ZOMBIES = deepFreeze({
  "zombie-standard": STANDARD_ZOMBIE,
  "zombie-runner": RUNNER_ZOMBIE,
  "zombie-armored": ARMORED_ZOMBIE,
  "zombie-mutant": MUTANT_ZOMBIE,
  "zombie-screamer": SCREAMER_ZOMBIE,
  "zombie-fleshy": FLESHY_ZOMBIE,
  "zombie-lacerated": LACERATED_ZOMBIE,
  "zombie-putrid": PUTRID_ZOMBIE,
  "zombie-bony": BONY_ZOMBIE,
  "zombie-crawling": CRAWLING_ZOMBIE,
  "zombie-blind": BLIND_ZOMBIE,
  "zombie-bloated": BLOATED_ZOMBIE,
  "zombie-skinned": SKINNED_ZOMBIE,
  "zombie-egg-sacs": EGG_SACS_ZOMBIE,
  "zombie-frozen": FROZEN_ZOMBIE,
  "zombie-burnt": BURNT_ZOMBIE,
  "zombie-burning": BURNING_ZOMBIE,
  "zombie-fungal": FUNGAL_ZOMBIE,
  [GOLD_ZOMBIE_KIND]: GOLD_ZOMBIE,
  "zombie-thorny": THORNY_ZOMBIE,
  "zombie-vegetal": VEGETAL_ZOMBIE,
  "zombie-parasite": PARASITE_ZOMBIE,
  "zombie-root": ROOT_ZOMBIE,
  "zombie-slimy": SLIMY_ZOMBIE,
  "zombie-winged": WINGED_ZOMBIE,
  "zombie-cracked-ice": CRACKED_ICE_ZOMBIE,
  "zombie-aquatic": AQUATIC_ZOMBIE,
  "zombie-blooming": BLOOMING_ZOMBIE,
  "zombie-sandy": SANDY_ZOMBIE,
  "zombie-ashen": ASHEN_ZOMBIE,
  "zombie-dune": DUNE_ZOMBIE,
  "zombie-swamp": SWAMP_ZOMBIE,
  "zombie-cracked": CRACKED_ZOMBIE,
  "zombie-toxic": TOXIC_ZOMBIE,
  "zombie-corrupted": CORRUPTED_ZOMBIE,
  "zombie-gel": GEL_ZOMBIE,
  "zombie-electric": ELECTRIC_ZOMBIE,
  "zombie-radioactive": RADIOACTIVE_ZOMBIE,
  "zombie-crystal": CRYSTAL_ZOMBIE,
  "zombie-geode": GEODE_ZOMBIE,
  "zombie-mycelium": MYCELIUM_ZOMBIE,
  "zombie-volcanic": VOLCANIC_ZOMBIE,
  "zombie-tar": TAR_ZOMBIE,
  "zombie-resin": RESIN_ZOMBIE,
  "zombie-magnetic": MAGNETIC_ZOMBIE,
  "zombie-biochemical": BIOCHEMICAL_ZOMBIE,
  "zombie-hybrid": HYBRID_ZOMBIE,
  "zombie-regenerating": REGENERATING_ZOMBIE,
  "zombie-hive": HIVE_ZOMBIE,
  "zombie-swarm": SWARM_ZOMBIE,
  "zombie-devourer": DEVOURER_ZOMBIE,
  "zombie-serpent": SERPENT_ZOMBIE,
  "zombie-gravel": GRAVEL_ZOMBIE,
  "zombie-metamorph": METAMORPH_ZOMBIE,
  "zombie-polymorph": POLYMORPH_ZOMBIE,
  "zombie-necrotic": NECROTIC_ZOMBIE,
  "zombie-horned": HORNED_ZOMBIE,
  "zombie-insectoid": INSECTOID_ZOMBIE,
  "zombie-cave": CAVE_ZOMBIE,
  "zombie-coral": CORAL_ZOMBIE,
  "zombie-lithic": LITHIC_ZOMBIE,
  "zombie-scrap": SCRAP_ZOMBIE,
  "zombie-industrial": INDUSTRIAL_ZOMBIE,
  "zombie-chained": CHAINED_ZOMBIE,
  "zombie-many-eyed": MANY_EYED_ZOMBIE,
  "zombie-carnivorous": CARNIVOROUS_ZOMBIE,
  "zombie-hematic": HEMATIC_ZOMBIE,
  "zombie-fragmented": FRAGMENTED_ZOMBIE,
  "zombie-ancient": ANCIENT_ZOMBIE,
  "zombie-nebulous": NEBULOUS_ZOMBIE,
  "zombie-ethereal": ETHEREAL_ZOMBIE,
  "zombie-spectral": SPECTRAL_ZOMBIE,
  "zombie-dark": DARK_ZOMBIE,
  "zombie-mirror": MIRROR_ZOMBIE,
  "zombie-albino": ALBINO_ZOMBIE,
  "zombie-luminous": LUMINOUS_ZOMBIE,
  "zombie-stormy": STORMY_ZOMBIE,
  "zombie-blizzard": BLIZZARD_ZOMBIE,
  "zombie-smoking": SMOKING_ZOMBIE,
  "zombie-runic": RUNIC_ZOMBIE,
  "zombie-thorny-plus": THORNY_PLUS_ZOMBIE,
  "zombie-volatile": VOLATILE_ZOMBIE,
  "zombie-chromatic": CHROMATIC_ZOMBIE,
  "zombie-alpha": ALPHA_ZOMBIE,
  "zombie-abyssal": ABYSSAL_ZOMBIE,
  "zombie-king": KING_ZOMBIE,
  "zombie-tiger": TIGER_ZOMBIE,
}) satisfies Readonly<Record<string, ZombieSpec>>

export type ZombieKind = keyof typeof ZOMBIES
