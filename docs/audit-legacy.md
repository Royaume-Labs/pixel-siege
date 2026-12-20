# Technical audit — Pixel Siege 3D (legacy)

Source analysed: `legacy/pixel-siege-3d.html` (v5), 3 117 lines, 812 KB.
No code was modified. This document only describes what exists.

## 1. File overview

| Block                | Lines    | Weight  | Content                                                                    |
| -------------------- | -------- | ------- | -------------------------------------------------------------------------- |
| `<head>` + `<style>` | 1-103    | ~5 KB   | Single CSS block (menus, HUD, overlays), system fonts, purple/gold palette |
| HTML                 | 105-193  | ~4 KB   | `canvas#gl`, `#hud`, `#menu`, `#pause`, `#mods`, `#end` (5 screens)        |
| `<script>` Three.js  | 195-202  | ~670 KB | Global `THREE.*` build (r150+, deprecated by Three.js)                     |
| `<script>` game      | 203-3115 | ~131 KB | One IIFE `'use strict'`, 2 913 lines                                       |

The game script contains no module, no class and no import: **146 top-level
functions**, **75 global `const`/`let` declarations**, **22 `addEventListener`
calls**, **46 DOM ids** read through a `$()` helper.

Everything goes through one shared context:

- `G`: run state (state, diff, theme, seed, wave, kills, score, time, view, mods, shake, flash, event…)
- `P`: player state (pos, feetY, vy, yaw/pitch, hp, shield, dash, weapons, timers…)
- `WORLD`: world (group, colliders[], seed, theme, rng, spawn, chestSpots, barrelList, crateList, structures, occ…)
- `AU`: audio; `keys`: inputs; `camera`, `scene`, `renderer`, `MATCACHE`
- global arrays: `ENEMIES`, `ORBS`, `ROCKETS`, `PICKUPS`, `CHESTS`, `METEORS`, `CORPSES`, `BEAMS`, `parts`, `wData`

Logical state and the Three.js graph are mixed together (the collider carries
`mesh`, the mesh carries `userData.col`, the player keeps its mesh in an
external `playerMesh` variable).

## 2. Systems actually present

1. **Utilities and randomness** — `clamp/lerp/rnd`, `hashSeed` (FNV-1a), `mulberry32`, `makeRng` (seeded generator with `int/pick/chance/range/shuffle`). `makeNoise` is defined but never called.
2. **Audio** — pure WebAudio synthesis (`AU`, `initAudio`, `tone`, `SFX`), no sound files. One `SFX` per weapon family plus events (explosion, damage, chest, wave, jump, slam…). Sound mute via `M`.
3. **Themes** — 5 `THEMES` entries (ruins, desert, neon, boreal, toxic) with sky, fog, sun, ground, walls, accents and weather. `themeFor(seed)` = `seed % 5`.
4. **Difficulties** — 4 `DIFFS` entries (count, hp, dmg, speed, scoreMul, loot, starting weapons, starting ammo). `extraHeal` is never read.
5. **Rendering and materials** — shared `BOXG`, `MATCACHE` via `MAT(hex, opts)` and `EMIT(hex)`, `shadeHex`. `WebGLRenderer` (pixelRatio ≤ 1.5), perspective camera, `HemisphereLight`, `DirectionalLight`, `FogExp2`, resize.
6. **Ground texture** — 64×64 canvas generated from the seed (`makeGroundTexture`), with `NearestFilter`/`RepeatWrapping`.
7. **Particles** — pool of 1 400 points (`BufferGeometry`, positions + colours), `spawnParticle`, `burst`, `updateParticles` (gravity, floor bounce, drag).
8. **Weather** — 600 points around the camera (`setWeather`, `updateWeatherVisual`), 5 variants (rain, dust, embers, snow, spores), driven by the theme.
9. **Procedural world generation** — 64×64 occupancy grid of 2.5-unit tiles (160×160 units), `worldBox` (mesh + AABB collider), `clearWorld`, `buildWallSide` (segmented walls around openings), `sideOpenings` (doors/windows/holes), `buildingFloor`, 6 building builders (`buildHouse`, `buildWarehouse`, `buildLab`, `buildBunker`, `buildRuin`, `buildTower`), 7 props (`propBarrel`, `propCrate`, `propContainer`, `propRock`, `propTree`, `propLamp`, `propPalisade`), `genWorld` (cross-shaped roads, central plaza, border walls, 9-12 buildings, props on free tiles via `takeSpot(minR)`, minimap pre-render). Returns `{seed, seedStr, theme}`.
10. **Collisions and raycasts** — home-made, no physics engine: `collideCircle` (circle vs AABB, resolution + support height), `rayAABB`, `rayWorld` (decor + ground y=0), `rayEnemies` (vertical cylinders), `isFreeSpot`, `randomFreeSpot`.
11. **Weapons (data)** — 12 `WEAPONS` definitions (pistol, smg, shotgun, rifle, sniper, railgun, minigun, rocket, flamer, tesla, axe, duals) with fire rate, magazine, spread, pellets, penetration, recoil, zoom, movement modifier, `rocket/flamer/tesla/melee` sub-objects. 5 `RARITIES` (damage multiplier). `rarityFor` is defined but never called.
12. **Procedural 3D models** — `buildWeaponModel` (12 weapons, returns `{group, muzzle, muzzle2}`), `buildPlayerModel` (boxes, leg/arm pivots, `gunAnchor`, shadow), `buildEnemyModel` (humanoid by size, drone with rotors, billboard health bar), `buildChestModel`, `buildPickupModel`. Helpers `vb`/`vc`.
13. **Player** — state `P`, third-person `playerMesh`, first-person `fpGun` mounted on the camera, `muzzleWorldPos`.
14. **Inventory and mods** — `makeWeaponInstance`, `curWeapon`, `weaponDmg`, `giveWeapon` (merge/upgrade + auto switch), `switchWeapon`, `cycleWeapon`, 12 `MODS` and their multipliers (`hasMod`, `moveMul`, `dmgMul`, `spreadMul`, `reloadMul`, `fireRateMul`, `shieldDur`, `shieldCD`, `dashCD`, `lootMul`).
15. **Combat** — `tryFire` (dispatch by weapon type), `beginReload`/`finishReload`, `castShot` (ray + multi-target penetration, 6 iterations max), `pelletsFalloff`, `handleWorldHit` (decor, barrels, explosive mod), `doMelee` (arc + knockback), `doFlamer` (3 rays + flames), `doTesla` (target in a cone + chain), `spawnBeam`/`updateBeams` (tracers, 90 max).
16. **Enemies** — 5 `ENEMY_DEFS` (grunt, runner, spitter, brute, drone), `spawnEnemy` (HP/speed/damage scaled by difficulty and wave), `damageEnemy` (spawn protection), `killEnemy` (score, loot, corpse), `updateEnemies` (facing, knockback, strafe, line of sight, shoot or melee, flying, separation, obstacle avoidance, collision, edge clamp, animation, health bar), corpses.
17. **Projectiles** — enemy orbs (`fireOrb`, `updateOrbs`, gravity, player/decor collision) and player rockets (`spawnRocket`, `updateRockets`, decor/enemy raycast → explosion).
18. **Explosions and destruction** — `damageCollider`, `destroyCollider` (crate loot), `explode(x,y,z,radius,dmgE,dmgP,dmgW)` (enemies, player, decor). Chain-exploding barrels.
19. **Pickups** — `spawnPickup`, `collectPickup` (health, apple, ammo, shield, weapon), `updatePickups` (physics, magnet, 35 s lifetime, 60 max).
20. **Chests** — `buildChests` (5-6 depending on difficulty), `addSupplyChest` (drop), `rollChestContent` (weapon/ammo/health/shield/points/maxhp), `grantChest`, `updateChests` (opening, beacon, proximity highlight).
21. **Events** — 5 types (meteor, shower, supply, storm, quake), scheduled during a wave (`startEvent`, `updateEvents`), telegraphed meteors (`addMeteor`, `updateMeteors`), storm = fog ×3, quake = shake + area damage.
22. **HUD and screens** — `updateHUD`, `updateHUDWeapons`, `refreshWeaponHUD`, `toast`, `banner`, `eventBanner`, `showHitmark`, 128×128 minimap canvas (`prerenderMinimap`, `drawMinimap` throttled to 10 Hz), pause screen, end screen (best score in `localStorage` key `ps3d_best_<diffId>`), menu (seed, difficulty, records), `backToMenu`, orbital preview camera behind the menu.
23. **Input** — `keys`, keyboard (`keydown/keyup/blur`), mouse (`mousedown/mouseup/contextmenu/mousemove` + pointer lock), wheel, `pointerlockchange` (auto pause), `doDash`, `toggleView`.
24. **Player physics** — `updatePlayer`: timers, yaw-relative movement, dash, super-jump (impulse `P.velF`), slam, collision, gravity, auto-fire, model animation, first-person weapon (bob, recoil, reload), flash.
25. **Camera** — `updateCamera`: FOV zoom (sniper), shake, first-person view, third-person shoulder view with camera collision (`rayWorld`).
26. **Run flow** — `startGame`, `startWave` (10 waves, `WAVES_TOTAL`), `updateWaves` (spawn queue, line-of-sight points, wave end → `offerMods` or `endGame(true)`), `offerMods`, `applyMod`, `endGame`, `openPause/closePause/togglePause`, `cleanupRunObjects`, `frame(now)` (state machine `menu/playing/paused/mods/end`, dt clamped to 0.05).
27. **Debug API** — `window.__PS3D` exposes `G`, `P`, `WORLD`, arrays and spawn/damage/event functions (used by automated tests).

### What does not exist (do not invent it)

No server or network, no progression save (only best score per difficulty),
no asset files (models, textures and sounds are generated), no physics engine
(AABB + home-made raycasts), no pathfinding (steering + wall sliding), no
touch/gamepad controls, no post-processing, no sky/projected shadows, no
physical push collision by enemies (they stop at range and deal damage), a
single arena with 10 waves.

### Points of friction observed

- **Untyped entities**: player, enemies, projectiles, pickups, chests and meteors are plain object literals without a shared contract. The player is not an entity like the others (no `radius`/`height`/`mesh` in `P`).
- **Scattered damage**: `damageEnemy`, `hurtPlayer`, `damageCollider` and `explode` are four different entry points, with no unified `isAttacked`.
- **Behaviour in `if` branches**: `tryFire` branches on `w.def.melee/rocket/flamer/tesla`; `updateEnemies` on `D.ranged/heavy/flying`; `grantChest` on `ct.type`.
- **Logic coupled to rendering and the DOM**: `explode` triggers sound, shake and particles; `updateHUD` rewrites the DOM every frame; `giveWeapon`/`grantChest` call `updateHUDWeapons`/`toast`.
- **Mutable shared state**: `RARITIES[i].idx` is written when a weapon is created; `applyMod('bigmag')` and `refreshWeaponHUD` recompute/overwrite `magSize` (risk of double application); `P.velF` is not initialised in `P`; `fogMul` is written but never read; the `pickup.kind==='weapon'` branch is never populated (`defId`/`rarity` absent).
- **Manual cleanup**: `cleanupRunObjects` enumerates every array; any new object added and forgotten leaks into the scene.
- **Duplication**: `mkLeg`/`mkArm` copied between player and enemies, weapon list rewritten in `updateHUDWeapons` and `updateHUD`, DOM ids hardcoded in 46 places, damage/score/loot scattered across several functions.
- **Performance**: `rayWorld` and `collideCircle` iterate over all `WORLD.colliders` on every call (several hundred AABBs), `rayEnemies` scans `ENEMIES` on every ray; acceptable today, worth watching.

## 3. Entity analysis

|                | Player                                                                                                                                                                                           | NPC              | Monster                                                                                                                                                             |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Exists in v5   | yes                                                                                                                                                                                              | **no** (no NPCs) | yes                                                                                                                                                                 |
| Representation | `P` (state) + `playerMesh` (external model) + `fpGun`                                                                                                                                            | —                | object in `ENEMIES[]` + `mesh` in `mesh.userData`                                                                                                                   |
| Key state      | pos, feetY, vy, onGround, yaw, pitch, hp, maxhp, shieldT/Cd, dashT/Cd, jump state (`jumps`, `superUsed`, `slamming`), weapons, `curW`, timers (reload, fireCd, swap, hurt, invuln, recoil, zoom) | —                | kind, def, pos, hp, maxhp, speed, dmg, radius, height, score, dead, mesh, spawnT, attackCd, fireCd, hitFlash, walk, yaw, knock, strafe, strafeT, avoidT/Dir, stuckT |
| Movement       | keyboard + yaw, dash, super-jump impulse, gravity 25, circle collision r=0.4 h=1.78, terrain support                                                                                             | —                | steering toward the player (or flee/strafe when in range), knockback, separation, obstacle avoidance, gravity for drones, collision `radius*0.82`                   |
| Interactions   | fires, reloads, switches weapon, opens chests (`F`), collects pickups, stomps enemies, suffers `hurtPlayer`                                                                                      | —                | contact melee (cooldown), orb shots (LOS + range), damage through `damageEnemy`, pushes the player in melee                                                         |
| Animations     | procedural legs/arms (walk, jump, idle), gunAnchor, first-person weapon (bob, recoil, reload, swing)                                                                                             | —                | alternating legs/arms, drone rotors, hit flash (scale), corpse fall                                                                                                 |
| Dependencies   | input, camera, HUD, inventory, sounds, world/collisions, mods                                                                                                                                    | —                | `WORLD.colliders`, `P`, `G.diff/G.wave`, `castShot`/`rayEnemies`, loot (`spawnPickup`), sounds, camera (HP billboard)                                               |

**Shared responsibilities (player / future NPCs / monsters)**: transform and
size (radius, height), physical body and movement with collision, health
(`hp`, `maxHp`, `isAttacked(damage, source)`, death), 3D model + shadow +
health bar, hit flash, knockback, clamp to world bounds.

**Responsibilities to keep separate**: keyboard/mouse input, camera, weapons
and inventory, shield/dash/jumps for the player; line of sight, range,
strafing, flying, spawn protection, loot and wave scaling for monsters.

## 4. Proposed target architecture

Principles: ES modules, one class per real concept, composition rather than
deep inheritance, no React dependency in the game loop, Three.js imported as an
npm module (end of the embedded global build). No generic ECS, no framework:
every system remains a short class with `update(dt)`.

Layer distinction:

- **Core**: infrastructure without game rules (`Game`, loop, event bus, RNG, constants).
- **Data**: pure frozen tables (themes, difficulties, weapons, rarities, mods, enemies, events).
- **Entities**: state and identity (`Entity` → `Actor` → `Player`/`Enemy`; `Projectile`, `Pickup`, `Chest`, `Meteor`).
- **Components**: small reusable blocks owned by an entity (`Health`, `Weaponry`, `AiProfile`, `Rig`), not systems.
- **Systems**: cross-entity behaviour applied every frame (combat, AI, projectiles, explosions, pickups, chests, waves, events, FX, camera, audio).
- **Managers**: own and run one domain (`WorldManager`/`World`, `WaveSystem`, `AudioSystem`, `RenderSystem`).
- **Rendering**: `Renderer` (scene, lights, fog, resize) and `ModelFactory` (all procedural models).
- **UI**: React for display and menu inputs only; it reads a state snapshot through the event bus and carries no game rule.

Recommended tree (kebab-case, English code, French UI text):

```text
src/
  main.jsx
  App.jsx
  game/
    data/
      themes.js
      difficulties.js
      weapons.js
      rarities.js
      mods.js
      enemies.js
      events.js
    core/
      game.js            # Game: state machine, startup, orchestration
      game-loop.js       # GameLoop: requestAnimationFrame, clamped dt
      event-bus.js       # minimal EventBus (on/emit/off)
      rng.js             # hashSeed, SeededRandom (mulberry32)
      constants.js       # TILE, MAP_SIZE, WORLD_HALF, WAVES_TOTAL
    render/
      renderer.js        # scene, camera, lights, fog, resize
      model-factory.js   # weapons, player, enemies, chests, pickups
      particle-pool.js   # particles (points)
      weather.js         # weather as points
    world/
      world.js           # World: root group, theme, spawn, collider registry
      world-generator.js # deterministic generation (seed)
      collider.js        # Collider (AABB + metadata)
      buildings.js       # house, warehouse, lab, bunker, ruin, tower
      props.js           # barrel, crate, container, rock, tree, lamp, palisade
      collision.js       # queries: circleVsColliders, rayVsColliders, rayVsActors
      minimap-renderer.js
    entities/
      entity.js          # Entity: id, position, alive
      actor.js           # Actor extends Entity: hp, isAttacked(), die()
      player.js          # Player extends Actor
      enemy.js           # Enemy extends Actor
      projectile.js      # Projectile (orbs and rockets)
      pickup.js
      chest.js
      meteor.js
    components/
      health.js
      weaponry.js        # inventory, current weapon, ammo, reload
      ai-profile.js      # behaviour parameters (melee/ranged/flying/heavy)
      rig.js             # model references (legs, arms, torso, anchor)
    systems/
      input-system.js
      player-movement-system.js
      enemy-ai-system.js
      combat-system.js   # hitscan, melee, flamethrower, tesla, rockets
      projectile-system.js
      explosion-system.js
      pickup-system.js
      chest-system.js
      wave-system.js
      event-system.js
      fx-system.js       # tracers, shake, flash
      camera-controller.js
      audio-system.js    # WebAudio synthesis + SFX
      hud-bridge.js      # publishes a HUD snapshot at ~10 Hz to React
  ui/
    hud.jsx
    menu-screen.jsx
    pause-screen.jsx
    mod-picker.jsx
    end-screen.jsx
  assets/
```

Dependency rules: `data` depends on nothing; `entities` and `components`
depend on `data` and `core`; `systems` depend on entities/managers but never
on `ui`; `ui` only depends on `hud-bridge` and the bus; `game.js` is the only
one that knows everything.

Key requirement: **`Actor.isAttacked(damage, source)` is the single damage
entry point**. Rays, explosions, melee, orbs and rockets all call this method;
the relevant systems listen to the bus (`actor-hit`, `actor-killed`,
`collider-destroyed`) to produce score, loot, effects and sounds.

## 5. Migration plan

Every step is playable or verifiable, ends on a branch and never touches
`legacy/`.

0. **Preparation** — install `three` (version ≥ r150 matching the embedded build) and check the ES module import in Vite; keep `legacy/` as-is as the reference.
1. **Foundation** — `Renderer`, `GameLoop`, `EventBus`, `rng`, `constants`, `Game` with an empty state machine and a scene (temporary ground, lights, resize). Goal: build + lint OK, minimal React menu screen wired to `G.state`.
2. **Data and rendering** — extract `data/*`, `ModelFactory`, `ParticlePool`, `Weather`, `AudioSystem`. Check: a test scene showing the 12 weapons, the player, the 5 enemies, a chest and a pickup (no logic).
3. **World and collisions** — `Collider`, `World`, `WorldGenerator`, `buildings`, `props`, `collision`, `MinimapRenderer`. Check: same seed → same colliders and same minimap as v5.
4. **Entities and player** — `Entity`, `Actor` (`isAttacked`), `Player`, `InputSystem`, first/third-person view, movement, dash, jump/super-jump/slam, camera. First playable step: walking around the arena.
5. **Weapons and combat** — `Weaponry`, `CombatSystem` (hitscan, melee, flamer, tesla, rocket), `ProjectileSystem`, `ExplosionSystem`, decor destruction. Check: firing, reloading, weapon switching, chain barrels.
6. **Enemies and waves** — `Enemy`, `AiProfile`, `EnemyAiSystem`, `WaveSystem`. Check: 10 waves, compositions and scaling, loot, corpses, victory/defeat.
7. **Progression and interactives** — mods, chests, supply drops, pickups, events, `localStorage` records.
8. **Full React UI** — HUD (HP, shield, ammo, waves, score, banner, prompt), menu (seed, difficulty, records), pause, mod picker, end screen, minimap.
9. **Switchover and cleanup** — `App.jsx` mounts the game, removal of `legacy/` and Vite template leftovers once parity is validated.

**Dependencies to preserve**

- Loop order: player → enemies → orbs → rockets → pickups → chests → beams → waves → events → camera → HUD.
- Determinism: `hashSeed` (FNV-1a), `mulberry32` and the **exact draw order** inside `genWorld` (buildings, props, chests) so existing seeds produce the same world.
- Values and formulas: difficulty × wave multipliers, rarity × mod, fire rate, recoil, range, per-wave spawn thresholds.
- Aiming details: ray cast from the camera in first person, from the barrel in third person; recoil applied before spread; penetration step 0.15; 6 iterations max.
- Physics: radius 0.4 / height 1.78, support tolerances (±0.45/0.35), gravity 25, `dt` clamp 0.05, world clamp at ±(HALF−2).
- Spawns: distance 15-34, protection 0.25/0.55 s, enemy separation, stuck detection.
- Third-person camera with occlusion, sniper FOV zoom, automatic pause on pointer lock loss.
- French texts, `localStorage` keys `ps3d_best_<diffId>`, and a dev equivalent of `window.__PS3D` if automated tests depend on it.

**Legacy code that can eventually be removed**

`makeNoise`, `rarityFor`, `extraHeal`, `fogMul`, `hudAcc`, `dashTrailT`, the
`pickup.kind === 'weapon'` branch, the write to `RARITIES[].idx`, the embedded
global Three.js build, all static HTML/CSS (replaced by React).

**Main regression risks**

- Different seeds if the draw order changes (world not reproducible compared to v5).
- Double application of the `bigmag` mod (already fragile in legacy).
- Weapon damage: forgetting the rarity factor, pellet falloff or difficulty multipliers.
- Physics: climbing on crates, stomp/slam, collisions in doors and windows.
- Aiming: `rayEnemies` computes the intersection in 2D (X, Z) then checks the height at the found point, which approximates ray slope; keep it as-is or fix it consciously.
- Pointer lock and keyboard focus (lock loss = pause), loop still running while paused (rendering preserved).
