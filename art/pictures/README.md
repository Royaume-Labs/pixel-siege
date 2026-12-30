# The pictures of the wardrobe and of the attachments

`wardrobe-manifest.txt` is the source of truth of the set on the CDN: the sha256 of every file, and the hash of the set whose first 8 hex is `PICTURES_VERSION` (`src/game/data/wardrobe-pictures.ts`). The pictures themselves are not tracked: the page `?pictures` renders the set again, and the upload sends it to the bucket with the manifest.

`attachments-manifest.txt` is the same for the attachments of the weapons, under `public/assets/pictures/attachments/`: a picture a part and a picture an attachment of each weapon `tools/weapons/import-attachments.ts` redoes, as the page `?pictures` draws them. The set changes with a delivery: rendered again, written again. The game asks the folder without a version (`src/game/data/attachment-pictures.ts`): a new set wants the bucket emptied of the old files.
