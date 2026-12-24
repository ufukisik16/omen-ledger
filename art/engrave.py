# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "pillow", "scipy"]
# ///
"""Cuts the plate for the title page: the whale-line, seen from inside the boat.

Every part of the scene gets a tone, and a field whose contours the engraved lines follow. The
lines swell where the tone is dark. Only the ink is saved, as transparency, so the page chooses
its colour.

    uv run art/engrave.py
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter

W, H, S = 1800, 900, 2
HERE = Path(__file__).parent
OUT = HERE.parent / "src/plates/line.webp"
PITCH = 5.6
HORIZON = 392
Y, X = np.mgrid[0 : H * S, 0 : W * S].astype(np.float32) / S


def noise(scale, seed, stretch=1.0):
    small = np.random.default_rng(seed).normal(size=(H * S // 8, W * S // 8)).astype(np.float32)
    n = gaussian_filter(small, (scale * S / 8, scale * S * stretch / 8), mode="wrap")
    big = np.asarray(Image.fromarray(n).resize((W * S, H * S), Image.BICUBIC))
    return big / (big.std() * 2)


def shape(points):
    image = Image.new("L", (W * S, H * S))
    ImageDraw.Draw(image).polygon([(x * S, y * S) for x, y in points], fill=255)
    return np.asarray(image) > 127


def spline(points, steps=40):
    """A smooth line through the points."""
    p = np.array([points[0], *points, points[-1]], float)
    t = np.linspace(0, 1, steps, endpoint=False)[:, None]
    out = [
        0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3)
        for a, b, c, d in zip(p, p[1:], p[2:], p[3:])
    ]
    return np.vstack([*out, p[-1:]])


def stroke(points, width, end=None):
    """A line with body, tapering from one width to the other."""
    p = np.array(points, float)
    d = np.gradient(p, axis=0)
    n = np.stack([-d[:, 1], d[:, 0]], 1) / (np.hypot(d[:, 0], d[:, 1])[:, None] + 1e-6)
    w = np.linspace(width, width if end is None else end, len(p))[:, None] / 2
    return np.vstack([p + n * w, (p - n * w)[::-1]])


class Block:
    def __init__(self):
        self.tone = np.zeros_like(X)
        self.phase = Y / PITCH  # one engraved line for each whole number
        self.clear = np.zeros(X.shape, bool)

    def lay(self, mask, tone, phase=None, edge=0.0, halo=0.0):
        self.tone = np.where(mask, np.clip(tone, 0, 1), self.tone)
        if phase is not None:
            self.phase = np.where(mask, phase, self.phase)
        self.clear &= ~mask
        if halo:
            self.clear |= (distance_transform_edt(~mask) / S < halo) & ~mask
        if edge:
            self.tone = np.where(mask & (distance_transform_edt(mask) / S < edge), 1.0, self.tone)

    def cut(self):
        waver = noise(16, 7) * 0.13 + noise(3, 8) * 0.04
        ink = np.clip(self.tone + noise(2.2, 9, 3) * 0.07 * ((self.tone > 0.04) & (self.tone < 0.95)), 0, 1)
        line = np.abs((self.phase + waver) % 1 - 0.5) * 2 > 1 - ink * 1.06
        cross = np.clip((ink - 0.66) * 1.5, 0, 0.55)
        hatch = np.abs(((X * 0.8 + Y * 0.45) / 6.2 + waver) % 1 - 0.5) * 2 > 1 - cross
        return ((line & (ink > 0.05)) | (hatch & (cross > 0.03)) | (ink > 0.96)) & ~self.clear


def rope(b, points, widths, part=None, halo=5.0):
    """Lays a rope of three strands along the points, with a width at each.

    A strand shows as a slanting S between two dark grooves, and its yarns are the engraved lines.
    `part` lays only a stretch of it, by index, so that a rope can cross over itself.
    """
    p = np.array(points, float)
    at = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))])
    even = np.linspace(0, at[-1], int(at[-1] / 2.5))
    first, last = (0, len(even) - 1) if part is None else np.searchsorted(even, at[list(part)])
    p = np.stack([np.interp(even, at, p[:, 0]), np.interp(even, at, p[:, 1])], 1)
    widths = np.interp(even, at, widths)
    # Strands are counted, not measured, so that they shrink with the rope.
    turns = np.concatenate([[0], np.cumsum(np.diff(even) / widths[1:])])
    best = np.full(X.shape, 99, np.float32)
    s, d = np.zeros_like(X), np.full_like(X, 99)
    inside = np.zeros(X.shape, bool)
    for i in range(first, last):
        (ax, ay), (bx, by), r = p[i], p[i + 1], widths[i] / 2 + halo + 1
        x0, x1 = (int(max(v, 0) * S) for v in (min(ax, bx) - r, max(ax, bx) + r + 1))
        y0, y1 = (int(max(v, 0) * S) for v in (min(ay, by) - r, max(ay, by) + r + 1))
        box = np.s_[y0:y1, x0:x1]
        dx, dy = bx - ax, by - ay
        t = ((X[box] - ax) * dx + (Y[box] - ay) * dy) / (dx * dx + dy * dy)
        beyond = (t < 0) & (i == first) | (t > 1) & (i == last - 1)
        t = np.clip(t, 0, 1)
        far = np.hypot(X[box] - ax - t * dx, Y[box] - ay - t * dy)
        near = far < best[box]
        side = np.sign((Y[box] - ay) * dx - (X[box] - ax) * dy)
        for whole, value in ((best, far), (s, turns[i] + t * (turns[i + 1] - turns[i])), (d, side * far / (widths[i] / 2)), (inside, ~beyond)):
            whole[box] = np.where(near, value, whole[box])
    strand = s / 0.98 + 0.62 * np.arcsin(np.clip(d, -1, 1)) / (np.pi / 2)
    u = np.abs(strand % 1 - 0.5) * 2  # 0 on the crown of a strand, 1 in the groove
    # The light stays above, whichever way the rope is going.
    gy, gx = (np.gradient(gaussian_filter(best, S), axis=i) * S for i in (0, 1))
    under = np.clip(np.abs(d) * (gy * 0.85 + gx * 0.5) + 0.12, 0, 1)
    tone = np.where(u > 0.8, 1.0, 0.05 + 0.38 * u**2 + 0.6 * under**1.5)
    body = inside & (np.abs(d) < 1.0 - 0.1 * u**3)  # the strands stand out a little at the sides
    half = best / np.maximum(np.abs(d), 1e-3)  # half the rope's width here
    b.lay(body, tone, strand * 5 + 0.5)
    rim = np.abs(d) > 1.0 - 0.1 * u**3 - 3 / np.maximum(half, 1)
    b.tone = np.where(body & rim, 1.0, b.tone)
    b.clear |= inside & ~body & (best - half < halo)


def sky_and_sea(b):
    drift = noise(40, 1, 6)
    # Ruled sky, palest behind the loop.
    pale = np.exp(-(((X - 930) / 330) ** 2 + ((Y - 230) / 220) ** 2))
    b.lay(np.ones(X.shape, bool), 0.27 + 0.07 * drift + 0.1 * np.clip((150 - Y) / 150, 0, 1) - 0.2 * pale, Y / 7.5)
    b.lay(Y > HORIZON, 0, Y / PITCH)
    depth = np.maximum(Y - HORIZON, 0)
    swell = np.sin(X / 160 + Y / 40 + noise(50, 3, 5) * 0.8) * depth / 26
    ripple = np.sin((depth**0.72 + swell * 0.4) * 1.5 + X / 260 + noise(16, 4, 9))
    b.lay(Y > HORIZON, 0.44 + 0.17 * ripple + 0.08 * noise(9, 5, 10) - 0.14 * pale, (Y + swell) / PITCH)
    b.lay(np.abs(Y - HORIZON) < 1.1, 1.0)


def whale(b):
    # A low hump, and the spout blown forward over it.
    back = spline([(1540, 395), (1572, 382), (1612, 368), (1650, 364), (1690, 374), (1722, 386), (1752, 395)])
    b.lay(shape(back), 0.78 + 0.2 * np.clip((Y - 372) / 20, -1, 1), (Y + (X - 1640) ** 2 / 900) / 4.4, edge=2, halo=3)
    puff = noise(5, 41) * 7 + noise(2, 42) * 3
    plume = spline([(1604, 376), (1601, 345), (1594, 316), (1578, 290), (1552, 276), (1528, 280)])
    away = np.full(X.shape, 99, np.float32)
    for i, (x, y) in enumerate(plume[::4]):
        grown = i / len(plume[::4])
        away = np.minimum(away, np.hypot(X - x, Y - y) + puff * grown - 3 - 21 * grown**0.8)
    b.lay(away < 0, 0.5 * np.clip(1 + away / 9, 0, 1) * (noise(4, 43) > -0.1), (X + (Y - 330) * 0.35 + 9 * np.sin(Y / 22)) / 5)
    for y, a, c in [(402, 1500, 1790), (410, 1530, 1770), (419, 1575, 1735)]:
        b.lay(shape(stroke(spline([(a, y), ((a + c) / 2, y + 2), (c, y)]), 1, 2.6)), 0.0)


def gunwale(x):
    x = np.asarray(x)
    return 618 - 34 * x / W - 46 * ((x - 980) / 980) ** 2


def boat(b):
    g = gunwale(X)
    # The ceiling planks inside the boat, darker as they go down.
    down = np.clip((Y - g) / 300, 0, 1)
    b.lay(Y > g, 0.6 + 0.24 * down + 0.07 * noise(12, 11, 9), (Y - g * 0.9) / PITCH)
    for k in (118, 196, 270):
        b.lay(np.abs(Y - g - k - 12 * np.sin(X / 560)) < 1.8, 1.0)
    # Ribs, steamed oak, bending in toward the floor.
    for x in (120, 700, 930, 1160, 1390, 1620):
        y = float(gunwale(x))
        run = spline([(x, y + 20), (x - 2, y + 130), (x - 16, y + 250), (x - 44, y + 400)])
        mask = shape(stroke(run, 30, 34))
        side = np.clip((X - x + (Y - y) ** 2 / 4200) / 16, -1, 1)
        b.lay(mask, 0.3 + 0.4 * np.clip(side, 0, 1) + 0.3 * down, (X + (Y - y) ** 2 / 4200) / 5, edge=2, halo=3)
    # The gunwale: a pale top, and a shaded inner face.
    b.lay((Y > g) & (Y < g + 50), 0.52 + 0.3 * np.clip((Y - g - 20) / 30, 0, 1) + 0.05 * noise(5, 12, 12), (Y - g) / 5)
    b.lay((Y > g - 2) & (Y < g + 20), 0.1 + 0.1 * noise(4, 13, 14), (Y - g) / 5)
    for y0, thick in ((-2, 2.6), (20, 2), (50, 3.2)):
        b.lay(np.abs(Y - g - y0) < thick / 2 + 0.4, 1.0)
    # A thwart, running from the far side toward us.
    y = float(gunwale(1390)) + 122
    seat = [(1262, y), (1496, y), (1700, H + 20), (1290, H + 20)]
    b.lay(shape(seat), 0.2 + 0.1 * noise(7, 14, 1) + 0.12 * np.clip((Y - y) / 160, 0, 1), (X - (Y - y) * (0.1 + 0.62 * np.clip((X - 1262) / 330, 0, 1))) / 9, edge=2.6, halo=4)
    b.lay(shape([(1262, y), (1290, H + 20), (1262, H + 20), (1240, y + 14)]), 0.9, Y / PITCH, edge=2)


CX, CY, RX, RY = 372, 640, 292, 112


def tub(b):
    ex, ey = (X - CX) / RX, (Y - CY) / RY
    rim = np.hypot(ex, ey)
    base = 1 - 0.12 * np.clip((Y - CY) / 260, 0, 1)  # it narrows a little downward
    front = (np.abs(ex) < base) & (Y > CY) & (rim > 1)
    around = np.arcsin(np.clip(ex / base, -1, 1))  # where on the tub's round side
    round_ = 0.3 + 0.5 * np.clip(around / 1.5 + 0.1, 0, 1) ** 1.3 + 0.34 * np.clip(-around / 1.5 - 0.45, 0, 1)
    b.lay(front | (rim <= 1), round_ + 0.06 * noise(6, 21, 0.3), around * 40, halo=6)
    for k in np.linspace(-1.45, 1.45, 17):  # the staves
        b.lay(front & (np.abs(around - k) < 0.009 / np.maximum(np.cos(k), 0.12) ** 0.6), 1.0)
    fall = Y - CY - RY * np.sqrt(np.clip(1 - (ex / base) ** 2, 0, 1))
    for at, deep in ((34, 22), (128, 22)):  # the hoops
        hoop = front & (fall > at) & (fall < at + deep)
        b.lay(hoop, round_ * 0.75 + 0.02, fall / 5.5, edge=2.4)
    # The rim, then the shadowed inside, then the coils sunk a little below it.
    b.lay(rim <= 1, 0.05 + 0.25 * np.clip(ex, 0, 1), rim * 40, edge=2.6)
    inner = np.hypot((X - CX) / (RX - 17), (Y - CY) / (RY - 9)) <= 1
    b.lay(inner, 0.95, around * 40, edge=2.4)

    rx, ry, cy, rings = RX - 23, RY - 9, CY + 17, 8
    cx_, cy_ = (X - CX) / rx, (Y - cy) / ry
    rho, theta = np.hypot(cx_, cy_), np.arctan2(cy_, cx_)
    heart = 0.13
    ring = (rho - heart) / (1 - heart) * rings
    n = np.floor(ring)
    d = (ring - n) * 2 - 1
    wide = rx * (1 - heart) / rings
    middle = (heart + (n + 0.5) / rings * (1 - heart)) * rx
    count = np.maximum(np.round(2 * np.pi * middle / (wide * 1.02)), 1)  # whole strands, so that a ring closes
    strand = theta / (2 * np.pi) * count + 0.5 * d + (n * n * 0.618) % 1
    u = np.abs(strand % 1 - 0.5) * 2
    lit = 0.03 + 0.34 * u**2 + 0.5 * np.abs(d) ** 3
    shade = 0.42 * np.clip(-cy_ - 0.62, 0, 1) * 2 + 0.16 * np.clip(-cx_ - 0.5, 0, 1)
    tone = np.where((u > 0.86) & (np.abs(d) < 0.9), 0.9, lit + shade)
    tone = np.where(np.abs(d) > 0.74, 1.0, tone)
    b.lay(inner & (rho < 1) & (rho > heart), tone, strand * 4 + 0.5)


def pin(b, x):
    y = float(gunwale(x))
    b.lay(shape([(x - 8, y - 46), (x + 8, y - 46), (x + 10, y + 12), (x - 10, y + 12)]), 0.3 + 0.5 * np.clip((X - x) / 9, 0, 1), X / 5, edge=2.2, halo=3)


def line(b):
    lip = float(gunwale(1236)) - 8
    points = [
        (400, 731), (480, 720), (548, 688), (604, 620), (664, 536), (740, 474), (830, 432), (930, 390), (1024, 318),  # up out of the tub
        (1062, 214), (1012, 112), (912, 72), (816, 110), (772, 206), (800, 318), (884, 420), (1010, 506), (1130, 562),  # the loop
        (1222, lip - 1), (1262, lip - 14), (1716, 385),  # over the gunwale, and taut
    ]  # fmt: skip
    widths = [15, 21, 28, 33, 34, 34, 34, 33, 33, 33, 32, 32, 31, 31, 30, 29, 28, 26, 25, 24, 2.4]
    path = spline(points[:-1])
    path = np.vstack([path, np.linspace(path[-1], points[-1], 41)[1:]])
    widths = np.interp(np.arange(len(path)), np.arange(len(points)) * 40, widths)
    pin(b, 1190)  # the thole-pins it runs between
    rope(b, path, widths)
    rope(b, path, widths, part=(13 * 40, 16 * 40))
    pin(b, 1268)


def main():
    b = Block()
    sky_and_sea(b)
    whale(b)
    boat(b)
    tub(b)
    line(b)
    border = np.minimum.reduce([X, W - X, Y, H - Y]) + noise(14, 31) * 3 > 8  # the block's uneven edge
    alpha = Image.fromarray(((b.cut() & border) * 255).astype(np.uint8)).resize((W, H), Image.LANCZOS)
    plate = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    plate.putalpha(alpha)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    plate.save(OUT, quality=1, alpha_quality=70, method=6)
    Image.composite(Image.new("RGB", (W, H), (42, 31, 24)), Image.new("RGB", (W, H), (223, 232, 235)), alpha).save(HERE / "proof-line.png")
    print(OUT.name, OUT.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
