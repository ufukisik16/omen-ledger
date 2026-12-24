# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "pillow", "scipy"]
# ///
"""Cuts the doubloon that Ahab nails to the mast, as chapter 99 describes it.

Three summits of the Andes, with a flame, a tower and a crowing cock on them, under an arch of the
zodiac with the sun in it. It is shown small, so everything is cut broad.

    uv run art/doubloon.py
"""

import numpy as np
from PIL import Image

from engrave import HERE, H, W, X, Y, Block, noise, shape, spline, stroke

INK, GOLD, LIGHT = (42, 31, 24), (206, 156, 48), (238, 203, 108)
CX, CY, R = 900, 450, 410
OUT = HERE.parent / "src/plates/doubloon.webp"


def at(points):
    return [(CX + x, CY + y) for x, y in points]


def main():
    b = Block()
    far = np.hypot(X - CX, Y - CY)
    angle = np.arctan2(Y - CY, X - CX)
    coin = far < R + noise(30, 61) * 1.5
    face = far < R - 62
    b.lay(coin, 0.0, Y / 27)
    b.lay(coin & (far > R - 14), 1.0)
    # The milled edge.
    b.lay((far > R - 48) & (far < R - 26) & (np.cos(angle * 44) > 0), 1.0)
    b.lay(np.abs(far - (R - 62)) < 7, 1.0)
    # The arch of the zodiac, in its partitions, and the sun at the keystone.
    arch = face & (far > 232) & (far < 318) & (Y < CY - 10)
    b.lay(arch & ((np.abs(far - 236) < 6) | (np.abs(far - 314) < 6)), 1.0)
    for k in np.radians([-164, -141, -118, -62, -39, -16]):
        b.lay(arch & (np.abs(angle - k) * far < 6), 1.0)
    for k in np.radians([-152, -129, -51, -28]):
        b.lay(np.hypot(X - CX - 275 * np.cos(k), Y - CY - 275 * np.sin(k)) < 16, 1.0)
    sx, sy = CX, CY - 262
    sun, ray = np.hypot(X - sx, Y - sy), np.arctan2(Y - sy, X - sx)
    b.lay(sun < 84, 0.0)
    b.lay((sun > 46) & (sun < 80) & (np.cos(ray * 12) > 0.15), 1.0)
    b.lay(np.abs(sun - 36) < 7, 1.0)
    # The three summits, lit from the left.
    for x, top, wide in ((-168, 26, 150), (168, 20, 150), (0, -40, 170)):
        peak = shape(at([(x - wide, 250), (x - wide * 0.42, top + 96), (x, top), (x + wide * 0.46, top + 104), (x + wide, 250)])) & face
        b.lay(peak, np.where(X - CX - x + (Y - CY - top) * 0.16 > 0, 0.62, 0.1), (Y + X * 0.7) / 27, edge=11, halo=9)
    ground = face & (Y > CY + 214)
    b.lay(ground, 0.5, Y / 27, edge=8)
    # A flame, a tower, and a cock crowing.
    b.lay(shape(at([*spline([(-168, 24), (-204, -14), (-190, -52), (-170, -104), (-160, -62), (-138, -40), (-138, -4), (-168, 24)])])), 1.0, halo=8)
    b.lay(shape(at([(-30, -14), (-30, -104), (-42, -104), (-42, -140), (-20, -140), (-20, -124), (-10, -124), (-10, -140), (10, -140), (10, -124), (20, -124), (20, -140), (42, -140), (42, -104), (30, -104), (30, -14)])), 1.0, halo=5)
    b.lay(shape(at([(-9, -52), (-9, -84), (9, -84), (9, -52)])), 0.0)
    cock = [(160, 20), (156, -8), (134, -26), (128, -56), (136, -84), (118, -92), (134, -100), (146, -114), (160, -100), (164, -70), (184, -58), (204, -92), (222, -84), (216, -44), (196, -18), (178, -8), (176, 20)]
    b.lay(shape(at(cock)), 1.0, halo=8)
    # The nail.
    nail = np.hypot(X - CX, Y - CY - 128)
    b.lay(nail < 40, 0.0)
    b.lay(nail < 28, 1.0)
    b.lay(shape(stroke(at([(-14, 118), (-4, 112), (8, 113)]), 7)), 0.0)

    def small(mask):
        box = (CX - R - 10, CY - R - 10, CX + R + 10, CY + R + 10)
        return Image.fromarray((mask * 255).astype(np.uint8)).resize((W, H), Image.LANCZOS).crop(box).resize((240, 240), Image.LANCZOS)

    # The gold is lit from the upper left.
    n = 240
    y, x = np.mgrid[0:n, 0:n] / n
    lit = np.clip(1.15 - (x + y), 0, 1)[..., None]
    gold = Image.fromarray((np.array(GOLD) * (1 - lit) + np.array(LIGHT) * lit).astype(np.uint8))
    plate = Image.composite(Image.new("RGB", (n, n), INK), gold, small(b.cut() & coin))
    plate.putalpha(small(coin))
    plate.save(OUT, quality=88, method=6)
    proof = Image.new("RGB", (620, 260), (233, 240, 242))
    proof.paste(plate, (10, 10), plate)
    for i, size in enumerate((116, 58)):
        coin_ = plate.resize((size, size), Image.LANCZOS)
        proof.paste(coin_, (290 + i * 160, 70), coin_)
    proof.save(HERE / "proof-doubloon.png")
    print(OUT.name, OUT.stat().st_size // 1024, "KB")


main()
