# The pictures of the wardrobe

`wardrobe-manifest.txt` is the source of truth of the set on the CDN: the sha256 of every file, and the hash of the set whose first 8 hex is `PICTURES_VERSION` (`src/game/data/wardrobe-pictures.ts`). The pictures themselves are not tracked: the page `?pictures` renders the set again, and the upload sends it to the bucket with the manifest.
