# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "pillow", "scipy"]
# ///
"""Cuts the plates at the head of the ledger: the Pequod, the sea in front of her, and the coffin.

They are apart so that the page can let her down behind the sea, and bring the coffin up. The sea is backed with paper, to
hide what has gone under.

    uv run art/ship.py
"""

import numpy as np
from PIL import Image

from engrave import HERE, H, S, W, X, Y, Block, noise, shape, spline, stroke

INK, PAPER = (42, 31, 24), (233, 240, 242)
LEFT, RIGHT = 206, 1306  # what is kept of the block, from side to side
SEA = 726  # the top of the sea
PITCH = 9


def rod(b, a, c, width, end=None, halo=0.0):
    b.lay(shape(stroke([a, ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2), c], width, end)), 1.0, halo=halo)


def sail(b, x, top, foot, head, base, tone=0.1):
    """A square sail, filled from the right, with its yard."""
    belly = 15
    left = spline([(x - head, top), (x - (head + base) / 2 - belly, (top + foot) / 2), (x - base, foot)])
    under = spline([(x - base, foot), (x - belly, foot - 13), (x + base, foot)])
    right = spline([(x + base, foot), (x + (head + base) / 2 - belly, (top + foot) / 2), (x + head, top)])
    mask = shape(np.vstack([left, under, right]))
    across = (X - x) / base
    down = np.clip((Y - top) / (foot - top), 0, 1)
    shade = tone + 0.5 * np.clip(across - 0.1, 0, 1) ** 1.4 + 0.24 * np.clip(0.2 - down, 0, 1)
    b.lay(mask, shade, (X + 26 * np.sin(np.pi * down)) / PITCH, edge=2.4, halo=3.5)
    rod(b, (x - head - 11, top - 1), (x + head + 11, top - 1), 6)


def jib(b, points, tone=0.12):
    (ax, ay), (bx, by), (cx, cy) = points
    leech = spline([(ax, ay), ((ax + cx) / 2 + 9, (ay + cy) / 2), (cx, cy)])
    foot = spline([(cx, cy), ((bx + cx) / 2, (by + cy) / 2 + 9), (bx, by)])
    mask = shape(np.vstack([leech, foot, [(ax, ay)]]))
    b.lay(mask, tone + 0.34 * np.clip((X - bx) / max(cx - bx, 1), 0, 1) ** 2, (X * 0.8 + Y * 0.42) / PITCH, edge=2.4, halo=3.5)


def sheer(x):
    """The line of the rail, lowest amidships."""
    return 664 - 30 * ((np.asarray(x, float) - 900) / 330) ** 2


def ship(b):
    fore, main, mizzen = 700, 880, 1056
    tops = {fore: 112, main: 66, mizzen: 150}
    # Standing rigging, behind everything.
    for a, c in [
        ((fore, 124), (402, 588)), ((fore, 232), (446, 602)), ((main, 82), (fore, 236)), ((main, 250), (fore, 420)),
        ((mizzen, 164), (main, 256)), ((mizzen, 330), (main, 470)), ((mizzen, 164), (1206, 634)),
    ]:  # fmt: skip
        rod(b, a, c, 2.2)
    for x in (fore, main, mizzen):
        for k in (22, 40, 58):
            rod(b, (x + 3, 400), (x + k + 12, float(sheer(x + k))), 2)
            rod(b, (x + 2, tops[x] + 36), (x + k, 420), 1.6)
    for x, top in tops.items():
        rod(b, (x, float(sheer(x)) + 10), (x, 360), 12, 9)
        rod(b, (x, 360), (x, top), 8, 3.4)
    # Bowsprit and jibs.
    rod(b, (590, 646), (392, 584), 11, 4)
    jib(b, [(676, 262), (412, 584), (560, 604)])
    jib(b, [(684, 372), (470, 600), (612, 622)])
    # The spanker, on the mizzen, and its gaff and boom.
    spanker = [(1066, 440), (1160, 398), (1222, 606), (1066, 616)]
    b.lay(shape(spanker), 0.2 + 0.4 * np.clip((X - 1070) / 150, 0, 1), (X - (Y - 500) * 0.2) / PITCH, edge=2.4, halo=3.5)
    rod(b, (1058, 444), (1170, 392), 6, 4)
    rod(b, (1058, 620), (1236, 608), 7, 5)
    # Square sails, the after masts first.
    for x, rows in {
        mizzen: [(190, 262, 40, 50), (278, 388, 54, 66)],
        main: [(104, 164, 38, 48), (180, 270, 53, 66), (288, 420, 71, 84), (440, 592, 89, 96)],
        fore: [(150, 208, 35, 45), (224, 308, 49, 61), (326, 448, 66, 78), (468, 600, 82, 89)],
    }.items():
        for top, foot, head, base in rows:
            sail(b, x, top, foot, head, base)
    # The hull.
    rail = [(x, float(sheer(x))) for x in np.linspace(1226, 578, 60)]
    hull = [*rail, (566, 640), (580, 676), (604, 728), (640, 790), (1190, 790), (1212, 730), (1232, 668)]
    b.lay(shape(hull), 0.74 + 0.24 * np.clip((Y - 690) / 60, 0, 1), (Y - sheer(X)) / 7, edge=3, halo=4)
    inside = shape(hull)
    band = Y - sheer(X)
    b.lay(inside & (band > 20) & (band < 40), 0.08, band / 7, edge=1.5)
    for x in range(650, 1200, 58):
        b.lay(inside & (np.abs(X - x) < 9) & (band > 24) & (band < 36), 1.0)
    # Whale-boats at the davits.
    for x in (790, 968, 1130):
        y = float(sheer(x)) - 7
        boat = np.vstack([spline([(x - 52, y - 14), (x, y - 5), (x + 52, y - 14)]), spline([(x + 52, y - 14), (x + 32, y + 9), (x - 32, y + 9), (x - 52, y - 14)])])
        b.lay(shape(boat), 0.16 + 0.4 * np.clip((Y - y + 4) / 12, 0, 1), (Y - y) / 7, edge=2, halo=3)
        for k in (-38, 38):
            rod(b, (x + k, y - 30), (x + k, y - 8), 3)
    # Ahab's flag.
    flag = np.vstack([spline([(main, 40), (main + 34, 48), (main + 72, 38)]), spline([(main + 72, 60), (main + 36, 70), (main, 62)])])
    rod(b, (main, 80), (main, 34), 3.4)
    b.lay(shape(flag), 0.72, (Y + 5 * np.sin(X / 12)) / 6, edge=2.2)


def surface(x):
    return SEA + 7 * np.sin(x / 47) + 4 * np.sin(x / 21 + 1)


def flukes():
    """The white whale's tail, going down ahead of her."""
    half = [(0, 640), (20, 622), (52, 606), (88, 603), (116, 616), (104, 634), (78, 650), (48, 664), (30, 684), (28, 712), (38, 752)]
    lean = lambda y: (752 - y) * 0.09  # noqa: E731
    right = spline([(318 + dx + lean(y), y) for dx, y in half])
    left = spline([(318 - dx + lean(y), y + dx * 0.06) for dx, y in half])
    return shape(np.vstack([right, left[::-1]]))


def whale(b):
    tail = flukes()
    middle = 318 + (752 - Y) * 0.09
    away = np.abs(X - middle)
    b.lay(tail, 0.05 + 0.34 * np.clip((X - middle) / 90, 0, 1) + 0.42 * np.clip((Y - 690) / 50, 0, 1), (Y - away * 0.45) / 7.5, edge=3.4, halo=4)
    b.lay(tail & (away < 1.6) & (Y > 650) & (Y < 700), 1.0)
    # The water closing round it.
    for y, reach in ((744, 66), (756, 92), (769, 64)):
        b.lay(shape(stroke(spline([(318 - reach, y), (318, y + 5), (318 + reach, y)]), 2, 5)), 0.0)


def coffin(b):
    """Queequeg's coffin, caulked for a life-buoy, with its lines hung round it."""
    turn = np.radians(-9)

    def put(points):
        return [(640 + x * np.cos(turn) - y * np.sin(turn), 690 + x * np.sin(turn) + y * np.cos(turn)) for x, y in points]

    lid = [(-112, -10), (-50, -36), (104, -20), (112, 2), (-34, 18), (-104, 10)]
    near = [(-104, 10), (-34, 18), (112, 2), (112, 38), (-34, 58), (-104, 46)]
    u = (X - 640) * np.cos(turn) + (Y - 690) * np.sin(turn)
    v = (Y - 690) * np.cos(turn) - (X - 640) * np.sin(turn)
    b.lay(shape(put(lid)), 0.1 + 0.08 * noise(6, 51, 3), (v + u * 0.04) / 8, edge=3.4, halo=4)
    b.lay(shape(put(near)), 0.6 + 0.25 * np.clip((v - 20) / 40, 0, 1), v / 7.5, edge=3.4)
    b.lay(shape(stroke(put([(-78, 0), (0, -6), (92, -9)]), 3)), 1.0)  # a cross on the lid
    b.lay(shape(stroke(put([(-46, -24), (-42, -3), (-38, 14)]), 3)), 1.0)
    for x in range(-88, 100, 32):
        y = 14 - 0.1 * abs(x + 34)
        b.lay(shape(stroke(spline(put([(x, y), (x + 16, y + 21), (x + 32, y - 1)])), 5)), 0.0)
        b.lay(shape(stroke(spline(put([(x, y), (x + 16, y + 21), (x + 32, y - 1)])), 2)), 1.0)
    return shape(put([*lid[:4], *near[3:]]))


def sea(b):
    top = surface(X)
    deep = np.clip((Y - top) / (H - 40 - SEA), 0, 1)
    swell = np.sin(X / 90 + Y / 26 + noise(40, 3, 5) * 0.8)
    b.lay(Y > top, 0.6 + 0.22 * swell + 0.06 * noise(9, 5, 8) - 0.3 * deep, (Y + 7 * np.sin(X / 47) * (1 - deep) + 3 * swell) / PITCH)
    b.lay(np.abs(Y - top) < 1.8, 1.0)
    # It thins out at the foot and the sides, as a vignette does.
    middle = (LEFT + RIGHT) / 2
    out = ((X - middle) / ((RIGHT - LEFT) / 2 - 6)) ** 4 + (np.maximum(Y - SEA, 0) / (H - 30 - SEA)) ** 3 + noise(12, 6, 7) * 0.1
    b.lay(out > 0.93, 0)
    whale(b)
    return (Y > top) & (out <= 0.93)


def save(name, ink, backing=None):
    box = (LEFT, 0, RIGHT, H)
    size = ((RIGHT - LEFT) * 4 // 5, H * 4 // 5)

    def small(mask):
        return Image.fromarray((mask * 255).astype(np.uint8)).resize((W, H), Image.LANCZOS).crop(box).resize(size, Image.LANCZOS)

    ink = small(ink)
    plate = Image.composite(Image.new("RGB", size, INK), Image.new("RGB", size, INK if backing is None else PAPER), ink)
    plate.putalpha(ink if backing is None else small(backing))
    plate.save(HERE.parent / f"src/plates/{name}.webp", quality=70, alpha_quality=70, method=6)
    print(name, size, (HERE.parent / f"src/plates/{name}.webp").stat().st_size // 1024, "KB")
    return plate


def main():
    b = Block()
    ship(b)
    pequod = save("pequod", b.cut())
    b = Block()
    body = coffin(b)
    buoy = save("coffin", b.cut(), body)
    b = Block()
    under = sea(b)
    ink = b.cut()
    front = save("sea", ink, under | ink | flukes())
    proof = Image.new("RGBA", (pequod.width * 3, pequod.height), (*PAPER, 255))
    for i, sunk in enumerate((0, 0.45, 1)):
        view = Image.new("RGBA", pequod.size, (0, 0, 0, 0))
        view.paste(pequod, (0, round(pequod.height * 0.72 * sunk)), pequod)
        if sunk == 1:
            view.alpha_composite(buoy)
        view.paste((0, 0, 0, 0), (0, round(view.height * 0.84), *view.size))  # as the page does
        view.alpha_composite(front)
        proof.alpha_composite(view, (i * pequod.width, 0))
    proof.convert("RGB").save(HERE / "proof-ship.png")


main()
