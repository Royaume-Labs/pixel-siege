"""Cuts each weapon preview down to the weapon itself, for the hotbar. The
catalogue previews are square with wide margins: cropped by the slot, short
weapons lost their ends. Run it after rendering a preview.

Usage: python3 tools/weapons/trim-icons.py
"""

import glob
import os

from PIL import Image

PREVIEWS = os.path.join(os.path.dirname(__file__),
                        '../../public/assets/models/weapons/previews')

os.makedirs(os.path.join(PREVIEWS, 'icons'), exist_ok=True)
for path in glob.glob(os.path.join(PREVIEWS, '*.png')):
    image = Image.open(path).convert('RGBA')
    image.crop(image.getbbox()).save(
        os.path.join(PREVIEWS, 'icons', os.path.basename(path)))
