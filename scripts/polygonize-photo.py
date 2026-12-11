#!/usr/bin/env python3
"""Faithful grid low-poly pass from a source photo (no invented content).

With --kilim, cell colors are quantized to the book kilim palette
(frontend/src/styles/theme.ts) plus shade and tint families derived from
those anchors, and the photo gets a gentle saturation and contrast lift
first so scenes stay recognizable while matching the printed book look.
"""
from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance

# Book kilim anchors. Keep in sync with frontend/src/styles/theme.ts.
KILIM_ANCHORS = {
    "crimson": (198, 40, 40),
    "brown": (93, 64, 55),
    "sage": (132, 146, 116),
    "navy": (26, 35, 126),
    "beige": (245, 240, 230),
    "lavender": (232, 228, 239),
    "cream": (255, 248, 240),
    "gold": (212, 160, 23),
    "charcoal": (44, 44, 44),
}


def kilim_palette() -> np.ndarray:
    """Anchors plus tints toward cream and shades toward charcoal."""
    colors: list[tuple[int, int, int]] = []
    cream = np.array(KILIM_ANCHORS["cream"], dtype=float)
    charcoal = np.array(KILIM_ANCHORS["charcoal"], dtype=float)
    for rgb in KILIM_ANCHORS.values():
        base = np.array(rgb, dtype=float)
        colors.append(tuple(int(v) for v in base))
        for t in (0.25, 0.5, 0.75):
            tint = base * (1 - t) + cream * t
            shade = base * (1 - t) + charcoal * t
            colors.append(tuple(int(v) for v in tint))
            colors.append(tuple(int(v) for v in shade))
    # Deduplicate while keeping order.
    seen: set[tuple[int, int, int]] = set()
    unique: list[tuple[int, int, int]] = []
    for color in colors:
        if color not in seen:
            seen.add(color)
            unique.append(color)
    return np.array(unique, dtype=float)


def nearest_kilim(color: tuple[int, int, int], palette: np.ndarray) -> tuple[int, int, int]:
    target = np.array(color, dtype=float)
    dists = ((palette - target) ** 2).sum(axis=1)
    best = palette[int(np.argmin(dists))]
    return int(best[0]), int(best[1]), int(best[2])


def polygonize(
    source: Path,
    dest: Path,
    *,
    max_edge: int = 1600,
    cols: int = 170,
    rows: int = 128,
    kilim: bool = False,
) -> None:
    im = Image.open(source).convert("RGB")
    im.thumbnail((max_edge, max_edge), Image.Resampling.LANCZOS)
    if kilim:
        im = ImageEnhance.Color(im).enhance(1.25)
        im = ImageEnhance.Contrast(im).enhance(1.12)
        im = ImageEnhance.Brightness(im).enhance(1.03)
    palette = kilim_palette() if kilim else None
    arr = np.asarray(im)
    h, w = arr.shape[:2]
    out = Image.new("RGB", (w, h), (255, 255, 255))
    draw = ImageDraw.Draw(out)

    def cell_color(x0: int, y0: int, x1: int, y1: int) -> tuple[int, int, int]:
        patch = arr[y0:y1, x0:x1]
        if patch.size == 0:
            return (0, 0, 0)
        mean = patch.reshape(-1, 3).mean(axis=0).astype(np.uint8)
        color = (int(mean[0]), int(mean[1]), int(mean[2]))
        if palette is not None:
            return nearest_kilim(color, palette)
        return color

    for gy in range(rows):
        for gx in range(cols):
            x0 = gx * w // cols
            x1 = (gx + 1) * w // cols
            y0 = gy * h // rows
            y1 = (gy + 1) * h // rows
            color = cell_color(x0, y0, x1, y1)
            cx = (x0 + x1) // 2
            cy = (y0 + y1) // 2
            if (gx + gy) % 2 == 0:
                draw.polygon([(x0, y0), (x1, y0), (cx, cy)], fill=color)
                draw.polygon([(x1, y0), (x1, y1), (cx, cy)], fill=color)
                draw.polygon([(x1, y1), (x0, y1), (cx, cy)], fill=color)
                draw.polygon([(x0, y1), (x0, y0), (cx, cy)], fill=color)
            else:
                draw.polygon([(x0, y0), (x1, y0), (x1, y1)], fill=color)
                draw.polygon([(x0, y0), (x1, y1), (x0, y1)], fill=color)

    dest.parent.mkdir(parents=True, exist_ok=True)
    out.save(dest, format="PNG", optimize=True)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("source")
    parser.add_argument("dest")
    parser.add_argument("--cols", type=int, default=170)
    parser.add_argument("--rows", type=int, default=128)
    parser.add_argument(
        "--kilim",
        action="store_true",
        help="Quantize colors to the book kilim palette with a saturation and contrast lift.",
    )
    args = parser.parse_args()
    polygonize(
        Path(args.source),
        Path(args.dest),
        cols=args.cols,
        rows=args.rows,
        kilim=args.kilim,
    )
    print(f"wrote {args.dest}")


if __name__ == "__main__":
    main()
