#!/usr/bin/env python3
"""Darken the boy's hair.

The boy of "Play" was drawn fair-haired; the author asked for him with dark hair. Nothing is
redrawn. Inside a hand-traced outline of the hair, the light ink of every strand is turned into
black ink, and only its brightest glints are kept, so the strands still read. The face, the ears,
the white sun and the white tears stay exactly as drawn; the eyebrows are made a little heavier
to go with the hair.

  assets-src/retouch/boy-fair.webp  ->  assets-src/faces/boy-dark.webp

Run: python3 tools/retouch-boy.py   (then: npm run cuts)
"""
import importlib.util
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets-src" / "retouch" / "boy-fair.webp"
OUT = ROOT / "assets-src" / "faces" / "boy-dark.webp"

spec = importlib.util.spec_from_file_location("cuts", ROOT / "tools" / "build-cuts.py")
cuts = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cuts)

# Outlines traced on the 1024 x 1024 source, in its pixels.
FACE = [  # face, ears and neck: everything inside stays as drawn
    (380, 475), (384, 450), (387, 425), (391, 408), (402, 398), (420, 391), (440, 384), (460, 377), (480, 370), (496, 360),
    (508, 349), (522, 340), (540, 334), (560, 333), (576, 337), (590, 340), (600, 352), (610, 364), (620, 378), (628, 394),
    (634, 412), (636, 450), (640, 475), (645, 500), (646, 525), (642, 548), (640, 560), (655, 558), (672, 562), (686, 578),
    (690, 596), (684, 615), (668, 630), (652, 632), (636, 622), (622, 640), (620, 700), (622, 780), (380, 780), (386, 700),
    (386, 640), (372, 624), (352, 630), (334, 620), (322, 600), (324, 580), (336, 564), (352, 558), (368, 560), (372, 545),
    (368, 500),
]
HAIR = [  # a generous outline of the hair: the ground and the branches inside it hold no light ink, so they are untouched
    (400, 262), (470, 250), (540, 250), (600, 262), (650, 290), (700, 340), (722, 420), (724, 520), (712, 620), (690, 700),
    (640, 730), (600, 720), (400, 720), (360, 730), (310, 700), (286, 620), (276, 520), (280, 420), (300, 340), (350, 290),
]
BROWS = [
    [(428, 399), (445, 388), (465, 382), (485, 381), (488, 390), (468, 393), (449, 398), (433, 405)],
    [(537, 383), (556, 379), (578, 381), (598, 387), (606, 398), (596, 397), (576, 391), (556, 389), (540, 392)],
]


def area(points, n, blur):
    """A soft-edged mask of a traced outline."""
    k = 4
    im = Image.new("L", (n * k, n * k), 0)
    ImageDraw.Draw(im).polygon([(x * k, y * k) for x, y in points], fill=255)
    mask = np.asarray(im.resize((n, n), Image.LANCZOS), dtype=np.float32) / 255
    return ndimage.gaussian_filter(mask, blur) if blur else mask


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def main():
    rgb = np.asarray(Image.open(SRC).convert("RGB"), dtype=np.float32)
    n = rgb.shape[0]
    paper = cuts.paper_colour(rgb)
    black_raw, white_raw, black_ink, white_ink = cuts.unmix(rgb, paper)
    black, white = np.clip(black_raw, 0, 1), np.clip(white_raw, 0, 1)

    # The hair's light ink is warm; the sun and the tears are a neutral white. Only warm ink is changed.
    warmth = rgb[..., 0] - rgb[..., 2]
    warm = np.clip((warmth - 18) / 22, 0, 1)
    warm = np.minimum(warm, 1 - step(0.90, 0.985, white) * (1 - np.clip((warmth - 30) / 20, 0, 1)))
    hair = area(HAIR, n, 6.0) * (1 - area(FACE, n, 2.5)) * warm

    inked = np.clip((black + white) / 0.6, 0, 1)                    # bare ground between wisps stays bare
    glint = white - ndimage.gaussian_filter(white, 5.0)             # a strand's bright middle
    lit = step(0.30, 0.70, ndimage.gaussian_filter(white, 12))      # more glints where the light falls
    white_new = inked * 0.55 * step(0.10, 0.30, glint) * (0.35 + 0.65 * lit)
    tone = np.clip(white - black, 0, 1)
    black_new = inked * np.clip(0.97 - 0.30 * tone ** 1.5 - white_new, 0, 1)
    black_new = np.maximum(black_new, black * (1 - white_new))
    out = rgb + hair[..., None] * ((black_new - black_raw)[..., None] * black_ink + (white_new - white_raw)[..., None] * white_ink)

    # The eyebrows: only the strokes already drawn, made heavier.
    brows = np.clip(sum(area(b, n, 2.0) for b in BROWS), 0, 1) * 0.6
    stroke = step(0.10, 0.45, ndimage.gaussian_filter(black, 1.2))
    out += (brows * stroke * (1 - black) * 0.9)[..., None] * black_ink - (brows * stroke * white * 0.9)[..., None] * white_ink

    OUT.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(np.clip(out, 0, 255).round().astype(np.uint8)).save(OUT, "WEBP", lossless=True, quality=100, method=6)
    print(f"{SRC.relative_to(ROOT)} -> {OUT.relative_to(ROOT)}  {OUT.stat().st_size // 1024}K")


if __name__ == "__main__":
    sys.exit(main())
