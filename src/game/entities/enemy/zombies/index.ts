import type { ZombieKind } from '../../../data/zombies/index.ts'
import type { EnemyOptions } from '../enemy.ts'
import { AbyssalZombie } from './abyssal-zombie.ts'
import { AlbinoZombie } from './albino-zombie.ts'
import { AlphaZombie } from './alpha-zombie.ts'
import { AncientZombie } from './ancient-zombie.ts'
import { AquaticZombie } from './aquatic-zombie.ts'
import { ArmoredZombie } from './armored-zombie.ts'
import { AshenZombie } from './ashen-zombie.ts'
import { BiochemicalZombie } from './biochemical-zombie.ts'
import { BlindZombie } from './blind-zombie.ts'
import { BlizzardZombie } from './blizzard-zombie.ts'
import { BloatedZombie } from './bloated-zombie.ts'
import { BloomingZombie } from './blooming-zombie.ts'
import { BonyZombie } from './bony-zombie.ts'
import { BurningZombie } from './burning-zombie.ts'
import { BurntZombie } from './burnt-zombie.ts'
import { CarnivorousZombie } from './carnivorous-zombie.ts'
import { CaveZombie } from './cave-zombie.ts'
import { ChainedZombie } from './chained-zombie.ts'
import { ChromaticZombie } from './chromatic-zombie.ts'
import { CoralZombie } from './coral-zombie.ts'
import { CorruptedZombie } from './corrupted-zombie.ts'
import { CrackedZombie } from './cracked-zombie.ts'
import { CrackedIceZombie } from './cracked-ice-zombie.ts'
import { CrawlingZombie } from './crawling-zombie.ts'
import { CrystalZombie } from './crystal-zombie.ts'
import { DarkZombie } from './dark-zombie.ts'
import { DevourerZombie } from './devourer-zombie.ts'
import { DuneZombie } from './dune-zombie.ts'
import { EggSacsZombie } from './egg-sacs-zombie.ts'
import { ElectricZombie } from './electric-zombie.ts'
import { EtherealZombie } from './ethereal-zombie.ts'
import { FleshyZombie } from './fleshy-zombie.ts'
import { FragmentedZombie } from './fragmented-zombie.ts'
import { FrozenZombie } from './frozen-zombie.ts'
import { FungalZombie } from './fungal-zombie.ts'
import { GelZombie } from './gel-zombie.ts'
import { GoldZombie } from './gold-zombie.ts'
import { GeodeZombie } from './geode-zombie.ts'
import { GravelZombie } from './gravel-zombie.ts'
import { HematicZombie } from './hematic-zombie.ts'
import { HiveZombie } from './hive-zombie.ts'
import { HornedZombie } from './horned-zombie.ts'
import { HybridZombie } from './hybrid-zombie.ts'
import { IndustrialZombie } from './industrial-zombie.ts'
import { InsectoidZombie } from './insectoid-zombie.ts'
import { LaceratedZombie } from './lacerated-zombie.ts'
import { LithicZombie } from './lithic-zombie.ts'
import { LuminousZombie } from './luminous-zombie.ts'
import { MagneticZombie } from './magnetic-zombie.ts'
import { ManyEyedZombie } from './many-eyed-zombie.ts'
import { MetamorphZombie } from './metamorph-zombie.ts'
import { MirrorZombie } from './mirror-zombie.ts'
import { MutantZombie } from './mutant-zombie.ts'
import { MyceliumZombie } from './mycelium-zombie.ts'
import { NebulousZombie } from './nebulous-zombie.ts'
import { NecroticZombie } from './necrotic-zombie.ts'
import { ParasiteZombie } from './parasite-zombie.ts'
import { PolymorphZombie } from './polymorph-zombie.ts'
import { PutridZombie } from './putrid-zombie.ts'
import { RadioactiveZombie } from './radioactive-zombie.ts'
import { RegeneratingZombie } from './regenerating-zombie.ts'
import { ResinZombie } from './resin-zombie.ts'
import { RootZombie } from './root-zombie.ts'
import { RunicZombie } from './runic-zombie.ts'
import { RunnerZombie } from './runner-zombie.ts'
import { SandyZombie } from './sandy-zombie.ts'
import { ScrapZombie } from './scrap-zombie.ts'
import { ScreamerZombie } from './screamer-zombie.ts'
import { SerpentZombie } from './serpent-zombie.ts'
import { SkinnedZombie } from './skinned-zombie.ts'
import { SlimyZombie } from './slimy-zombie.ts'
import { SmokingZombie } from './smoking-zombie.ts'
import { SpectralZombie } from './spectral-zombie.ts'
import { StandardZombie } from './standard-zombie.ts'
import { StormyZombie } from './stormy-zombie.ts'
import { SwampZombie } from './swamp-zombie.ts'
import { SwarmZombie } from './swarm-zombie.ts'
import { TarZombie } from './tar-zombie.ts'
import { ThornyZombie } from './thorny-zombie.ts'
import { ThornyPlusZombie } from './thorny-plus-zombie.ts'
import { ToxicZombie } from './toxic-zombie.ts'
import { VegetalZombie } from './vegetal-zombie.ts'
import { VolatileZombie } from './volatile-zombie.ts'
import { VolcanicZombie } from './volcanic-zombie.ts'
import { WingedZombie } from './winged-zombie.ts'
import { KingZombie } from './king-zombie.ts'
import { TigerZombie } from './tiger-zombie.ts'
import type { Zombie } from './zombie.ts'

export { KingZombie } from './king-zombie.ts'
export { TigerZombie } from './tiger-zombie.ts'
export { Zombie } from './zombie.ts'

export const ZOMBIE_CLASSES: Readonly<Record<ZombieKind, new (options: EnemyOptions) => Zombie>> = Object.freeze({
  'zombie-standard': StandardZombie,
  'zombie-runner': RunnerZombie,
  'zombie-armored': ArmoredZombie,
  'zombie-mutant': MutantZombie,
  'zombie-screamer': ScreamerZombie,
  'zombie-fleshy': FleshyZombie,
  'zombie-lacerated': LaceratedZombie,
  'zombie-putrid': PutridZombie,
  'zombie-bony': BonyZombie,
  'zombie-crawling': CrawlingZombie,
  'zombie-blind': BlindZombie,
  'zombie-bloated': BloatedZombie,
  'zombie-skinned': SkinnedZombie,
  'zombie-egg-sacs': EggSacsZombie,
  'zombie-frozen': FrozenZombie,
  'zombie-burnt': BurntZombie,
  'zombie-burning': BurningZombie,
  'zombie-fungal': FungalZombie,
  'zombie-gold': GoldZombie,
  'zombie-thorny': ThornyZombie,
  'zombie-vegetal': VegetalZombie,
  'zombie-parasite': ParasiteZombie,
  'zombie-root': RootZombie,
  'zombie-slimy': SlimyZombie,
  'zombie-winged': WingedZombie,
  'zombie-cracked-ice': CrackedIceZombie,
  'zombie-aquatic': AquaticZombie,
  'zombie-blooming': BloomingZombie,
  'zombie-sandy': SandyZombie,
  'zombie-ashen': AshenZombie,
  'zombie-dune': DuneZombie,
  'zombie-swamp': SwampZombie,
  'zombie-cracked': CrackedZombie,
  'zombie-toxic': ToxicZombie,
  'zombie-corrupted': CorruptedZombie,
  'zombie-gel': GelZombie,
  'zombie-electric': ElectricZombie,
  'zombie-radioactive': RadioactiveZombie,
  'zombie-crystal': CrystalZombie,
  'zombie-geode': GeodeZombie,
  'zombie-mycelium': MyceliumZombie,
  'zombie-volcanic': VolcanicZombie,
  'zombie-tar': TarZombie,
  'zombie-resin': ResinZombie,
  'zombie-magnetic': MagneticZombie,
  'zombie-biochemical': BiochemicalZombie,
  'zombie-hybrid': HybridZombie,
  'zombie-regenerating': RegeneratingZombie,
  'zombie-hive': HiveZombie,
  'zombie-swarm': SwarmZombie,
  'zombie-devourer': DevourerZombie,
  'zombie-serpent': SerpentZombie,
  'zombie-gravel': GravelZombie,
  'zombie-metamorph': MetamorphZombie,
  'zombie-polymorph': PolymorphZombie,
  'zombie-necrotic': NecroticZombie,
  'zombie-horned': HornedZombie,
  'zombie-insectoid': InsectoidZombie,
  'zombie-cave': CaveZombie,
  'zombie-coral': CoralZombie,
  'zombie-lithic': LithicZombie,
  'zombie-scrap': ScrapZombie,
  'zombie-industrial': IndustrialZombie,
  'zombie-chained': ChainedZombie,
  'zombie-many-eyed': ManyEyedZombie,
  'zombie-carnivorous': CarnivorousZombie,
  'zombie-hematic': HematicZombie,
  'zombie-fragmented': FragmentedZombie,
  'zombie-ancient': AncientZombie,
  'zombie-nebulous': NebulousZombie,
  'zombie-ethereal': EtherealZombie,
  'zombie-spectral': SpectralZombie,
  'zombie-dark': DarkZombie,
  'zombie-mirror': MirrorZombie,
  'zombie-albino': AlbinoZombie,
  'zombie-luminous': LuminousZombie,
  'zombie-stormy': StormyZombie,
  'zombie-blizzard': BlizzardZombie,
  'zombie-smoking': SmokingZombie,
  'zombie-runic': RunicZombie,
  'zombie-thorny-plus': ThornyPlusZombie,
  'zombie-volatile': VolatileZombie,
  'zombie-chromatic': ChromaticZombie,
  'zombie-alpha': AlphaZombie,
  'zombie-abyssal': AbyssalZombie,
  'zombie-king': KingZombie,
  'zombie-tiger': TigerZombie,
})
