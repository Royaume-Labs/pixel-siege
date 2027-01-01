import { COLLECTIONS_MILITARY } from "@/data/wardrobe/collections/military"
import { COLLECTIONS_HISTORICAL } from "@/data/wardrobe/collections/historical"
import { COLLECTIONS_ORIGINALS_1 } from "@/data/wardrobe/collections/originals-1"
import { COLLECTIONS_ORIGINALS_2 } from "@/data/wardrobe/collections/originals-2"
import { COLLECTIONS_EVENTS } from "@/data/wardrobe/collections/events"
import type { WardrobeCollection } from "@/types/wardrobe"

/** Every collection of the wardrobe, as the game's catalogue describes them: the vestiaire shows what the player holds of them, the boutique sells the rest. */
export const WARDROBE: readonly WardrobeCollection[] = [
  ...COLLECTIONS_MILITARY,
  ...COLLECTIONS_HISTORICAL,
  ...COLLECTIONS_ORIGINALS_1,
  ...COLLECTIONS_ORIGINALS_2,
  ...COLLECTIONS_EVENTS,
]
