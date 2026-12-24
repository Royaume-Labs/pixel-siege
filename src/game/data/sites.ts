/*
 * Themed sites of the generated maps: which environment models belong together.
 * Every expression is tested against `<category>:<subcategory>/<slug>` of
 * `model-bounds.json`. A map takes some of these sites, never all of them.
 */

export interface Room {
  /** Room shell the player walks into. */
  shell: RegExp
  /** What furnishes it. */
  contents: RegExp
}

export interface SiteSpec {
  id: string
  /** Kinds of world that have it; all of them when absent. */
  biomes?: readonly string[]
  rooms?: readonly Room[]
  /** What stands in the open. */
  yard?: RegExp
  /** Long or awkward pieces, laid in rows over the whole block. */
  rows?: RegExp
  /** Segment repeated around the back and the sides. */
  fence?: string
}

/**
 * Parts to build with, and ground or road tiles: they are not things that stand
 * somewhere on their own.
 */
export const BUILDING_PARTS =
  /^(01:|04:(Corridors|Interior architecture|Doors)|11:(Roads and pavements|Bridges)|11:.*-tile$)/

const room = (shell: RegExp, contents: RegExp): Room => ({ shell, contents })

const CHAIN_LINK = '11-infrastructure/chain-link-fence-segment'
const HOARDING = '29-construction-site/construction-hoarding'
const FARM_FENCE = '30-farm-agriculture/farm-fence-post'
const COASTAL = ['coast', 'island']
const WINTER = ['snow']
const RURAL = ['plain', 'forest', 'snow', 'island']

const spec = (id: string, rest: Omit<SiteSpec, 'id'>): SiteSpec =>
  Object.freeze({ id, ...rest })

export const SITES: readonly SiteSpec[] = Object.freeze([
  spec('family-homes', {
    rooms: [
      room(
        /\/living-room-shell/,
        /^13:.*\/.*(sofa|armchair|coffee-table|television|tv-|fireplace|rug|bookshelf|lamp|piano|clock)/,
      ),
      room(/\/kitchen-shell|\/pantry-shell/, /^13:(Kitchen|.*Kitchen)/),
      room(/\/bedroom-shell|\/attic-bedroom-shell/, /^13:(Beds|Bedroom)/),
      room(
        /\/bathroom-shell/,
        /^13:Bathroom|^13:Kitchen and bathroom\/.*(toilet|bath|shower|sink)/,
      ),
      room(
        /\/dining-room-shell/,
        /^13:.*\/.*(dining|table|chair|sideboard|cabinet)/,
      ),
      room(
        /\/nursery-shell/,
        /^13:.*\/.*(crib|cot|child|toy|baby|changing|rocking)/,
      ),
    ],
    yard: /^34:(Back yards|Front yards)|^02:Residential|^11:.*\/(wooden-fence|hedge-wall|stone-wall)/,
  }),
  spec('apartments', {
    rooms: [
      room(
        /\/studio-apartment-shell|\/open-plan-loft-shell/,
        /^13:(Living|Kitchen|Bedroom)/,
      ),
      room(/\/penthouse-suite-shell/, /^13:(Living|Office)/),
      room(
        /\/home-office-shell|\/office-room-shell/,
        /^13:(Office|Electronics)/,
      ),
      room(
        /\/utility-room-shell/,
        /^13:Bedroom, laundry.*\/.*(wash|dry|iron|laundry|vacuum)/,
      ),
      room(
        /\/attic-shell|\/basement-shell|\/cellar-shell|\/storage-room-shell/,
        /^17:(Containers|Personal)|^16:Small debris/,
      ),
    ],
    yard: /^34:(Rooftops|Alleys)/,
  }),
  spec('police-compound', {
    rooms: [
      room(
        /\/security-room-shell|\/briefing-room-shell/,
        /^13:(Office|Electronics)/,
      ),
      room(
        /\/holding-cell-shell|\/interrogation-room-shell/,
        /^13:.*\/.*(table|chair|bench|toilet|bunk)/,
      ),
      room(
        /\/evidence-room-shell|\/locker-room-shell/,
        /^13:.*\/.*(locker|shelf|cabinet|safe)|^17:Containers/,
      ),
    ],
    yard: /^10:.*\/(police|unmarked-police|swat)|^11:Fences.*\/(jersey|boom|bollard|sliding|concrete-perimeter)/,
    fence: CHAIN_LINK,
  }),
  spec('office-block', {
    rooms: [
      room(
        /\/open-plan-office-shell/,
        /^13:(Office|Electronics)|^13:.*\/.*desk/,
      ),
      room(
        /\/boardroom-shell|\/meeting-room-shell/,
        /^13:.*\/.*(meeting|conference|chair|whiteboard|projector|screen|water)/,
      ),
      room(
        /\/reception-hall-shell|\/elevator-lobby-shell/,
        /^13:.*\/.*(reception|armchair|sofa|plant|vending)/,
      ),
      room(
        /\/break-room-shell|\/restroom-shell|\/janitor-closet-shell/,
        /^13:(Kitchen|Bathroom)|^17:Waste/,
      ),
      room(
        /\/server-room-shell|\/archive-room-shell/,
        /^32:Data centres\/.*(rack|cool|ups)|^13:.*\/.*(filing|shelf|cabinet)/,
      ),
      room(
        /\/vault-room-shell|\/panic-room-shell/,
        /^13:.*\/.*(safe|cabinet|shelf|chair)/,
      ),
    ],
    yard: /^12:Street furniture|^17:Roadside/,
  }),
  spec('data-and-telecom', {
    yard: /^32:(Data centres|Telecom|Satellite|Monitoring)/,
    fence: CHAIN_LINK,
  }),
  spec('hospital-campus', {
    rooms: [
      room(
        /\/hospital-ward-shell/,
        /^23:(Wards|Long-term)|^23:.*\/.*(bed|iv-|curtain)/,
      ),
      room(
        /\/hospital-icu-room-shell|\/hospital-triage-room-shell|\/hospital-private-room-shell/,
        /^23:(Emergency|Wards|Nurse)/,
      ),
      room(
        /\/operating-theatre-shell|\/hospital-delivery-room-shell/,
        /^23:(Operating|Maternity)/,
      ),
      room(/\/hospital-x-ray-room-shell/, /^23:Diagnostic/),
      room(/\/hospital-morgue-shell/, /^23:Morgue/),
      room(
        /\/hospital-lab-shell|\/pharmacy-back-room-shell/,
        /^23:(Pharmacy and|Blood)|^22:Hospital pharmacy/,
      ),
      room(
        /\/dentist-office-shell|\/veterinary-clinic-shell|\/optician-shop-shell/,
        /^23:(Dental|Specialist)/,
      ),
      room(
        /\/hospital-waiting-room-shell|\/hospital-cafeteria-shell|\/hospital-chapel-shell/,
        /^23:(Hospital entrance|Nurse)/,
      ),
      room(/\/nursing-home/, /^23:Long-term/),
    ],
    yard: /^23:(Hospital grounds|Hospital entrance)|^10:.*\/.*ambulance/,
  }),
  spec('funeral-and-cemetery', {
    rooms: [room(/\/funeral-chapel-shell/, /^23:Funeral|^27:Church/)],
    yard: /^27:Cemetery|^23:Funeral|^33:Crypts/,
  }),
  spec('pharma-works', {
    rooms: [
      room(
        /\/pharma-cleanroom-shell|\/pharma-lab-shell/,
        /^22:(Pharmaceutical production|Pharmacy)/,
      ),
      room(/\/biosafety-lab-shell/, /^22:Biosafety/),
      room(
        /\/chemical-lab-shell|\/physics-lab-shell|\/laboratory-shell|\/cold-room-shell/,
        /^22:(Research|Pharmaceutical production)/,
      ),
    ],
    yard: /^22:/,
    fence: CHAIN_LINK,
  }),
  spec('garage', {
    rooms: [
      room(
        /\/garage-bay-shell|\/workshop-interior-shell|\/garage-interior-shell/,
        /^24:(Garage|Engine|Workshop|Parts)/,
      ),
      room(/\/garage-waiting-room-shell/, /^24:Customer/),
    ],
    yard: /^24:(Garage|Car wash|Workshop equipment|Two-wheelers|Parts)/,
  }),
  spec('fuel-station', {
    yard: /^24:(Fuel|Truck)|^10:Commercial|^11:.*\/fuel-pump-island/,
  }),
  spec('car-dealer', { yard: /^24:Car sales|^10:(Cars|Two-wheelers)/ }),
  spec('scrapyard', {
    yard: /^24:Scrapyard|^36:(Abandoned|Scattered)|^16:Vehicle/,
    fence: CHAIN_LINK,
  }),
  spec('motorsport', { yard: /^24:Motorsport/ }),
  spec('vehicle-park', { yard: /^10:(Civilian vehicles|Construction)/ }),
  spec('supermarket', {
    rooms: [
      room(
        /\/shop-interior-shell/,
        /^25:(Supermarket|Market|Butcher|Convenience)/,
      ),
      room(
        /\/shop-interior-shell|\/storage-room-shell/,
        /^25:(Supermarket|Convenience)/,
      ),
    ],
    yard: /^25:(Supermarket|Convenience)|^17:Personal/,
  }),
  spec('shopping-street', {
    rooms: [
      room(
        /\/shop-interior-shell/,
        /^25:(Clothing|Electronics|Jewellery|Thrift)/,
      ),
      room(/\/cafe-interior-shell/, /^25:Cafe/),
      room(/\/shop-interior-shell/, /^25:(Flower|Hardware|Laundry|Personal)/),
    ],
    yard: /^25:(Shopping|Cafe|Flower|Market)|^34:Strip malls/,
  }),
  spec('gym', {
    rooms: [
      room(/\/locker-room-shell/, /^25:Gym/),
      room(/\/reception-hall-shell|\/sauna-shell/, /^25:(Gym|Personal)/),
    ],
    yard: /^31:Outdoor gym/,
  }),
  spec('market', {
    yard: /^25:(Market|Flower)|^26:Street food|^30:Farm direct/,
  }),
  spec('nightclub', {
    rooms: [
      room(/\/concert-hall-shell/, /^38:Interior|^26:Nightclub/),
      room(
        /\/strip-club-private-room-shell|\/karaoke-room-shell/,
        /^38:Interior\/.*(booth|mirror|bucket|curtain)|^26:Karaoke/,
      ),
      room(/\/hotel-ballroom-shell/, /^26:(Nightclub|Pub)/),
    ],
    yard: /^38:Exterior/,
  }),
  spec('restaurant-row', {
    rooms: [
      room(/\/restaurant-kitchen-shell/, /^26:(Restaurant|Fast food)/),
      room(/\/cafe-interior-shell/, /^26:(Pub|Restaurant)|^13:.*stool/),
    ],
    yard: /^26:(Street food|Fast food|Restaurant)/,
  }),
  spec('hotel', {
    rooms: [
      room(
        /\/hotel-lobby-shell/,
        /^26:Hotel\/.*(desk|lobby|luggage|sofa|chandelier|bell|lift)/,
      ),
      room(
        /\/hotel-room-shell|\/hotel-suite-shell|\/motel-room-shell/,
        /^26:(Hotel|Motel|Hostel)/,
      ),
      room(/\/hotel-spa-shell/, /^26:Hotel\/.*(spa|massage|pool|towel)/),
    ],
    yard: /^26:(Hotel|Motel)|^34:Motels/,
  }),
  spec('show-and-games', {
    rooms: [
      room(/\/concert-hall-shell/, /^26:(Cinema|Theatre|Concert)/),
      room(/\/reception-hall-shell/, /^26:(Casino|Arcade|Table games|Bowling)/),
    ],
    yard: /^26:(Casino|Cinema|Concert|Bowling)/,
  }),
  spec('fairground', { yard: /^26:(Amusement|Circus)/ }),
  spec('school', {
    rooms: [
      room(/\/classroom-shell/, /^27:(School|University)/),
      room(/\/kindergarten-room-shell/, /^27:Kindergarten/),
      room(
        /\/university-dorm-room-shell/,
        /^27:University\/.*(bed|desk|dorm)|^13:Beds/,
      ),
    ],
    yard: /^27:(School|Kindergarten|University)|^31:(Playground|Basketball)/,
  }),
  spec('culture', {
    rooms: [
      room(/\/archive-room-shell|\/classroom-shell/, /^27:Library/),
      room(/\/reception-hall-shell/, /^27:(Museum|Art)|^08:Fossil/),
    ],
    yard: /^27:(Museum|Planetarium|Art)/,
  }),
  spec('places-of-worship', {
    rooms: [room(/\/synagogue-shell/, /^27:(Church|Synagogue)/)],
    yard: /^27:(Church|Mosque|Temple|Synagogue|Cathedral)/,
  }),
  spec('civic-square', {
    rooms: [room(/\/city-council-chamber-shell/, /^27:(Civic|Public)/)],
    yard: /^27:(Civic|Diplomatic|Public)|^12:Signs, lighting|^02:Civic/,
  }),
  spec('zoo', {
    yard: /^27:(Zoo|Aquarium)|^08:(Wild|Birds|Small)/,
    fence: CHAIN_LINK,
  }),
  spec('airport', {
    rooms: [
      room(
        /\/airport-gate-lounge-shell|\/airport-restaurant-shell/,
        /^28:Airport (terminal|hotel)/,
      ),
      room(/\/airport-control-room-shell/, /^28:Airport control/),
    ],
    yard: /^28:Airport|^11:.*\/(airport|runway|windsock|heliport)/,
    fence: CHAIN_LINK,
  }),
  spec('port', {
    biomes: COASTAL,
    yard: /^28:Port|^10:(Watercraft|.*\/.*(ship|boat|ferry|carrier|tanker))|^18:Waterfront/,
  }),
  spec('beach', {
    biomes: COASTAL,
    yard: /^18:|^34:(Boardwalk|Pier)|^10:Watercraft/,
  }),
  spec('rail-depot', {
    rooms: [
      room(/\/train-station-hall-shell/, /^28:Train station (hall|platform)/),
    ],
    yard: /^28:Train|^35:Railway|^11:.*\/(train-|rail-|level-crossing|tram-|overhead-wire)/,
  }),
  spec('metro', { yard: /^28:(Metro|Taxi)|^11:.*\/subway/ }),
  spec('bus-depot', {
    rooms: [
      room(/\/bus-terminal-shell|\/parking-garage-level-shell/, /^28:Bus/),
    ],
    yard: /^28:(Bus|Taxi)|^10:.*\/.*(bus|coach|tram)|^11:.*\/parking/,
  }),
  spec('ski-resort', {
    biomes: WINTER,
    yard: /^28:(Ski|Cable|Ice)|^31:Ice rink/,
  }),
  spec('construction', {
    yard: /^29:|^14:Production|^10:Construction/,
    fence: HOARDING,
  }),
  spec('farmyard', {
    biomes: RURAL,
    yard: /^30:(Farmhouse|Livestock|Silos|Feeding|Dairy|Farmyard|Fuel|Farm tools|Fencing)|^08:Farm/,
    fence: FARM_FENCE,
  }),
  spec('fields', {
    biomes: RURAL,
    yard: /^30:(Field|Irrigation|Beekeeping|Greenhouses|Orchard|Vineyard|Olive|Hay|Composting)|^06:Farm crops/,
  }),
  spec('playground', { yard: /^31:(Playground|Skate|Basketball|Park)/ }),
  spec('park', {
    yard: /^31:(Park|Signage)|^06:(Grasses|Ferns)|^05:(Shrubs|Temperate)|^08:(Birds|Small)/,
  }),
  spec('sports-ground', {
    yard: /^31:(Tennis|Football|Baseball|Athletics|Golf|Mini|Volleyball|Cricket|Stadium|Swimming)/,
  }),
  spec('campsite', { yard: /^31:(Campsite|Camp gear|Hiking|Lookout|Forest)/ }),
  spec('wild-land', {
    biomes: RURAL,
    yard: /^07:|^05:(Conifer|Dead)|^06:(Mushrooms|Ferns)|^08:Wild/,
  }),
  spec('badlands', {
    biomes: ['desert'],
    yard: /^07:(Sand|Volcanic|Cliffs)|^05:Tropical|^06:Mushrooms and desert|^08:Fossil/,
  }),
  spec('power-station', {
    rooms: [room(/\/turbine-hall-shell/, /^14:(Power|Pipes)/)],
    yard: /^32:(Power|Substations|Wind|Solar|Hydro|Biogas|Coastal)/,
    fence: CHAIN_LINK,
  }),
  spec('oil-and-gas', {
    yard: /^32:(Oil|Gas)|^14:(Storage|Pipes)/,
    fence: CHAIN_LINK,
  }),
  spec('utilities', {
    yard: /^32:(Water|Sewage|Waste|Recycling|Landfill)|^11:(Utilities|.*\/(water-|sewage|sewer|storm-drain|pipeline|underground-cable))/,
  }),
  spec('plant-floor', {
    rooms: [
      room(/\/car-factory-shell/, /^14:Industrial machinery|^35:Automotive/),
    ],
    yard: /^14:Industrial machinery|^35:(Automotive|Cement|Chemical)/,
  }),
  spec('old-workshops', {
    yard: /^35:(Textile|Breweries|Paper|Mills|Leather|Craft|Print)|^30:Farm wine/,
  }),
  spec('shipyard', { biomes: COASTAL, yard: /^35:Shipyard|^28:Port shipyard/ }),
  spec('space-centre', {
    rooms: [
      room(/\/mission-control-room-shell/, /^35:Mission|^13:Electronics/),
    ],
    yard: /^35:(Space|Mission)/,
    fence: CHAIN_LINK,
  }),
  spec('military-base', {
    rooms: [
      room(
        /\/underground-command-bunker-shell|\/bunker-room-shell/,
        /^21:Underground|^15:Supplies/,
      ),
      room(/\/hangar-interior-bay/, /^15:Supplies/),
    ],
    yard: /^21:|^15:|^09:(Armoured|Utility|Aircraft)|^03:Military|^11:.*\/(border-fence|watch-road|electric-fence)/,
    fence: CHAIN_LINK,
  }),
  spec('naval-station', {
    biomes: COASTAL,
    yard: /^09:Watercraft|^21:Hardened|^18:Docks/,
  }),
  spec('underground-works', {
    yard: /^33:(Sewer|Utility|Mine|Caves|Catacombs|Dungeons|Bunkers)/,
  }),
  spec('slums', {
    yard: /^34:(Slums|Alleys|Back yards)|^17:(Waste|Containers)/,
  }),
  spec('downtown', { yard: /^34:(Downtown|Rooftops)|^12:(Signs|Lighting)/ }),
  spec('industrial-estate', {
    rooms: [
      room(/\/warehouse-interior-bay/, /^17:Containers|^14:Storage/),
      room(/\/hallway-shell|\/staircase-hall-shell/, /^17:Waste/),
    ],
    yard: /^03:Industrial/,
    fence: CHAIN_LINK,
  }),
  spec('road-works-depot', {
    yard: /^11:(Fences|Infrastructure.*\/(motorway|roundabout|speed|rumble|cattle|dam|spillway|canal|aqueduct|levee|retaining|gabion|noise|tunnel|underpass|viaduct|culvert))/,
  }),
  spec('footbridges', {
    yard: /^11:Infrastructure.*\/(.*bridge|skywalk|stairs|handrail|wheelchair|harbour|container)/,
  }),
  spec('energy-field', {
    yard: /^11:Infrastructure.*\/(high-voltage|medium|pole-mounted|solar|wind|telephone|fibre|cell-tower|satellite|radio|electric-substation)/,
  }),
  spec('hospital-ward-block', {
    rooms: [room(/\/hospital-room-shell/, /^23:(Wards|Emergency)/)],
    yard: /^10:.*\/.*ambulance/,
  }),
  spec('leisure-track', { rows: /^24:Motorsport and leisure/ }),
  spec('dry-dock', {
    biomes: COASTAL,
    rows: /\/(cargo-ship|bulk-carrier|oil-tanker-ship|pontoon-bridge)$/,
  }),
  spec('venue-store', {
    rows: /\/(opera-house-building|bowling-lane|park-curling-lane|hostel-bunk)$/,
  }),
  spec('rehabilitation', {
    rows: /\/(parallel-bars|wheelchair-ramp-indoor|helicopter-landing-marker)$/,
  }),
  spec('disaster', {
    rooms: [room(/\/ruined-/, /^16:Small debris/)],
    yard: /^16:(Structural|Vehicle)|^36:(Burning|Exploded|Zone)/,
  }),
])
