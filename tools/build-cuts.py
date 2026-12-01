#!/usr/bin/env python3
"""Turn the approved pictures into ink.

Each source picture is black ink and white accents on a vermilion ground. This separates the
ink from the ground, so a picture can lie on the page with no visible frame, and so the same
file can be cut into the block's copper plate.

  assets-src/faces/<name>.webp  ->  public/cuts/<name>-<size>.webp   (ink as one grey channel)
                                    src/data/cuts.json               (where the ink sits)

Run: npm run cuts
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets-src" / "faces"
OUT = ROOT / "public" / "cuts"
SIZES = (640, 1024, 1600)


def paper_colour(rgb: np.ndarray) -> np.ndarray:
    """The ground, read from the reddest patch along the rim (corners can be inked)."""
    n = rgb.shape[0]
    s = max(8, n // 24)
    best, best_score = None, -1e9
    for i in range(16):
        t = i / 16
        for (y, x) in ((0, int(t * (n - s))), (n - s, int(t * (n - s))), (int(t * (n - s)), 0), (int(t * (n - s)), n - s)):
            patch = rgb[y:y + s, x:x + s].reshape(-1, 3)
            med = np.median(patch, axis=0)
            score = (med[0] - med[2]) - patch.std(axis=0).sum() * 2
            if score > best_score:
                best, best_score = med, score
    return best.astype(np.float32)


def unmix(rgb: np.ndarray, paper: np.ndarray):
    """Least-squares unmix of every pixel into ground + black ink + white ink, as measured.

    Returns how much black and how much white each pixel holds (unclipped), and what one full
    measure of each ink adds to the ground's colour. tools/retouch-boy.py works on these."""
    dark = np.percentile(rgb.reshape(-1, 3).sum(axis=1), 0.5)
    k = rgb.reshape(-1, 3)[rgb.reshape(-1, 3).sum(axis=1) <= dark].mean(axis=0)
    light = np.percentile(rgb.reshape(-1, 3).min(axis=1), 99.7)
    w = rgb.reshape(-1, 3)[rgb.reshape(-1, 3).min(axis=1) >= light].mean(axis=0)
    if w.min() < 150:  # a picture with no white in it
        w = np.array([245, 240, 230], dtype=np.float32)
    a = np.stack([k - paper, w - paper], axis=1)  # 3 x 2
    pinv = np.linalg.pinv(a)                      # 2 x 3
    d = rgb.reshape(-1, 3) - paper
    x = d @ pinv.T
    return x[:, 0].reshape(rgb.shape[:2]), x[:, 1].reshape(rgb.shape[:2]), k - paper, w - paper


def separate(rgb: np.ndarray, paper: np.ndarray):
    """The two inks of a picture, each as a coverage map from 0 to 1."""
    black, white, _, _ = unmix(rgb, paper)
    black, white = np.clip(black, 0, 1), np.clip(white, 0, 1)
    # The ground is never perfectly flat: let very thin ink go.
    black = np.clip((black - 0.085) / 0.915, 0, 1)
    white = np.clip((white - 0.10) / 0.90, 0, 1)
    total = black + white
    over = total > 1
    black[over] /= total[over]
    white[over] /= total[over]
    return black, white


def reink(cov: np.ndarray, size: int) -> np.ndarray:
    """Resize a coverage map, then firm up the edges so enlarged ink stays ink, not blur."""
    n = cov.shape[0]
    im = Image.fromarray((cov * 255).astype(np.uint8)).resize((size, size), Image.LANCZOS)
    out = np.asarray(im, dtype=np.float32) / 255
    if size > n:
        k = size / n
        lo, hi = 0.5 - 0.5 / (1 + 0.55 * k), 0.5 + 0.5 / (1 + 0.55 * k)
        t = np.clip((out - lo) / (hi - lo), 0, 1)
        out = t * t * (3 - 2 * t)
    return out


def edges_touched(alpha: np.ndarray):
    n = alpha.shape[0]
    b = max(2, n // 128)
    thr = 0.012
    return {
        "top": bool(alpha[:b].mean() > thr),
        "bottom": bool(alpha[-b:].mean() > thr),
        "left": bool(alpha[:, :b].mean() > thr),
        "right": bool(alpha[:, -b:].mean() > thr),
    }


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    meta = {}
    for path in sorted(SRC.glob("*.webp")):
        name = path.stem
        rgb = np.asarray(Image.open(path).convert("RGB"), dtype=np.float32)
        paper = paper_colour(rgb)
        black, white = separate(rgb, paper)
        alpha = np.clip(black + white, 0, 1)
        ys, xs = np.nonzero(alpha > 0.25)
        n = alpha.shape[0]
        # Where the picture's weight is: used to keep the face in view when a leaf crops it.
        mass = ndimage.gaussian_filter(alpha, n / 14)
        cy, cx = np.unravel_index(np.argmax(mass), mass.shape)
        meta[name] = {
            "paper": [int(v) for v in paper],
            "box": [round(float(xs.min()) / n, 3), round(float(ys.min()) / n, 3), round(float(xs.max()) / n, 3), round(float(ys.max()) / n, 3)],
            "focus": [round(float(cx) / n, 3), round(float(cy) / n, 3)],
            "ink": round(float(alpha.mean()), 4),
            "white": round(float(white.mean()), 4),
            "touches": edges_touched(alpha),
        }
        for size in SIZES:
            b, w = reink(black, size), reink(white, size)
            # One grey channel: mid grey is bare page, black is black ink, white is white ink.
            # The page lays it over the ground with `mix-blend-mode: hard-light`, which leaves
            # the ground alone at mid grey; the block's shader reads the same two inks back.
            v = np.clip(0.5 + 0.5 * (0.96 * w - b), 0, 1)
            Image.fromarray((v * 255).round().astype(np.uint8), "L").save(OUT / f"{name}-{size}.webp", "WEBP", quality=76, method=6)
        sizes = " ".join(f"{(OUT / f'{name}-{s}.webp').stat().st_size // 1024}K" for s in SIZES)
        print(f"{name:16s} paper {meta[name]['paper']} focus {meta[name]['focus']} touches {[k for k, v in meta[name]['touches'].items() if v]}  {sizes}")
    # A picture whose source is gone leaves the site: its files go, and its entry with them.
    for old in sorted(OUT.glob("*.webp")):
        name = old.stem.rsplit("-", 1)[0]
        if not name.startswith("swarm-") and name not in meta:
            old.unlink()
            print(f"removed {old.name}")
    # The swarms have their entries in the same file (tools/build-swarms.mjs writes them): keep those.
    data = ROOT / "src" / "data" / "cuts.json"
    swarms = {k: v for k, v in json.loads(data.read_text()).items() if v.get("swarm")} if data.exists() else {}
    data.write_text(json.dumps({**meta, **swarms}, indent=1))
    total = sum(p.stat().st_size for p in OUT.glob("*.webp"))
    print(f"{len(meta)} drawn cuts ({len(swarms)} swarms kept), {total / 1e6:.1f} MB in {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    sys.exit(main())
