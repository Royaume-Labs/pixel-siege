"""Cuts weapon renders down to the weapon itself, for the interface. A render is
square with wide margins: cropped by a slot, short weapons lose their ends.

Usage: python3 tools/weapons/trim-icons.py <folder of PNG renders>
"""

import glob
import os
import sys

from PIL import Image

ICONS = os.path.join(os.path.dirname(__file__), '../../public/assets/ui/weapons')

for path in glob.glob(os.path.join(sys.argv[1], '*.png')):
    image = Image.open(path).convert('RGBA')
    image.crop(image.getbbox()).save(os.path.join(ICONS, os.path.basename(path)))
