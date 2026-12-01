#!/usr/bin/env python3
"""Finish the Blender renders for the page.

A render with a shadow-catching ground comes out with a faint veil over the whole frame, which
shows as a box on the page. This takes the veil out, lets the shadow fade to nothing before the
edge and trims the picture to what is in it.

    blender/renders/parts.png  ->  public/renders/parts.webp, parts-800.webp   (the colophon)
    blender/renders/cover.png  ->  assets-src/renders/cover.webp               (the share card,
                                                                                npm run og)

Run: python3 blender/finish_renders.py
"""
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
# name -> where it goes, and whether the page needs a smaller copy as well
JOBS = {"parts": (ROOT / "public" / "renders", True), "cover": (ROOT / "assets-src" / "renders", False)}

for name, (OUT, two) in JOBS.items():
    src = HERE / "renders" / f"{name}.png"
    if not src.exists():
        continue
    OUT.mkdir(parents=True, exist_ok=True)
    px = np.asarray(Image.open(src).convert("RGBA"), dtype=np.float32) / 255
    a = px[..., 3]
    h, w = a.shape
    rim = np.concatenate([a[:6].ravel(), a[-6:].ravel(), a[:, :6].ravel(), a[:, -6:].ravel()])
    veil = float(np.percentile(rim, 70)) * 1.25 + 0.004
    a = np.clip((a - veil) / (1 - veil), 0, 1)
    # nothing but the object may reach the frame: shadow fades out over the last 7%
    yy, xx = np.mgrid[0:h, 0:w]
    edge = np.minimum.reduce([xx / w, yy / h, 1 - xx / w, 1 - yy / h])
    fade = np.clip(edge / 0.07, 0, 1)
    fade = fade * fade * (3 - 2 * fade)
    a = np.where(a > 0.97, a, a * fade)
    ys, xs = np.nonzero(a > 0.035)
    m = int(0.03 * max(w, h))
    box = (max(0, xs.min() - m), max(0, ys.min() - m), min(w, xs.max() + m), min(h, ys.max() + m))
    px[..., 3] = a
    im = Image.fromarray((px * 255).round().astype(np.uint8), "RGBA").crop(box)
    im.save(OUT / f"{name}.webp", "WEBP", quality=84, alpha_quality=90, method=6)
    print(f"{name}: veil {veil:.3f}, {im.width} x {im.height}, {(OUT / f'{name}.webp').stat().st_size // 1024} K")
    if two:
        small = im.resize((800, round(800 * im.height / im.width)), Image.LANCZOS)
        small.save(OUT / f"{name}-800.webp", "WEBP", quality=82, alpha_quality=88, method=6)
        print(f"{name}-800: 800 x {small.height}, {(OUT / f'{name}-800.webp').stat().st_size // 1024} K")
