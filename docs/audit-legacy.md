# Audit technique — Pixel Siege 3D (legacy)

Source analysée : `legacy/pixel-siege-3d.html` (v5), 3 117 lignes, 812 Ko.
Aucun code modifié. Ce document décrit uniquement ce qui existe.

## 1. Vue d'ensemble du fichier

| Bloc                 | Lignes   | Poids   | Contenu                                                               |
| -------------------- | -------- | ------- | --------------------------------------------------------------------- |
| `<head>` + `<style>` | 1-103    | ~5 Ko   | CSS unique (menus, HUD, overlays), polices système, palette violet/or |
| HTML                 | 105-193  | ~4 Ko   | `canvas#gl`, `#hud`, `#menu`, `#pause`, `#mods`, `#end` (5 écrans)    |
| `<script>` Three.js  | 195-202  | ~670 Ko | build global `THREE.*` embarqué (r150+, déprécié par Three.js)        |
| `<script>` jeu       | 203-3115 | ~131 Ko | une seule IIFE `'use strict'`, 2 913 lignes                           |

Le script de jeu ne contient ni module, ni classe, ni import : **146 fonctions** de premier niveau, **75 déclarations `const`/`let` globales**, **22 `addEventListener`**, **46 ids DOM** lus via un helper `$()`.

Tout passe par un contexte partagé unique :

- `G` : état de partie (state, diff, theme, seed, wave, kills, score, time, view, mods, shake, flash, event…)
- `P` : état du joueur (pos, feetY, vy, yaw/pitch, hp, shield, dash, armes, timers…)
- `WORLD` : monde (group, colliders[], seed, theme, rng, spawn, chestSpots, barrelList, crateList, structures, occ…)
- `AU` : audio ; `keys` : entrées ; `camera`, `scene`, `renderer`, `MATCACHE`
- tableaux globaux : `ENEMIES`, `ORBS`, `ROCKETS`, `PICKUPS`, `CHESTS`, `METEORS`, `CORPSES`, `BEAMS`, `parts`, `wData`

L'état logique et le graphe Three.js sont mélangés (le collider porte `mesh`, le mesh porte `userData.col`, le joueur porte son mesh dans une variable externe `playerMesh`).

## 2. Systèmes réellement présents

1. **Utilitaires et aléatoire** — `clamp/lerp/rnd`, `hashSeed` (FNV-1a), `mulberry32`, `makeRng` (générateur graine avec `int/pick/chance/range/shuffle`). `makeNoise` est défini mais jamais appelé.
2. **Audio** — synthèse WebAudio pure (`AU`, `initAudio`, `tone`, `SFX`), aucun fichier son. Un `SFX` par famille d'arme + événements (explosion, dégâts, coffre, vague, saut, slam…). Coupure son via `M`.
3. **Thèmes** — 5 entrées `THEMES` (ruines, désert, néon, boréal, toxique) avec ciel, brouillard, soleil, sol, murs, accents, météo. `themeFor(seed)` = `seed % 5`.
4. **Difficultés** — 4 entrées `DIFFS` (count, hp, dmg, speed, scoreMul, loot, armes de départ, munitions de départ). `extraHeal` n'est jamais lu.
5. **Rendu et matériaux** — `BOXG` partagé, cache `MATCACHE` via `MAT(hex, opts)` et `EMIT(hex)`, `shadeHex`. `WebGLRenderer` (pixelRatio ≤ 1.5), caméra perspective, `HemisphereLight`, `DirectionalLight`, `FogExp2`, resize.
6. **Texture de sol** — canvas 64×64 généré à partir de la seed (`makeGroundTexture`), en `NearestFilter`/`RepeatWrapping`.
7. **Particules** — pool de 1 400 points (`BufferGeometry`, positions + couleurs), `spawnParticle`, `burst`, `updateParticles` (gravité, rebond au sol, drag).
8. **Météo** — 600 points autour de la caméra (`setWeather`, `updateWeatherVisual`), 5 variantes (rain, dust, embers, snow, spores), pilotée par le thème.
9. **Génération procédurale du monde** — grille d'occupation 64×64 tuiles de 2,5 (160×160 unités), `worldBox` (mesh + AABB collider), `clearWorld`, `buildWallSide` (murs segmentés autour d'ouvertures), `sideOpenings` (portes/fenêtres/trous), `buildingFloor`, 6 constructeurs de bâtiments (`buildHouse`, `buildWarehouse`, `buildLab`, `buildBunker`, `buildRuin`, `buildTower`), 7 accessoires (`propBarrel`, `propCrate`, `propContainer`, `propRock`, `propTree`, `propLamp`, `propPalisade`), `genWorld` (routes en croix, place centrale, murs de bord, placement 9-12 bâtiments, accessoires sur tuiles libres via `takeSpot(minR)`, pré-rendu minimap). Retourne `{seed, seedStr, theme}`.
10. **Collisions et raycasts** — maison, sans moteur physique : `collideCircle` (cercle vs AABB, résolution + hauteur de support), `rayAABB`, `rayWorld` (décor + sol y=0), `rayEnemies` (cylindres verticaux), `isFreeSpot`, `randomFreeSpot`.
11. **Armes (données)** — 12 définitions `WEAPONS` (pistol, smg, shotgun, rifle, sniper, railgun, minigun, rocket, flamer, tesla, axe, duals) avec cadence, chargeur, spread, pellets, perforation, recul, zoom, modificateur de vitesse, sous-objets `rocket/flamer/tesla/melee`. 5 raretés `RARITIES` (multiplicateur de dégâts). `rarityFor` défini mais jamais appelé.
12. **Modèles 3D procéduraux** — `buildWeaponModel` (12 armes, renvoie `{group, muzzle, muzzle2}`), `buildPlayerModel` (boîtes, pivots jambes/bras, `gunAnchor`, ombre), `buildEnemyModel` (humanoïde par taille, drone à rotors, barre de vie billboard), `buildChestModel`, `buildPickupModel`. Helpers `vb`/`vc`.
13. **Joueur** — état `P`, modèle 3e personne `playerMesh`, arme 1re personne `fpGun` montée sur la caméra, `muzzleWorldPos`.
14. **Inventaire et mods** — `makeWeaponInstance`, `curWeapon`, `weaponDmg`, `giveWeapon` (fusion/amélioration + bascule auto), `switchWeapon`, `cycleWeapon`, 12 `MODS` et leurs multiplicateurs (`hasMod`, `moveMul`, `dmgMul`, `spreadMul`, `reloadMul`, `fireRateMul`, `shieldDur`, `shieldCD`, `dashCD`, `lootMul`).
15. **Combat** — `tryFire` (dispatch par type d'arme), `beginReload`/`finishReload`, `castShot` (rayon + perforation multi-cibles, 6 itérations max), `pelletsFalloff`, `handleWorldHit` (décor, barils, mod explosif), `doMelee` (arc + knockback), `doFlamer` (3 rayons + flammes), `doTesla` (cible dans un cône + chaîne), `spawnBeam`/`updateBeams` (traceurs, 90 max).
16. **Ennemis** — 5 définitions `ENEMY_DEFS` (grunt, runner, spitter, brute, drone), `spawnEnemy` (PV/vitesse/dégâts mis à l'échelle par difficulté et vague), `damageEnemy` (protection au spawn), `killEnemy` (score, butin, cadavre), `updateEnemies` (orientation, knockback, strafe, ligne de vue, tir ou mêlée, vol, séparation, contournement d'obstacle, collision, clamp aux bords, animation, barre de vie), cadavres.
17. **Projectiles** — orbes ennemis (`fireOrb`, `updateOrbs`, gravité, collision joueur/décor) et roquettes joueur (`spawnRocket`, `updateRockets`, raycast décor/ennemis → explosion).
18. **Explosions et destruction** — `damageCollider`, `destroyCollider` (butin des caisses), `explode(x,y,z,radius,dmgE,dmgP,dmgW)` (ennemis, joueur, décor). Barils explosifs en chaîne.
19. **Pickups** — `spawnPickup`, `collectPickup` (health, apple, ammo, shield, weapon), `updatePickups` (physique, aimant, durée 35 s, 60 max).
20. **Coffres** — `buildChests` (5-6 selon difficulté), `addSupplyChest` (chute), `rollChestContent` (weapon/ammo/health/shield/points/maxhp), `grantChest`, `updateChests` (ouverture, balise, surbrillance de proximité).
21. **Événements** — 5 types (meteor, shower, supply, storm, quake), planifiés pendant une vague (`startEvent`, `updateEvents`), météores télégraphiés (`addMeteor`, `updateMeteors`), tempête = brouillard ×3, séisme = secousse + dégâts de zone.
22. **HUD et écrans** — `updateHUD`, `updateHUDWeapons`, `refreshWeaponHUD`, `toast`, `banner`, `eventBanner`, `showHitmark`, minimap canvas 128×128 (`prerenderMinimap`, `drawMinimap` throttlé à 10 Hz), écran de pause, écran de fin (record `localStorage` clé `ps3d_best_<diffId>`), menu (seed, difficulté, records), `backToMenu`, caméra d'aperçu orbitale derrière le menu.
23. **Entrées** — `keys`, clavier (`keydown/keyup/blur`), souris (`mousedown/mouseup/contextmenu/mousemove` + pointer lock), molette, `pointerlockchange` (pause auto), `doDash`, `toggleView`.
24. **Physique du joueur** — `updatePlayer` : timers, déplacement relatif au yaw, dash, super-saut (impulsion `P.velF`), écrasement/slam, collision, gravité, tir auto, animation modèle, arme 1re personne (bob, recul, rechargement), flash.
25. **Caméra** — `updateCamera` : zoom FOV (sniper), secousse, vue 1re personne, vue 3e épaule avec collision caméra (`rayWorld`).
26. **Déroulé de partie** — `startGame`, `startWave` (10 vagues, `WAVES_TOTAL`), `updateWaves` (file d'apparition, points avec ligne de vue, fin de vague → `offerMods` ou `endGame(true)`), `offerMods`, `applyMod`, `endGame`, `openPause/closePause/togglePause`, `cleanupRunObjects`, `frame(now)` (machine d'états `menu/playing/paused/mods/end`, `dt` borné à 0.05).
27. **API de debug** — `window.__PS3D` expose `G`, `P`, `WORLD`, tableaux, fonctions de spawn/dégâts/événements (utilisée par les tests automatiques).

### Ce qui n'existe pas (à ne pas inventer)

Pas de serveur ni de réseau, pas de sauvegarde de progression (uniquement le meilleur score par difficulté), pas de fichiers d'assets (modèles, textures et sons générés), pas de moteur physique (AABB + raycasts maison), pas de pathfinding (steering + glissement le long des murs), pas de contrôle tactile/manette, pas de post-traitement, pas de ciel/ombres projetées, pas de collision physique poussée par les ennemis (ils s'arrêtent à portée et infligent des dégâts), une seule arène de 10 vagues.

### Points de friction relevés

- **Entités non typées** : joueur, ennemis, projectiles, pickups, coffres, météores sont des objets littéraux sans contrat commun. Le joueur n'est pas une entité comme les autres (pas de `radius`/`height`/`mesh` dans `P`).
- **Dégâts éclatés** : `damageEnemy`, `hurtPlayer`, `damageCollider`, `explode` sont quatre points d'entrée différents, aucun `isAttacked` unifié.
- **Comportements dans des `if`** : `tryFire` branche sur `w.def.melee/rocket/flamer/tesla` ; `updateEnemies` sur `D.ranged/heavy/flying` ; `grantChest` sur `ct.type`.
- **Logique couplée au rendu et au DOM** : `explode` déclenche son, secousse et particules ; `updateHUD` réécrit le DOM à chaque frame ; `giveWeapon`/`grantChest` appellent `updateHUDWeapons`/`toast`.
- **État partagé mutable** : `RARITIES[i].idx` est écrit à la création d'une arme ; `applyMod('bigmag')` et `refreshWeaponHUD` recalculent/écrasent `magSize` (risque de double application) ; `P.velF` n'est pas initialisé dans `P` ; `fogMul` est écrit mais jamais lu ; branche `pickup.kind==='weapon'` jamais alimentée (`defId`/`rarity` absents).
- **Nettoyage manuel** : `cleanupRunObjects` énumère chaque tableau ; tout nouvel objet ajouté et oublié fuit dans la scène.
- **Duplication** : `mkLeg`/`mkArm` copiés entre joueur et ennemis, liste d'armes réécrite dans `updateHUDWeapons` et `updateHUD`, ids DOM codés en dur à 46 endroits, dégâts/score/butin dispersés dans plusieurs fonctions.
- **Perf** : `rayWorld` et `collideCircle` parcourent tout `WORLD.colliders` à chaque appel (plusieurs centaines d'AABB), `rayEnemies` scanne `ENEMIES` à chaque rayon ; acceptable aujourd'hui, à surveiller.

## 3. Analyse des entités

|                 | Joueur                                                                                                                                                                                              | PNJ                 | Monstre                                                                                                                                                             |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Existe en v5    | oui                                                                                                                                                                                                 | **non** (aucun PNJ) | oui                                                                                                                                                                 |
| Représentation  | `P` (état) + `playerMesh` (modèle externe) + `fpGun`                                                                                                                                                | —                   | objet dans `ENEMIES[]` + `mesh` dans `mesh.userData`                                                                                                                |
| Propriétés clés | pos, feetY, vy, onGround, yaw, pitch, hp, maxhp, shieldT/Cd, dashT/Cd, danse des sauts (`jumps`, `superUsed`, `slamming`), armes, `curW`, timers (reload, fireCd, swap, hurt, invuln, recoil, zoom) | —                   | kind, def, pos, hp, maxhp, speed, dmg, radius, height, score, dead, mesh, spawnT, attackCd, fireCd, hitFlash, walk, yaw, knock, strafe, strafeT, avoidT/Dir, stuckT |
| Déplacement     | clavier + yaw, dash, impulsion de super-saut, gravité 25, collision cercle r=0.4 h=1.78, support de terrain                                                                                         | —                   | steering vers le joueur (ou fuite/strafe si portée), knockback, séparation, contournement, gravité impliquée pour les drones, collision `radius*0.82`               |
| Interactions    | tire, recharge, change d'arme, ouvre les coffres (`F`), ramasse les pickups, écrase les ennemis, subit `hurtPlayer`                                                                                 | —                   | mêlée au contact (cooldown), tir d'orbes (LOS + portée), dégâts via `damageEnemy`, push du joueur au corps à corps                                                  |
| Animations      | jambes/bras procéduraux (marche, saut, repos), gunAnchor, arme 1re personne (bob, recul, reload, swing)                                                                                             | —                   | jambes/bras alternés, rotors de drone, flash de touche (scale), chute du cadavre                                                                                    |
| Dépendances     | entrées, caméra, HUD, inv, sons, monde/collisions, mods                                                                                                                                             | —                   | `WORLD.colliders`, `P`, `G.diff/G.wave`, `castShot`/`rayEnemies`, butin (`spawnPickup`), sons, caméra (billboard des PV)                                            |

**Responsabilités partageables (joueur / futurs PNJ / monstres)** : transformation et taille (rayon, hauteur), corps physique et déplacement avec collision, santé (`hp`, `maxHp`, `isAttacked(damage, source)`, mort), modèle 3D + ombre + barre de vie, flash de touche, knockback, clamp aux limites du monde.

**Responsabilités à garder indépendantes** : entrées clavier/souris, caméra, armes et inventaire, bouclier/dash/sauts pour le joueur ; ligne de vue, portée, strafe, vol, protection au spawn, butin et mise à l'échelle des vagues pour les monstres.

## 4. Architecture cible proposée

Principes : modules ES, une classe par concept réel, composition plutôt qu'héritage profond, aucune dépendance à React dans la boucle de jeu, Three.js importé en module npm (fin du build global embarqué). Pas d'ECS générique, pas de framework : chaque système reste une classe courte avec `update(dt)`.

Distinction des couches :

- **Core** : infrastructure sans règle de jeu (`Game`, boucle, bus d'événements, RNG, constantes).
- **Data** : tables pures et gelées (thèmes, difficultés, armes, raretés, mods, ennemis, événements).
- **Entités** : état et identité (`Entity` → `Actor` → `Player`/`Enemy` ; `Projectile`, `Pickup`, `Chest`, `Meteor`).
- **Composants** : petits blocs possédés par une entité, réutilisables (`Health`, `Weaponry`, `AiProfile`, `Rig`), pas des systèmes.
- **Systèmes** : comportement transverse appliqué à chaque frame (combat, IA, projectiles, explosions, pickups, coffres, vagues, événements, FX, caméra, audio).
- **Managers** : proprient et font tourner un domaine (`WorldManager`/`World`, `WaveSystem`, `AudioSystem`, `RenderSystem`).
- **Rendu** : `Renderer` (scène, lumières, brouillard, resize) et `ModelFactory` (tous les modèles procéduraux).
- **UI** : React uniquement pour l'affichage et les entrées de menu ; elle lit un instantané de l'état via le bus d'événements, elle ne porte aucune règle de jeu.

Arborescence recommandée (kebab-case, code en anglais, textes UI en français) :

```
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
      game.js            # Game : machine d'états, démarrage, orchestration
      game-loop.js       # GameLoop : requestAnimationFrame, dt borné
      event-bus.js       # EventBus minimal (on/emit/off)
      rng.js             # hashSeed, SeededRandom (mulberry32)
      constants.js       # TILE, MAP_SIZE, WORLD_HALF, WAVES_TOTAL
    render/
      renderer.js        # scène, caméra, lumières, brouillard, resize
      model-factory.js   # armes, joueur, ennemis, coffres, pickups
      particle-pool.js   # particules (points)
      weather.js         # météo en points
    world/
      world.js           # World : groupe racine, thème, spawn, registre des colliders
      world-generator.js # génération déterministe (seed)
      collider.js        # Collider (AABB + métadonnées)
      buildings.js       # house, warehouse, lab, bunker, ruin, tower
      props.js           # barrel, crate, container, rock, tree, lamp, palisade
      collision.js       # requêtes : circleVsColliders, rayVsColliders, rayVsActors
      minimap-renderer.js
    entities/
      entity.js          # Entity : id, position, alive
      actor.js           # Actor extends Entity : hp, isAttacked(), die()
      player.js          # Player extends Actor
      enemy.js           # Enemy extends Actor
      projectile.js      # Projectile (orbes et roquettes)
      pickup.js
      chest.js
      meteor.js
    components/
      health.js
      weaponry.js        # inventaire, arme courante, munitions, rechargement
      ai-profile.js      # paramètres de comportement (melee/ranged/flying/heavy)
      rig.js             # références au modèle (jambes, bras, torse, ancre)
    systems/
      input-system.js
      player-movement-system.js
      enemy-ai-system.js
      combat-system.js   # hitscan, mêlée, lance-flammes, tesla, roquettes
      projectile-system.js
      explosion-system.js
      pickup-system.js
      chest-system.js
      wave-system.js
      event-system.js
      fx-system.js       # traceurs, secousses, flash
      camera-controller.js
      audio-system.js    # synthèse WebAudio + SFX
      hud-bridge.js      # publie un instantané HUD à ~10 Hz vers React
  ui/
    hud.jsx
    menu-screen.jsx
    pause-screen.jsx
    mod-picker.jsx
    end-screen.jsx
  assets/
```

Règles de dépendance : `data` ne dépend de rien ; `entities` et `components` dépendent de `data` et de `core` ; `systems` dépendent des entités/managers mais jamais de `ui` ; `ui` ne dépend que de `hud-bridge` et du bus ; `game.js` est le seul à connaître tout le monde.

Point clé demandé : **`Actor.isAttacked(damage, source)` est l'unique point d'entrée des dégâts**. Les rayons, explosions, mêlées, orbes et roquettes appellent tous cette méthode ; les systèmes concernés écoutent le bus (`actor-hit`, `actor-killed`, `collider-destroyed`) pour produire score, butin, effects et sons.

## 5. Plan de migration

Chaque étape est jouable ou vérifiable, se termine sur une branche et ne touche pas `legacy/`.

0. **Préparation** — installer `three` (version ≥ r150 conforme au build embarqué) et vérifier l'import ES module dans Vite ; conserver `legacy/` tel quel comme référence.
1. **Socle** — `Renderer`, `GameLoop`, `EventBus`, `rng`, `constants`, `Game` avec machine d'états vide et une scène (sol temporaire, lumières, resize). Objectif : build + lint OK, écran menu React minimal branché sur `G.state`.
2. **Données et rendu** — extraire `data/*`, `ModelFactory`, `ParticlePool`, `Weather`, `AudioSystem`. Vérification : une scène de test qui affiche les 12 armes, le joueur, les 5 ennemis, un coffre et un pickup (aucune logique).
3. **Monde et collisions** — `Collider`, `World`, `WorldGenerator`, `buildings`, `props`, `collision`, `MinimapRenderer`. Vérification : même seed → mêmes colliders et même minimap que la v5.
4. **Entités et joueur** — `Entity`, `Actor` (`isAttacked`), `Player`, `InputSystem`, vue 1re/3e, déplacement, dash, saut/super-saut/slam, caméra. Première étape jouable : on déambule dans l'arène.
5. **Armes et combat** — `Weaponry`, `CombatSystem` (hitscan, mêlée, flamer, tesla, roquette), `ProjectileSystem`, `ExplosionSystem`, destruction du décor. Vérification : tir, rechargement, changement d'arme, barils en chaîne.
6. **Ennemis et vagues** — `Enemy`, `AiProfile`, `EnemyAiSystem`, `WaveSystem`. Vérification : 10 vagues, compositions et mises à l'échelle, butin, cadavres, victoire/défaite.
7. **Progression et interactifs** — mods, coffres, cargaisons, pickups, événements, records `localStorage`.
8. **UI React complète** — HUD (PV, bouclier, munitions, vagues, score, bannière, prompt), menu (seed, difficulté, records), pause, choix de mod, fin de partie, minimap.
9. **Bascule et nettoyage** — `App.jsx` monte le jeu, suppression de `legacy/` et des restes du template Vite une fois la parité validée.

**Dépendances à préserver**

- Ordre de la boucle : joueur → ennemis → orbes → roquettes → pickups → coffres → traceurs → vagues → événements → caméra → HUD.
- Déterminisme : `hashSeed` (FNV-1a), `mulberry32` et **l'ordre exact des tirages** dans `genWorld` (bâtiments, accessoires, coffres) si on veut que les seeds existantes redonnent le même monde.
- Valeurs et formules : multiplicateurs difficulté × vague, rareté × mod, cadence, recul, portée, seuils d'apparition par vague.
- Détails de visée : rayon lancé depuis la caméra en 1re personne, depuis le canon en 3e ; recul appliqué avant le spread ; perforation avec pas de 0.15 ; 6 itérations max.
- Physique : rayon 0.4 / hauteur 1.78, tolérances de support (±0.45/0.35), gravité 25, clamp `dt` 0.05, clamp du monde à ±(HALF−2).
- Spawn : distance 15-34, protection 0.25/0.55 s, séparation entre ennemis, détection de blocage.
- Caméra 3e avec occlusion, zoom FOV sniper, pause automatique à la perte du pointer lock.
- Textes français, clés `localStorage` `ps3d_best_<diffId>`, et un équivalent dev de `window.__PS3D` si les tests automatiques en dépendent.

**Code legacy supprimable à terme**

`makeNoise`, `rarityFor`, `extraHeal`, `fogMul`, `hudAcc`, `dashTrailT`, la branche `pickup.kind === 'weapon'`, l'écriture de `RARITIES[].idx`, le build global Three.js embarqué, tout le HTML/CSS statique (remplacé par React).

**Risques de régression principaux**

- Seeds différentes si l'ordre des tirages change (monde non reproductible par rapport à la v5).
- Double application du mod `bigmag` (déjà fragile dans le legacy).
- Dégâts des armes : oublier le facteur de rareté, le falloff pellets ou les multiplicateurs de difficulté.
- Physique : montée sur les caisses, écrasement/slam, collisions dans les portes et fenêtres.
- Visée : `rayEnemies` calcule l'intersection en 2D (X, Z) puis vérifie la hauteur au point trouvé, ce qui approxime la pente des rayons ; à conserver tel quel ou à corriger consciemment.
- Pointer lock et focus clavier (perte de lock = pause), boucle qui continue en pause (rendu conservé).
