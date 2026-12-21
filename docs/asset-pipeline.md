# Asset pipeline — `src/game/render/`

The rendering layer is ready to load external `.glb`, `.gltf` and texture
assets, while the project owner supplies the actual models and textures. No
asset file is committed and no placeholder asset is generated: the rendering
system works with an empty asset directory, and `AssetManager` starts with an
empty registry.

## 1. Where external assets go

Vite serves static files from `public/`. External models and textures belong
under `public/assets/`, which is exposed at `/assets/`:

```text
public/
└── assets/
    ├── models/
    │   ├── player.glb
    │   ├── enemies/
    │   │   ├── grunt.glb
    │   │   └── drone.glb
    │   ├── weapons/
    │   │   ├── pistol.glb
    │   │   └── rocket.glb
    │   └── environment/
    │       ├── crate.glb
    │       └── barrel.glb
    └── textures/
        └── ...
```

Nothing is required to exist yet. Register an identifier only once its file is
present so the registry never contains broken references.

The `public/assets/textures/` sub-directories match the categories of the
texture catalogue (`docs/textures-catalogue.md`) and are produced one file at a
time following `docs/texture-production-rules.md`. A directory stays empty
until its first texture is produced; no placeholder file is ever committed.

## 2. Asset naming conventions

Identifiers are stable names exposed by `src/game/render/asset-registry.js`,
separate from file paths and from gameplay data:

| Identifier                     | Asset type | Purpose               |
| ------------------------------ | ---------- | --------------------- |
| `ASSET_IDS.PLAYER_MODEL`       | `model`    | Player model          |
| `ASSET_IDS.ENEMY_GRUNT`        | `model`    | Basic enemy (grunt)   |
| `ASSET_IDS.ENEMY_DRONE`        | `model`    | Flying enemy (drone)  |
| `ASSET_IDS.WEAPON_PISTOL`      | `model`    | Pistol weapon model   |
| `ASSET_IDS.WEAPON_ROCKET`      | `model`    | Rocket launcher model |
| `ASSET_IDS.ENVIRONMENT_CRATE`  | `model`    | Crate prop            |
| `ASSET_IDS.ENVIRONMENT_BARREL` | `model`    | Explosive barrel prop |

File names stay kebab-case (`player.glb`, `enemy-grunt.glb`,
`weapon-rocket.glb`) while identifiers stay UPPER_SNAKE_CASE constants. A path
is registered against an identifier at runtime; it is never hardcoded in
gameplay definitions or entity classes.

## 3. Model registration

`AssetManager` owns the identifier → path mapping, resolves paths, loads
assets asynchronously, caches resources and prevents duplicate simultaneous
loads. It is not a singleton: the composition root creates one instance.

```js
import { TextureLoader } from 'three'
import { ASSET_IDS, ASSET_TYPES } from '../game/render/asset-registry.js'
import { AssetManager } from '../game/render/asset-manager.js'
import { ModelLoader } from '../game/render/model-loader.js'

const modelLoader = new ModelLoader()

const assetManager = new AssetManager({
  basePath: '/assets/',
  loaders: {
    [ASSET_TYPES.MODEL]: modelLoader,
    [ASSET_TYPES.TEXTURE]: new TextureLoader(),
  },
})

assetManager.register(ASSET_IDS.PLAYER_MODEL, 'models/player.glb')
assetManager.register(ASSET_IDS.ENEMY_GRUNT, 'models/enemies/grunt.glb')
```

`assetManager.resolvePath('models/player.glb')` returns
`/assets/models/player.glb`; absolute paths and URLs are kept untouched.
Calling `load(id)` twice returns the cached resource, and concurrent calls
share the same pending promise so the file is fetched once. A failed load
rejects with an explicit error naming the identifier and the resolved path,
and the identifier can be retried later.

## 4. GLB loading

`ModelLoader` wraps Three.js `GLTFLoader` and supports both `.glb` and
`.gltf`. The loaded glTF resource (`scene`, `animations`) is the raw asset
cached by the `AssetManager`; it is never added to the scene directly.

```js
const gltf = await assetManager.load(ASSET_IDS.PLAYER_MODEL)
const { object, animations } = modelLoader.instantiate(gltf)
```

`ModelLoader.instantiate()` uses `SkeletonUtils.clone()`:
geometry, materials and textures are shared by reference with the cached
model, while the scene graph, transforms, bones and animation bindings are
independent for each instance. Skinned meshes are cloned with their own
skeleton, so each instance can be animated and moved separately.

## 5. Model instantiation

`ModelFactory` is the bridge between external assets and game entities. It
resolves the identifier through the `AssetManager`, clones it through the
`ModelLoader` and applies rendering configuration (visibility, shadows,
initial transform). Entities later receive the resulting `ModelInstance`
without importing any loading code.

```js
import { SceneManager } from '../game/render/scene-manager.js'
import { ModelFactory } from '../game/render/model-factory.js'

const sceneManager = new SceneManager()
const modelFactory = new ModelFactory({ assetManager, modelLoader })

const instance = await modelFactory.create(ASSET_IDS.ENEMY_GRUNT, {
  visible: true,
  castShadow: false,
  receiveShadow: false,
  position: { x: 4, y: 0, z: -2 },
})
sceneManager.add(instance.object)
```

A `ModelInstance` exposes `id`, `object`, `animations` and `dispose()`. The
instance owns its cloned scene graph only; it never disposes shared geometry,
materials or textures.

## 6. Texture and material assignment

`MaterialManager` creates and reuses Three.js materials by configuration:
`getMaterial(hex, options)` mirrors the legacy `MAT`, `getEmissive(hex)`
mirrors `EMIT`, and `shadeHex(hex, factor)` mirrors the legacy colour helper.
Identical configurations return the same material instance.

```js
const materialManager = new MaterialManager()

const material = materialManager.getMaterial(0xffffff, {
  texture: floorTexture,
  pixelArt: true,
  repeat: [18, 18],
})
```

`pixelArt: true` configures the texture with the legacy settings: nearest
magnification, mipmapped linear minification, repeated wrapping and sRGB
colour space. Textures can be loaded through the `AssetManager` with the
`texture` asset type and are owned by it; the `MaterialManager` only owns the
materials it creates.

Legacy palette colours stay available from the static theme definitions in
`src/game/data/themes.js`; they are read as-is and never modified for
rendering concerns.

## 7. Animation integration

Each `ModelInstance` carries the `animations` array of its source glTF. A
future animation system creates a `THREE.AnimationMixer` per instance
(`new THREE.AnimationMixer(instance.object)`) and plays clips found in
`instance.animations`. Because skinned models are cloned with independent
skeletons, two instances can play different clips or different times of the
same clip without interfering. Shared clips are treated as immutable data.

## 8. Resource disposal and ownership

| Resource                         | Owner             | Released by                                        |
| -------------------------------- | ----------------- | -------------------------------------------------- |
| Root scene graph                 | `SceneManager`    | `dispose()` detaches children only                 |
| WebGL renderer, lights, fog      | `Renderer`        | `renderer.dispose()`                               |
| Camera                           | `CameraManager`   | `cameraManager.dispose()`                          |
| Loaded glTF sources and textures | `AssetManager`    | `assetManager.unload(id)` / `dispose()`            |
| Cloned model scene graph         | `ModelInstance`   | `instance.dispose()` (detaches, no shared dispose) |
| Materials                        | `MaterialManager` | `materialManager.dispose()`                        |
| Particle buffers and material    | `ParticlePool`    | `particlePool.dispose()`                           |
| Weather buffers and material     | `WeatherRenderer` | `weatherRenderer.dispose()`                        |

All `dispose()` methods are idempotent. Disposing a renderer, manager or pool
makes further use throw an explicit error. Because geometry and materials are
shared between instances, never dispose them from an entity; unload the asset
through its `AssetManager` or dispose the owning manager once every instance
is gone.

## 9. Recommended Blockbench export conventions

These conventions are recommendations for the supplied assets, not
requirements enforced by the loader:

- Export as **GLTF Binary (`.glb`)**. One model per file, no embedded cameras
  or lights.
- Place the origin at the feet, centred in X/Z, with the model standing on
  `y = 0` and +Y up, so entity positions map directly to the model root.
- Keep a single root node per model and avoid negative scales; apply
  transforms before export.
- Name the root node after the asset (`player`, `grunt`, `pistol`) and keep
  mesh names stable for later rig lookups.
- Use low-poly geometry and small palettes; pixel-art textures should use
  nearest-neighbour filtering (the `pixelArt` material option) and stay small
  (64–256 px).
- Embed textures in the `.glb` or keep them beside the model under
  `public/assets/textures/`; avoid external references that leave the public
  directory.
- Keep vertex weights reasonable (Blockbench's default four influences per
  vertex), and export animations as named clips on the same armature.
- Do not include placeholder or generated assets in the repository until the
  project owner supplies the real ones.
