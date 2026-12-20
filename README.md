# Pixel Siege 3D

Arena shooter 3D en pixel art, réécrit en React + Vite + Three.js.

La version legacy (`legacy/pixel-siege-3d.html`) reste la référence de comportement pendant la migration. L'audit technique et le plan de migration sont dans [`docs/audit-legacy.md`](docs/audit-legacy.md) ; la couche de données statiques (`src/game/data/`) est décrite dans [`docs/data-layer.md`](docs/data-layer.md). Les règles de développement sont dans [`AGENTS.md`](AGENTS.md) et dans les fichiers `AGENTS.md` des sous-dossiers.

## Développement

```bash
npm install
npm run dev          # serveur de développement
npm run build        # build de production dans dist/
npm run preview      # sert le build de production
npm run lint         # oxlint
npm run format       # formatage Prettier
npm run format:check # vérifie le formatage sans écrire
npm test             # tests Vitest
```

## Structure

| Chemin                        | Rôle                                                                                                                 |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `src/main.jsx`, `src/app.jsx` | point d'entrée et composant racine React                                                                             |
| `src/game/`                   | moteur du jeu, modules ES sans React : `core/`, `data/`, `entities/`, `components/`, `systems/`, `world/`, `render/` |
| `src/ui/`                     | interface React : `components/`, `screens/`, `hooks/`, `styles/`                                                     |
| `src/shared/`                 | constantes et utilitaires partagés                                                                                   |
| `legacy/`                     | ancienne version HTML autonome, référence en lecture seule, temporaire                                               |
| `docs/`                       | audit technique de la version legacy et documentation de la couche de données                                        |

Le détail des responsabilités de chaque dossier est dans les `AGENTS.md` correspondants.
