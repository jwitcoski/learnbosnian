#!/usr/bin/env python3
"""Faceted low-poly render of a source photo (v5, Delaunay).

Calibrated against the original Blagaj hero asset: LARGE calm
triangles in flat areas (sky, rock, walls, water), smaller facets
only in foliage and on strong contours, vertices concentrated on
edges so triangle borders follow rooflines and shorelines. Triangle
colors are sampled from a strongly smoothed, warm-graded copy of
the photo (micro-texture ignored, adjacent facets shade smoothly)
and posterized to a per-image 64-color palette for clean flat
illustration color.

The warm grade (saturation/contrast lift, ochre-ward white balance)
is built in and places every image in the book's kilim family.
--kilim is accepted for compatibility with older callers; the
v5 treatment supersedes the old palette-snap behavior.
--cols/--rows are likewise accepted and ignored.
Requires matplotlib (for matplotlib.tri).
Output is a 256-color adaptive-palette PNG.
"""
from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter


def warm_grade(im: Image.Image) -> Image.Image:
    im = ImageEnhance.Color(im).enhance(1.35)
    im = ImageEnhance.Contrast(im).enhance(1.15)
    arr = np.asarray(im).astype(float)
    arr[..., 0] *= 1.06
    arr[..., 1] *= 1.01
    arr[..., 2] *= 0.93
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))


def _grad_map(im: Image.Image, scale: int) -> np.ndarray:
    small = np.asarray(
        im.resize((max(8, im.size[0] // scale), max(8, im.size[1] // scale)),
                  Image.Resampling.BOX)
    ).astype(float)
    gx = np.abs(np.diff(small, axis=1)).sum(axis=2)
    gy = np.abs(np.diff(small, axis=0)).sum(axis=2)
    grad = np.zeros(small.shape[:2])
    grad[:, :-1] += gx
    grad[:-1, :] += gy
    if grad.shape[1] > 1:
        grad[:, -1] = grad[:, -2]
    if grad.shape[0] > 1:
        grad[-1, :] = grad[-2, :]
    return grad


def _sample_points(im: Image.Image, seed: int = 42) -> list[tuple[float, float]]:
    rng = np.random.default_rng(seed)
    w, h = im.size
    # Spacings tuned at 1536px longest edge; scale down for smaller images.
    s = max(0.45, min(1.15, max(w, h) / 1536))
    pts: list[tuple[float, float]] = []

    # Sparse base grid -> BIG triangles in flat areas.
    spacing = 84 * s
    for y in np.arange(spacing / 2, h, spacing):
        for x in np.arange(spacing / 2, w, spacing):
            pts.append((x + rng.uniform(-0.4, 0.4) * spacing,
                        y + rng.uniform(-0.4, 0.4) * spacing))

    # Detail points only where texture is truly high (foliage etc.).
    grad = _grad_map(im, 6)
    p90 = np.percentile(grad, 90) or 1.0
    detail = np.clip(grad / (p90 * 1.7), 0, 1)
    fine = 16 * s
    for y in np.arange(fine / 2, h, fine):
        for x in np.arange(fine / 2, w, fine):
            dx = min(int(x * detail.shape[1] / w), detail.shape[1] - 1)
            dy = min(int(y * detail.shape[0] / h), detail.shape[0] - 1)
            if rng.random() < detail[dy, dx] ** 3.0:
                pts.append((x + rng.uniform(-0.45, 0.45) * fine,
                            y + rng.uniform(-0.45, 0.45) * fine))

    # Points on the strongest contours -> triangle borders follow outlines.
    g2 = _grad_map(im, 2)
    eth = np.percentile(g2, 96.0)
    estep = 8 * s
    for y in np.arange(estep / 2, h, estep):
        for x in np.arange(estep / 2, w, estep):
            dx = min(int(x * g2.shape[1] / w), g2.shape[1] - 1)
            dy = min(int(y * g2.shape[0] / h), g2.shape[0] - 1)
            if g2[dy, dx] > eth and rng.random() < 0.95:
                pts.append((x + rng.uniform(-1.5, 1.5) * s,
                            y + rng.uniform(-1.5, 1.5) * s))

    # Dense points on the border rectangle for exact coverage.
    bstep = 36 * s
    for x in np.arange(0, w + 1, bstep):
        pts.append((float(x), 0.0))
        pts.append((float(x), float(h)))
    for y in np.arange(0, h + 1, bstep):
        pts.append((0.0, float(y)))
        pts.append((float(w), float(y)))
    pts += [(0.0, 0.0), (float(w), 0.0), (0.0, float(h)), (float(w), float(h))]

    seen: set[tuple[int, int]] = set()
    uniq: list[tuple[float, float]] = []
    for x, y in pts:
        k = (round(x), round(y))
        if k not in seen:
            seen.add(k)
            uniq.append((float(x), float(y)))
    return uniq


def polygonize(
    source: Path,
    dest: Path,
    *,
    max_edge: int = 1536,
    cols: int = 320,
    rows: int = 0,
    kilim: bool = False,
) -> None:
    """Render `source` as a Delaunay faceted image at `dest` (cols/rows/kilim ignored)."""
    import matplotlib.tri as mtri

    im = Image.open(source).convert("RGB")
    im.thumbnail((max_edge, max_edge), Image.Resampling.LANCZOS)
    im = warm_grade(im)
    w, h = im.size

    pts = _sample_points(im)
    xs = np.array([p[0] for p in pts])
    ys = np.array([p[1] for p in pts])
    tris = mtri.Triangulation(xs, ys).triangles
    points = np.stack([xs, ys], axis=1)
    cents = points[tris].mean(axis=1)
    keep = ((cents[:, 0] >= -2) & (cents[:, 0] <= w + 2)
            & (cents[:, 1] >= -2) & (cents[:, 1] <= h + 2))
    tris = tris[keep]
    cents = cents[keep]

    # Flat color per triangle: samples inside the triangle from a strongly
    # smoothed grade, so facets are calm and shade smoothly (no speckle).
    smooth = np.asarray(im.filter(ImageFilter.GaussianBlur(10))).astype(float)
    verts = points[tris]
    colors = np.zeros((len(tris), 3))
    samples = [cents] + [cents + 0.5 * (verts[:, i] - cents) for i in range(3)]
    for smp in samples:
        sx = np.clip(smp[:, 0].astype(int), 0, w - 1)
        sy = np.clip(smp[:, 1].astype(int), 0, h - 1)
        colors += smooth[sy, sx]
    colors /= len(samples)

    # Posterize to a per-image palette for clean illustration flats.
    small = im.resize((256, max(8, int(256 * h / w)))).convert(
        "P", palette=Image.ADAPTIVE, colors=64)
    pal = np.array(small.getpalette()[:64 * 3], dtype=float).reshape(-1, 3)
    pn = (pal ** 2).sum(axis=1)
    snapped = np.empty_like(colors)
    for i in range(0, len(colors), 65536):
        chunk = colors[i:i + 65536]
        d = (chunk ** 2).sum(axis=1)[:, None] - 2 * chunk @ pal.T + pn[None, :]
        snapped[i:i + 65536] = pal[np.argmin(d, axis=1)]

    out = Image.new("RGB", (w, h), tuple(int(v) for v in snapped[0]))
    draw = ImageDraw.Draw(out)
    for tri_idx, col in zip(tris, snapped):
        poly = [(float(points[i, 0]), float(points[i, 1])) for i in tri_idx]
        draw.polygon(poly, fill=tuple(int(v) for v in col))

    dest.parent.mkdir(parents=True, exist_ok=True)
    out = out.convert("P", palette=Image.ADAPTIVE, colors=256)
    out.save(dest, format="PNG", optimize=True)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("source")
    parser.add_argument("dest")
    parser.add_argument("--cols", type=int, default=320,
                        help="ignored (kept for compatibility with older callers)")
    parser.add_argument("--rows", type=int, default=0, help="ignored (kept for compatibility)")
    parser.add_argument("--kilim", action="store_true",
                        help="accepted for compatibility; v5 warm grade is built in")
    args = parser.parse_args()
    polygonize(Path(args.source), Path(args.dest), kilim=args.kilim)
    print(f"wrote {args.dest}")


if __name__ == "__main__":
    main()
