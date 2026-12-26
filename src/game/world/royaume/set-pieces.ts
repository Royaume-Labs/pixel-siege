/*
 * The camps, groves and yards that break up the open quarters of the owner's
 * map: a few models standing together, each large enough to read from across a
 * square and to take cover behind.
 */
import type { ModelName } from '../../data/kingdom-map.ts'

/** A model of a set piece: its place around the middle, quarter turns and size. */
export type Part = readonly [name: ModelName, x: number, z: number, turn?: number, scale?: number]
export interface SetPiece {
  /** What the ground has turned into under it. */
  ground: 'dirt' | 'grass'
  parts: readonly Part[]
}

const camp: SetPiece = {
  ground: 'dirt',
  parts: [
    ['war_tent', -3, -2, 0, 1.4],
    ['military_tent', 3, -2.5, 1, 1.3],
    ['fire_brazier', 0, 1],
    ['ammo_crates', -3, 3],
    ['weapon_rack', 3, 3, 2],
    ['banner_pole', 0, -4.5, 0, 1.8],
  ],
}
const fieldPost: SetPiece = {
  ground: 'dirt',
  parts: [
    ['watchtower', -3, -3, 0, 1.2],
    ['sandbag_wall', 1.5, -3],
    ['sandbag_wall', -3.5, 2, 1],
    ['ammo_crates', 1, 0],
    ['fuel_drums', 3.5, 2.5],
    ['generator', -0.5, 3.5],
  ],
}
const containers: SetPiece = {
  ground: 'dirt',
  parts: [
    ['container', -2.2, 0, 0, 1.2],
    ['container', 2.2, -1, 0, 1.2],
    ['red_supply_container', 0, 5, 1],
    ['pallet_stack', -3, -5],
    ['flammable_barrel', 3, 4],
  ],
}
const convoy: SetPiece = {
  ground: 'dirt',
  parts: [
    ['military_truck', -2.6, 0, 0, 1.25],
    ['wrecked_jeep', 2.4, 1.5, 1, 1.2],
    ['jersey_barrier', 1, -4.5],
    ['jersey_barrier', -2.5, -5],
    ['traffic_cone', 3, -3],
  ],
}
const grove: SetPiece = {
  ground: 'grass',
  parts: [
    ['red_tree', 0, 0, 0, 2.4],
    ['red_tree', -5, 3, 1, 1.6],
    ['dead_tree', 4.5, -3, 2, 1.8],
    ['bench', 3, 3.5, 2],
    ['lantern_post', -3.5, -4],
  ],
}
const ruin: SetPiece = {
  ground: 'dirt',
  parts: [
    ['stone_wall', -1, -3, 0, 1.5],
    ['stone_wall', -4.5, 0.5, 1, 1.3],
    ['rubble_pile', 0, 0, 0, 1.8],
    ['rubble_pile', 3, -2.5, 1, 1.3],
    ['broken_cart', 2.5, 3, 1],
    ['dead_tree', -2, 3.5, 0, 1.6],
  ],
}
const barricade: SetPiece = {
  ground: 'dirt',
  parts: [
    ['spiked_barricade', -3, 0, 0, 1.4],
    ['wooden_barricade', 1, 0, 0, 1.4],
    ['palisade', 4.5, 0, 0, 1.4],
    ['broken_cart', -1, 3.5, 1],
    ['barrel_stack', 3, -3],
  ],
}
const stalls: SetPiece = {
  ground: 'dirt',
  parts: [
    ['market_tent', -3.5, -2.5, 0, 1.3],
    ['stall_fruit', 3, -3],
    ['stall_cloth', 3, 3, 2],
    ['merchant_wagon', -3, 3.5, 1],
    ['vegetable_crates', 0, 0],
  ],
}
const well: SetPiece = {
  ground: 'grass',
  parts: [
    ['well', 0, 0, 0, 1.5],
    ['water_trough', 3.5, 0, 1],
    ['bench', -3.5, 0, 1],
    ['stone_planter', 0, -3.5],
    ['lantern_post', 0, 3.5],
  ],
}
const siege: SetPiece = {
  ground: 'dirt',
  parts: [
    ['wooden_siege_tower', -3, -2, 0, 1.3],
    ['catapult', 3, 0, 1, 1.3],
    ['palisade', -2, 4.5, 0, 1.3],
    ['palisade', 2.5, 4.5, 0, 1.3],
    ['stuck_arrows', 0, -4],
  ],
}
const statue: SetPiece = {
  ground: 'dirt',
  parts: [
    ['knight_statue', 0, 0, 0, 1.8],
    ['iron_street_lamp', -4, -4, 0, 1.2],
    ['iron_street_lamp', 4, -4, 0, 1.2],
    ['stone_planter', -3, 2.5],
    ['stone_planter', 3, 2.5],
    ['banner_pole', 0, -4, 0, 1.8],
  ],
}
const workYard: SetPiece = {
  ground: 'dirt',
  parts: [
    ['shed', -3, -2, 0, 1.6],
    ['pipe_stack', 3.5, -2, 0, 1.2],
    ['coal_pile', 2, 3, 0, 1.4],
    ['pallet_stack', -3.5, 4],
    ['workbench', 0, 0.5],
  ],
}
const tanks: SetPiece = {
  ground: 'dirt',
  parts: [
    ['storage_tank', -2.5, -1],
    ['storage_tank', 2.5, -1],
    ['boiler', 0, 4],
    ['flammable_barrel', -4, 4],
  ],
}
const farmyard: SetPiece = {
  ground: 'grass',
  parts: [
    ['shed', -2.5, -2.5, 0, 1.7],
    ['hay_cart', 3.5, -1, 1, 1.3],
    ['hay_bale', 3, 3, 0, 1.6],
    ['hay_bale', 1, 4, 1, 1.6],
    ['sack_pile', -3, 3, 0, 1.3],
  ],
}
const graves: SetPiece = {
  ground: 'grass',
  parts: [
    ['tombstone_a', -4, -3],
    ['tombstone_b', -1.5, -3],
    ['tombstone_c', 1, -3],
    ['tombstone_a', 3.5, -3],
    ['tombstone_b', -4, 1],
    ['stone_cross', -1.5, 1],
    ['open_grave', 2.2, 1.5],
    ['candle_cluster', -1.5, -1.5],
    ['dead_tree', -5.5, 4, 0, 1.7],
    ['iron_fence', -2, 4.5],
    ['iron_fence', 1.5, 4.5],
  ],
}
const crypt: SetPiece = {
  ground: 'grass',
  parts: [
    ['mausoleum', 0, 0, 0, 1.6],
    ['stone_cross', -4, 1, 0, 1.4],
    ['stone_cross', 4, 1, 0, 1.4],
    ['nun_statue', -3, -4],
    ['dead_tree', 4, -4, 1, 1.6],
  ],
}
const platform: SetPiece = {
  ground: 'dirt',
  parts: [
    ['platform_canopy', 0, -2.5, 0, 1.3],
    ['luggage_pile', -3, -2.5],
    ['bench', 2, -2.5],
    ['rail_track', -3, 3, 1],
    ['rail_track', 3, 3, 1],
  ],
}
const lists: SetPiece = {
  ground: 'dirt',
  parts: [
    ['war_tent', 0, -3, 0, 1.6],
    ['shield_stand', -4, 0],
    ['spear_rack', 4, 0],
    ['wooden_barricade', -3, 3.5],
    ['wooden_barricade', 0, 3.5],
    ['wooden_barricade', 3, 3.5],
    ['castle_flag', -4.5, -4, 0, 1.5],
  ],
}

/** Step of the grid each quarter is laid on, and what stands on it. */
export const YARDS: Record<string, readonly [number, readonly SetPiece[]]> = {
  'Place du Lion': [
    22,
    [camp, grove, barricade, statue, well],
  ],
  'Château royal': [
    30,
    [camp, siege, statue, barricade, grove],
  ],
  Cathédrale: [
    18,
    [graves, grove, statue, ruin, crypt],
  ],
  Cimetière: [
    15,
    [graves, graves, graves, crypt, grove],
  ],
  'Marché royal': [
    18,
    [stalls, stalls, well, grove],
  ],
  'Zone militaire A-3': [
    19,
    [fieldPost, containers, convoy, camp],
  ],
  "Base d'extraction": [
    19,
    [fieldPost, containers],
  ],
  'Usine des Forges': [
    19,
    [workYard, tanks, containers, ruin],
  ],
  'Gare Royale': [
    18,
    [platform, platform, containers, grove],
  ],
  'Arène des tournois': [
    20,
    [lists, siege, camp, barricade],
  ],
  'Moulins et greniers': [
    20,
    [farmyard, farmyard, well, grove],
  ],
}
