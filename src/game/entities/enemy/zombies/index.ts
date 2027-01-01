import type { ZombieKind } from "@/game/data/zombies/index"
import type { EnemyOptions } from "@/game/entities/enemy/enemy"
import { AbyssalZombie } from "@/game/entities/enemy/zombies/abyssal-zombie"
import { AlbinoZombie } from "@/game/entities/enemy/zombies/albino-zombie"
import { AlphaZombie } from "@/game/entities/enemy/zombies/alpha-zombie"
import { AncientZombie } from "@/game/entities/enemy/zombies/ancient-zombie"
import { AquaticZombie } from "@/game/entities/enemy/zombies/aquatic-zombie"
import { ArmoredZombie } from "@/game/entities/enemy/zombies/armored-zombie"
import { AshenZombie } from "@/game/entities/enemy/zombies/ashen-zombie"
import { BiochemicalZombie } from "@/game/entities/enemy/zombies/biochemical-zombie"
import { BlindZombie } from "@/game/entities/enemy/zombies/blind-zombie"
import { BlizzardZombie } from "@/game/entities/enemy/zombies/blizzard-zombie"
import { BloatedZombie } from "@/game/entities/enemy/zombies/bloated-zombie"
import { BloomingZombie } from "@/game/entities/enemy/zombies/blooming-zombie"
import { BonyZombie } from "@/game/entities/enemy/zombies/bony-zombie"
import { BurningZombie } from "@/game/entities/enemy/zombies/burning-zombie"
import { BurntZombie } from "@/game/entities/enemy/zombies/burnt-zombie"
import { CarnivorousZombie } from "@/game/entities/enemy/zombies/carnivorous-zombie"
import { CaveZombie } from "@/game/entities/enemy/zombies/cave-zombie"
import { ChainedZombie } from "@/game/entities/enemy/zombies/chained-zombie"
import { ChromaticZombie } from "@/game/entities/enemy/zombies/chromatic-zombie"
import { CoralZombie } from "@/game/entities/enemy/zombies/coral-zombie"
import { CorruptedZombie } from "@/game/entities/enemy/zombies/corrupted-zombie"
import { CrackedZombie } from "@/game/entities/enemy/zombies/cracked-zombie"
import { CrackedIceZombie } from "@/game/entities/enemy/zombies/cracked-ice-zombie"
import { CrawlingZombie } from "@/game/entities/enemy/zombies/crawling-zombie"
import { CrystalZombie } from "@/game/entities/enemy/zombies/crystal-zombie"
import { DarkZombie } from "@/game/entities/enemy/zombies/dark-zombie"
import { DevourerZombie } from "@/game/entities/enemy/zombies/devourer-zombie"
import { DuneZombie } from "@/game/entities/enemy/zombies/dune-zombie"
import { EggSacsZombie } from "@/game/entities/enemy/zombies/egg-sacs-zombie"
import { ElectricZombie } from "@/game/entities/enemy/zombies/electric-zombie"
import { EtherealZombie } from "@/game/entities/enemy/zombies/ethereal-zombie"
import { FleshyZombie } from "@/game/entities/enemy/zombies/fleshy-zombie"
import { FragmentedZombie } from "@/game/entities/enemy/zombies/fragmented-zombie"
import { FrozenZombie } from "@/game/entities/enemy/zombies/frozen-zombie"
import { FungalZombie } from "@/game/entities/enemy/zombies/fungal-zombie"
import { GelZombie } from "@/game/entities/enemy/zombies/gel-zombie"
import { GoldZombie } from "@/game/entities/enemy/zombies/gold-zombie"
import { GeodeZombie } from "@/game/entities/enemy/zombies/geode-zombie"
import { GravelZombie } from "@/game/entities/enemy/zombies/gravel-zombie"
import { HematicZombie } from "@/game/entities/enemy/zombies/hematic-zombie"
import { HiveZombie } from "@/game/entities/enemy/zombies/hive-zombie"
import { HornedZombie } from "@/game/entities/enemy/zombies/horned-zombie"
import { HybridZombie } from "@/game/entities/enemy/zombies/hybrid-zombie"
import { IndustrialZombie } from "@/game/entities/enemy/zombies/industrial-zombie"
import { InsectoidZombie } from "@/game/entities/enemy/zombies/insectoid-zombie"
import { LaceratedZombie } from "@/game/entities/enemy/zombies/lacerated-zombie"
import { LithicZombie } from "@/game/entities/enemy/zombies/lithic-zombie"
import { LuminousZombie } from "@/game/entities/enemy/zombies/luminous-zombie"
import { MagneticZombie } from "@/game/entities/enemy/zombies/magnetic-zombie"
import { ManyEyedZombie } from "@/game/entities/enemy/zombies/many-eyed-zombie"
import { MetamorphZombie } from "@/game/entities/enemy/zombies/metamorph-zombie"
import { MirrorZombie } from "@/game/entities/enemy/zombies/mirror-zombie"
import { MutantZombie } from "@/game/entities/enemy/zombies/mutant-zombie"
import { MyceliumZombie } from "@/game/entities/enemy/zombies/mycelium-zombie"
import { NebulousZombie } from "@/game/entities/enemy/zombies/nebulous-zombie"
import { NecroticZombie } from "@/game/entities/enemy/zombies/necrotic-zombie"
import { ParasiteZombie } from "@/game/entities/enemy/zombies/parasite-zombie"
import { PolymorphZombie } from "@/game/entities/enemy/zombies/polymorph-zombie"
import { PutridZombie } from "@/game/entities/enemy/zombies/putrid-zombie"
import { RadioactiveZombie } from "@/game/entities/enemy/zombies/radioactive-zombie"
import { RegeneratingZombie } from "@/game/entities/enemy/zombies/regenerating-zombie"
import { ResinZombie } from "@/game/entities/enemy/zombies/resin-zombie"
import { RootZombie } from "@/game/entities/enemy/zombies/root-zombie"
import { RunicZombie } from "@/game/entities/enemy/zombies/runic-zombie"
import { RunnerZombie } from "@/game/entities/enemy/zombies/runner-zombie"
import { SandyZombie } from "@/game/entities/enemy/zombies/sandy-zombie"
import { ScrapZombie } from "@/game/entities/enemy/zombies/scrap-zombie"
import { ScreamerZombie } from "@/game/entities/enemy/zombies/screamer-zombie"
import { SerpentZombie } from "@/game/entities/enemy/zombies/serpent-zombie"
import { SkinnedZombie } from "@/game/entities/enemy/zombies/skinned-zombie"
import { SlimyZombie } from "@/game/entities/enemy/zombies/slimy-zombie"
import { SmokingZombie } from "@/game/entities/enemy/zombies/smoking-zombie"
import { SpectralZombie } from "@/game/entities/enemy/zombies/spectral-zombie"
import { StandardZombie } from "@/game/entities/enemy/zombies/standard-zombie"
import { StormyZombie } from "@/game/entities/enemy/zombies/stormy-zombie"
import { SwampZombie } from "@/game/entities/enemy/zombies/swamp-zombie"
import { SwarmZombie } from "@/game/entities/enemy/zombies/swarm-zombie"
import { TarZombie } from "@/game/entities/enemy/zombies/tar-zombie"
import { ThornyZombie } from "@/game/entities/enemy/zombies/thorny-zombie"
import { ThornyPlusZombie } from "@/game/entities/enemy/zombies/thorny-plus-zombie"
import { ToxicZombie } from "@/game/entities/enemy/zombies/toxic-zombie"
import { VegetalZombie } from "@/game/entities/enemy/zombies/vegetal-zombie"
import { VolatileZombie } from "@/game/entities/enemy/zombies/volatile-zombie"
import { VolcanicZombie } from "@/game/entities/enemy/zombies/volcanic-zombie"
import { WingedZombie } from "@/game/entities/enemy/zombies/winged-zombie"
import { KingZombie } from "@/game/entities/enemy/zombies/king-zombie"
import { TigerZombie } from "@/game/entities/enemy/zombies/tiger-zombie"
import type { Zombie } from "@/game/entities/enemy/zombies/zombie"
import { GOLD_ZOMBIE_KIND } from "@/game/data/zombies/gold"

export { KingZombie } from "@/game/entities/enemy/zombies/king-zombie"
export { TigerZombie } from "@/game/entities/enemy/zombies/tiger-zombie"
export { Zombie } from "@/game/entities/enemy/zombies/zombie"
export { SleepingBoss } from "@/game/entities/enemy/zombies/sleeping-boss"

export const ZOMBIE_CLASSES: Readonly<Record<ZombieKind, new (options: EnemyOptions) => Zombie>> = Object.freeze({
  "zombie-standard": StandardZombie,
  "zombie-runner": RunnerZombie,
  "zombie-armored": ArmoredZombie,
  "zombie-mutant": MutantZombie,
  "zombie-screamer": ScreamerZombie,
  "zombie-fleshy": FleshyZombie,
  "zombie-lacerated": LaceratedZombie,
  "zombie-putrid": PutridZombie,
  "zombie-bony": BonyZombie,
  "zombie-crawling": CrawlingZombie,
  "zombie-blind": BlindZombie,
  "zombie-bloated": BloatedZombie,
  "zombie-skinned": SkinnedZombie,
  "zombie-egg-sacs": EggSacsZombie,
  "zombie-frozen": FrozenZombie,
  "zombie-burnt": BurntZombie,
  "zombie-burning": BurningZombie,
  "zombie-fungal": FungalZombie,
  [GOLD_ZOMBIE_KIND]: GoldZombie,
  "zombie-thorny": ThornyZombie,
  "zombie-vegetal": VegetalZombie,
  "zombie-parasite": ParasiteZombie,
  "zombie-root": RootZombie,
  "zombie-slimy": SlimyZombie,
  "zombie-winged": WingedZombie,
  "zombie-cracked-ice": CrackedIceZombie,
  "zombie-aquatic": AquaticZombie,
  "zombie-blooming": BloomingZombie,
  "zombie-sandy": SandyZombie,
  "zombie-ashen": AshenZombie,
  "zombie-dune": DuneZombie,
  "zombie-swamp": SwampZombie,
  "zombie-cracked": CrackedZombie,
  "zombie-toxic": ToxicZombie,
  "zombie-corrupted": CorruptedZombie,
  "zombie-gel": GelZombie,
  "zombie-electric": ElectricZombie,
  "zombie-radioactive": RadioactiveZombie,
  "zombie-crystal": CrystalZombie,
  "zombie-geode": GeodeZombie,
  "zombie-mycelium": MyceliumZombie,
  "zombie-volcanic": VolcanicZombie,
  "zombie-tar": TarZombie,
  "zombie-resin": ResinZombie,
  "zombie-magnetic": MagneticZombie,
  "zombie-biochemical": BiochemicalZombie,
  "zombie-hybrid": HybridZombie,
  "zombie-regenerating": RegeneratingZombie,
  "zombie-hive": HiveZombie,
  "zombie-swarm": SwarmZombie,
  "zombie-devourer": DevourerZombie,
  "zombie-serpent": SerpentZombie,
  "zombie-gravel": GravelZombie,
  "zombie-metamorph": MetamorphZombie,
  "zombie-polymorph": PolymorphZombie,
  "zombie-necrotic": NecroticZombie,
  "zombie-horned": HornedZombie,
  "zombie-insectoid": InsectoidZombie,
  "zombie-cave": CaveZombie,
  "zombie-coral": CoralZombie,
  "zombie-lithic": LithicZombie,
  "zombie-scrap": ScrapZombie,
  "zombie-industrial": IndustrialZombie,
  "zombie-chained": ChainedZombie,
  "zombie-many-eyed": ManyEyedZombie,
  "zombie-carnivorous": CarnivorousZombie,
  "zombie-hematic": HematicZombie,
  "zombie-fragmented": FragmentedZombie,
  "zombie-ancient": AncientZombie,
  "zombie-nebulous": NebulousZombie,
  "zombie-ethereal": EtherealZombie,
  "zombie-spectral": SpectralZombie,
  "zombie-dark": DarkZombie,
  "zombie-mirror": MirrorZombie,
  "zombie-albino": AlbinoZombie,
  "zombie-luminous": LuminousZombie,
  "zombie-stormy": StormyZombie,
  "zombie-blizzard": BlizzardZombie,
  "zombie-smoking": SmokingZombie,
  "zombie-runic": RunicZombie,
  "zombie-thorny-plus": ThornyPlusZombie,
  "zombie-volatile": VolatileZombie,
  "zombie-chromatic": ChromaticZombie,
  "zombie-alpha": AlphaZombie,
  "zombie-abyssal": AbyssalZombie,
  "zombie-king": KingZombie,
  "zombie-tiger": TigerZombie,
})
