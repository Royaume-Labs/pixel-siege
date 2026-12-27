import { deepFreeze } from '../../../shared/utils/deep-freeze.ts'
import { ABYSSAL_ZOMBIE } from './abyssal.ts'
import { ALBINO_ZOMBIE } from './albino.ts'
import { ALPHA_ZOMBIE } from './alpha.ts'
import { ANCIENT_ZOMBIE } from './ancient.ts'
import { AQUATIC_ZOMBIE } from './aquatic.ts'
import { ARMORED_ZOMBIE } from './armored.ts'
import { ASHEN_ZOMBIE } from './ashen.ts'
import { BIOCHEMICAL_ZOMBIE } from './biochemical.ts'
import { BLIND_ZOMBIE } from './blind.ts'
import { BLIZZARD_ZOMBIE } from './blizzard.ts'
import { BLOATED_ZOMBIE } from './bloated.ts'
import { BLOOMING_ZOMBIE } from './blooming.ts'
import { BONY_ZOMBIE } from './bony.ts'
import { BURNING_ZOMBIE } from './burning.ts'
import { BURNT_ZOMBIE } from './burnt.ts'
import { CARNIVOROUS_ZOMBIE } from './carnivorous.ts'
import { CAVE_ZOMBIE } from './cave.ts'
import { CHAINED_ZOMBIE } from './chained.ts'
import { CHROMATIC_ZOMBIE } from './chromatic.ts'
import { CORAL_ZOMBIE } from './coral.ts'
import { CORRUPTED_ZOMBIE } from './corrupted.ts'
import { CRACKED_ZOMBIE } from './cracked.ts'
import { CRACKED_ICE_ZOMBIE } from './cracked-ice.ts'
import { CRAWLING_ZOMBIE } from './crawling.ts'
import { CRYSTAL_ZOMBIE } from './crystal.ts'
import { DARK_ZOMBIE } from './dark.ts'
import { DEVOURER_ZOMBIE } from './devourer.ts'
import { DUNE_ZOMBIE } from './dune.ts'
import { EGG_SACS_ZOMBIE } from './egg-sacs.ts'
import { ELECTRIC_ZOMBIE } from './electric.ts'
import { ETHEREAL_ZOMBIE } from './ethereal.ts'
import { FLESHY_ZOMBIE } from './fleshy.ts'
import { FRAGMENTED_ZOMBIE } from './fragmented.ts'
import { FROZEN_ZOMBIE } from './frozen.ts'
import { FUNGAL_ZOMBIE } from './fungal.ts'
import { GOLD_ZOMBIE } from './gold.ts'
import { GEL_ZOMBIE } from './gel.ts'
import { GEODE_ZOMBIE } from './geode.ts'
import { GRAVEL_ZOMBIE } from './gravel.ts'
import { HEMATIC_ZOMBIE } from './hematic.ts'
import { HIVE_ZOMBIE } from './hive.ts'
import { HORNED_ZOMBIE } from './horned.ts'
import { HYBRID_ZOMBIE } from './hybrid.ts'
import { INDUSTRIAL_ZOMBIE } from './industrial.ts'
import { INSECTOID_ZOMBIE } from './insectoid.ts'
import { LACERATED_ZOMBIE } from './lacerated.ts'
import { LITHIC_ZOMBIE } from './lithic.ts'
import { LUMINOUS_ZOMBIE } from './luminous.ts'
import { MAGNETIC_ZOMBIE } from './magnetic.ts'
import { MANY_EYED_ZOMBIE } from './many-eyed.ts'
import { METAMORPH_ZOMBIE } from './metamorph.ts'
import { MIRROR_ZOMBIE } from './mirror.ts'
import { MUTANT_ZOMBIE } from './mutant.ts'
import { MYCELIUM_ZOMBIE } from './mycelium.ts'
import { NEBULOUS_ZOMBIE } from './nebulous.ts'
import { NECROTIC_ZOMBIE } from './necrotic.ts'
import { PARASITE_ZOMBIE } from './parasite.ts'
import { POLYMORPH_ZOMBIE } from './polymorph.ts'
import { PUTRID_ZOMBIE } from './putrid.ts'
import { RADIOACTIVE_ZOMBIE } from './radioactive.ts'
import { REGENERATING_ZOMBIE } from './regenerating.ts'
import { RESIN_ZOMBIE } from './resin.ts'
import { ROOT_ZOMBIE } from './root.ts'
import { RUNIC_ZOMBIE } from './runic.ts'
import { RUNNER_ZOMBIE } from './runner.ts'
import { SANDY_ZOMBIE } from './sandy.ts'
import { SCRAP_ZOMBIE } from './scrap.ts'
import { SCREAMER_ZOMBIE } from './screamer.ts'
import { SERPENT_ZOMBIE } from './serpent.ts'
import { SKINNED_ZOMBIE } from './skinned.ts'
import { SLIMY_ZOMBIE } from './slimy.ts'
import { SMOKING_ZOMBIE } from './smoking.ts'
import { SPECTRAL_ZOMBIE } from './spectral.ts'
import { STANDARD_ZOMBIE } from './standard.ts'
import { STORMY_ZOMBIE } from './stormy.ts'
import { SWAMP_ZOMBIE } from './swamp.ts'
import { SWARM_ZOMBIE } from './swarm.ts'
import { TAR_ZOMBIE } from './tar.ts'
import { THORNY_ZOMBIE } from './thorny.ts'
import { THORNY_PLUS_ZOMBIE } from './thorny-plus.ts'
import { TOXIC_ZOMBIE } from './toxic.ts'
import { VEGETAL_ZOMBIE } from './vegetal.ts'
import { VOLATILE_ZOMBIE } from './volatile.ts'
import { VOLCANIC_ZOMBIE } from './volcanic.ts'
import { WINGED_ZOMBIE } from './winged.ts'
import { KING_ZOMBIE } from './king.ts'
import { TIGER_ZOMBIE } from './tiger.ts'
import type { ZombieSpec } from './zombie-spec.ts'

export type { ZombieAttack, ZombieSpec } from './zombie-spec.ts'

/** Keyed by enemy kind, which is also the name of the model file. */
export const ZOMBIES = deepFreeze({
  'zombie-standard': STANDARD_ZOMBIE,
  'zombie-runner': RUNNER_ZOMBIE,
  'zombie-armored': ARMORED_ZOMBIE,
  'zombie-mutant': MUTANT_ZOMBIE,
  'zombie-screamer': SCREAMER_ZOMBIE,
  'zombie-fleshy': FLESHY_ZOMBIE,
  'zombie-lacerated': LACERATED_ZOMBIE,
  'zombie-putrid': PUTRID_ZOMBIE,
  'zombie-bony': BONY_ZOMBIE,
  'zombie-crawling': CRAWLING_ZOMBIE,
  'zombie-blind': BLIND_ZOMBIE,
  'zombie-bloated': BLOATED_ZOMBIE,
  'zombie-skinned': SKINNED_ZOMBIE,
  'zombie-egg-sacs': EGG_SACS_ZOMBIE,
  'zombie-frozen': FROZEN_ZOMBIE,
  'zombie-burnt': BURNT_ZOMBIE,
  'zombie-burning': BURNING_ZOMBIE,
  'zombie-fungal': FUNGAL_ZOMBIE,
  'zombie-gold': GOLD_ZOMBIE,
  'zombie-thorny': THORNY_ZOMBIE,
  'zombie-vegetal': VEGETAL_ZOMBIE,
  'zombie-parasite': PARASITE_ZOMBIE,
  'zombie-root': ROOT_ZOMBIE,
  'zombie-slimy': SLIMY_ZOMBIE,
  'zombie-winged': WINGED_ZOMBIE,
  'zombie-cracked-ice': CRACKED_ICE_ZOMBIE,
  'zombie-aquatic': AQUATIC_ZOMBIE,
  'zombie-blooming': BLOOMING_ZOMBIE,
  'zombie-sandy': SANDY_ZOMBIE,
  'zombie-ashen': ASHEN_ZOMBIE,
  'zombie-dune': DUNE_ZOMBIE,
  'zombie-swamp': SWAMP_ZOMBIE,
  'zombie-cracked': CRACKED_ZOMBIE,
  'zombie-toxic': TOXIC_ZOMBIE,
  'zombie-corrupted': CORRUPTED_ZOMBIE,
  'zombie-gel': GEL_ZOMBIE,
  'zombie-electric': ELECTRIC_ZOMBIE,
  'zombie-radioactive': RADIOACTIVE_ZOMBIE,
  'zombie-crystal': CRYSTAL_ZOMBIE,
  'zombie-geode': GEODE_ZOMBIE,
  'zombie-mycelium': MYCELIUM_ZOMBIE,
  'zombie-volcanic': VOLCANIC_ZOMBIE,
  'zombie-tar': TAR_ZOMBIE,
  'zombie-resin': RESIN_ZOMBIE,
  'zombie-magnetic': MAGNETIC_ZOMBIE,
  'zombie-biochemical': BIOCHEMICAL_ZOMBIE,
  'zombie-hybrid': HYBRID_ZOMBIE,
  'zombie-regenerating': REGENERATING_ZOMBIE,
  'zombie-hive': HIVE_ZOMBIE,
  'zombie-swarm': SWARM_ZOMBIE,
  'zombie-devourer': DEVOURER_ZOMBIE,
  'zombie-serpent': SERPENT_ZOMBIE,
  'zombie-gravel': GRAVEL_ZOMBIE,
  'zombie-metamorph': METAMORPH_ZOMBIE,
  'zombie-polymorph': POLYMORPH_ZOMBIE,
  'zombie-necrotic': NECROTIC_ZOMBIE,
  'zombie-horned': HORNED_ZOMBIE,
  'zombie-insectoid': INSECTOID_ZOMBIE,
  'zombie-cave': CAVE_ZOMBIE,
  'zombie-coral': CORAL_ZOMBIE,
  'zombie-lithic': LITHIC_ZOMBIE,
  'zombie-scrap': SCRAP_ZOMBIE,
  'zombie-industrial': INDUSTRIAL_ZOMBIE,
  'zombie-chained': CHAINED_ZOMBIE,
  'zombie-many-eyed': MANY_EYED_ZOMBIE,
  'zombie-carnivorous': CARNIVOROUS_ZOMBIE,
  'zombie-hematic': HEMATIC_ZOMBIE,
  'zombie-fragmented': FRAGMENTED_ZOMBIE,
  'zombie-ancient': ANCIENT_ZOMBIE,
  'zombie-nebulous': NEBULOUS_ZOMBIE,
  'zombie-ethereal': ETHEREAL_ZOMBIE,
  'zombie-spectral': SPECTRAL_ZOMBIE,
  'zombie-dark': DARK_ZOMBIE,
  'zombie-mirror': MIRROR_ZOMBIE,
  'zombie-albino': ALBINO_ZOMBIE,
  'zombie-luminous': LUMINOUS_ZOMBIE,
  'zombie-stormy': STORMY_ZOMBIE,
  'zombie-blizzard': BLIZZARD_ZOMBIE,
  'zombie-smoking': SMOKING_ZOMBIE,
  'zombie-runic': RUNIC_ZOMBIE,
  'zombie-thorny-plus': THORNY_PLUS_ZOMBIE,
  'zombie-volatile': VOLATILE_ZOMBIE,
  'zombie-chromatic': CHROMATIC_ZOMBIE,
  'zombie-alpha': ALPHA_ZOMBIE,
  'zombie-abyssal': ABYSSAL_ZOMBIE,
  'zombie-king': KING_ZOMBIE,
  'zombie-tiger': TIGER_ZOMBIE,
}) satisfies Readonly<Record<string, ZombieSpec>>

export type ZombieKind = keyof typeof ZOMBIES
