"""The colours of roofs, yards and streets, from the aerial photo of 2024 (PNOA, CC BY 4.0 scne.es).

build_data.py calls paint(), which writes data/aerial.jpg. The model has its own sun, trees and cars, so in the
picture the shadows are lit up again, and trees, cars and what stands next to a wall are painted over with
the colours around them.
"""
import os

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, binary_erosion, binary_opening, gaussian_filter

SIZE = 5760                                 # pixels across the square that is read, see HALF in build_data.py
SHARP = 4096                                # of the longer side of the picture that is kept: phones take no larger ones
HERE = os.path.dirname(os.path.abspath(__file__))


HAZE = 26           # light that the air adds to a photo taken from a plane


def clear(colour):
    return np.clip((np.asarray(colour, np.float32) - HAZE) * 255 / (255 - HAZE), 0, 255)


def polygons(g):
    return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and not p.is_empty]


class Canvas:
    def __init__(self, half):
        self.half, self.k = half, SIZE / (2 * half)

    def mask(self, shape):
        im = Image.new('L', (SIZE, SIZE), 0)
        draw = ImageDraw.Draw(im)
        for p in polygons(shape):
            draw.polygon(self.pixels(p.exterior), fill=1)
            for h in p.interiors:
                draw.polygon(self.pixels(h), fill=0)
        return np.asarray(im) > 0

    def pixels(self, ring):
        return [((x + self.half) * self.k, (self.half - y) * self.k) for x, y in np.asarray(ring.coords)[:, :2]]


def fill(im, good, where, reaches):
    """Colours for the pixels `where`: the mean of the good ones around, from as near as possible.
    Works on a picture of a quarter of the size, so reaches (in metres) start at about 1."""
    small = lambda a: a.reshape(SIZE // 4, 4, SIZE // 4, 4, -1).mean((1, 3))
    weight = small(good.astype(np.float32)[..., None])
    total = small(im * good[..., None])
    out, done = np.zeros_like(total), np.zeros_like(weight)
    step = 1.25                              # metres
    for r in reaches:
        w = gaussian_filter(weight, (r / step, r / step, 0))
        t = gaussian_filter(total, (r / step, r / step, 0))
        share = np.clip(w / 0.08, 0, 1) * (1 - done)
        out += share * t / np.maximum(w, 1e-6)
        done += share
    out /= np.maximum(done, 1e-6)
    big = np.stack([np.asarray(Image.fromarray(out[..., c]).resize((SIZE, SIZE), Image.BILINEAR)) for c in range(3)], -1)
    return big[where]


def light(im):
    """Lights up the shadows: they are darker and bluer than the same ground in the sun."""
    lum = im.mean(-1)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    dark = binary_opening((lum < 92) & (2 * g - r - b < 9), iterations=1)
    return dark, gaussian_filter(dark.astype(np.float32), 1.0)


def ratio(im, dark, street):
    """How much brighter asphalt is in the sun, measured on both sides of the edges of the shadows."""
    lum = im.mean(-1)
    near = binary_dilation(dark, iterations=6) & ~binary_dilation(dark, iterations=2) & street & (lum > 110) & (lum < 215)
    deep = dark & street & ~binary_dilation(~dark, iterations=2)
    return np.median(im[near], 0) / np.median(im[deep], 0)


def paint(photo, half, vols, street, built, paved, out, cut):
    canvas = Canvas(half)
    im = np.asarray(Image.fromarray(photo).resize((SIZE, SIZE), Image.LANCZOS)).astype(np.float32)
    dark, soft = light(im)
    roads, houses = canvas.mask(street), canvas.mask(built)
    gain = ratio(im, dark, roads)
    print('sunlit ground is brighter than shade by', gain.round(2))
    lit = np.clip(im * (1 + (gain - 1) * soft[..., None]), 0, 245)
    lum, r, g, b = lit.mean(-1), lit[..., 0], lit[..., 1], lit[..., 2]
    green = binary_dilation(binary_opening((2 * g - r - b > 9) & (g > r), iterations=1), iterations=1)
    edge = binary_dilation(dark, iterations=2) & ~binary_erosion(dark)           # half in the shade: no true colour
    result = lit.copy()

    # yards: trees stand in the model themselves, so only the ground below them is wanted
    trees = np.asarray(Image.open(os.path.join(HERE, 'lidar-trees.png')).resize((SIZE, SIZE), Image.BILINEAR)) > 15
    near = canvas.mask(built.buffer(0.35)) & ~houses
    yard = ~houses & ~roads
    bad = yard & ((trees & green) | near | edge | (dark & (lum < 100)))
    result[bad] = fill(lit, yard & ~bad, bad, (1.2, 3, 8, 25))

    # from close by, single dark or bright pixels would look like stains: soften them, and calm the lit-up shade
    calm = gaussian_filter(result, (2.5, 2.5, 0))
    was_dark = (binary_dilation(dark, iterations=2) & yard)[..., None]
    pale = 0.35 * result + 0.65 * result.mean(-1, keepdims=True) * np.array([1.05, 1.0, 0.92], np.float32)
    ground = np.where(was_dark, 0.6 * pale + 0.4 * result, result) * 0.45 + calm * 0.55
    level = ground.mean(-1, keepdims=True)
    ground *= np.maximum(level, 0.55 * level + 42) / np.maximum(level, 1)
    result[yard] = ground[yard]

    # streets: one calm tone for each stretch, without cars, paint and leaves
    grey = np.abs(r - b) < 45
    good = canvas.mask(street.difference(built.buffer(0.5))) & ~green & grey & ~dark & (lum > 115) & (lum < 215)
    result[roads] = fill(lit, good, roads, (3, 8, 25, 60))

    # roofs: each keeps its own colour and gets the differences seen in the photo
    for v in vols:
        x0, y0, x1, y1 = v['poly'].bounds
        a, c = int((x0 + half) * canvas.k) - 1, int((half - y1) * canvas.k) - 1
        w, h = int((x1 - x0) * canvas.k) + 4, int((y1 - y0) * canvas.k) + 4
        if a < 0 or c < 0 or a + w > SIZE or c + h > SIZE:
            continue
        mask, inner = Image.new('1', (w, h)), Image.new('1', (w, h))
        ImageDraw.Draw(mask).polygon([(x - a, y - c) for x, y in canvas.pixels(v['poly'].exterior)], fill=1)
        for p in polygons(v['poly'].buffer(-0.35)):
            ImageDraw.Draw(inner).polygon([(x - a, y - c) for x, y in canvas.pixels(p.exterior)], fill=1)
        mask, inner = np.asarray(mask), np.asarray(inner)
        own = np.asarray(v['colour'], np.float32)
        part = lit[c:c + h, a:a + w]
        seen = np.where((inner & ~(green | edge)[c:c + h, a:a + w])[..., None], np.clip(part, own * 0.6, own * 1.5 + 10), own)
        target = result[c:c + h, a:a + w]
        target[mask] = seen[mask]
    im = Image.fromarray(cut(clear(result), canvas.k).astype(np.uint8))
    k = SHARP / max(im.size)
    im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).save(out, quality=78)
    return lit


def paving(lit, half, shapes):
    """Colour of each raised pavement, or None where too little of it can be seen from above."""
    canvas, out = Canvas(half), []
    lum = lit.mean(-1)
    for p in shapes:
        q = p.buffer(-0.35)
        if q.is_empty or q.area < 4:
            out.append(None)
            continue
        x0, y0, x1, y1 = q.bounds
        a, c = int((x0 + half) * canvas.k), int((half - y1) * canvas.k)
        mask = Image.new('1', (int((x1 - x0) * canvas.k) + 2, int((y1 - y0) * canvas.k) + 2))
        for s in polygons(q):
            ImageDraw.Draw(mask).polygon([(x - a, y - c) for x, y in canvas.pixels(s.exterior)], fill=1)
            for h in s.interiors:
                ImageDraw.Draw(mask).polygon([(x - a, y - c) for x, y in canvas.pixels(h)], fill=0)
        part, bright = lit[c:c + mask.height, a:a + mask.width], lum[c:c + mask.height, a:a + mask.width]
        ok = np.asarray(mask)[:part.shape[0], :part.shape[1]] & (bright > 110) & (bright < 225) & (np.abs(part[..., 0] - part[..., 2]) < 70) & (2 * part[..., 1] - part[..., 0] - part[..., 2] < 9)
        out.append('%02x%02x%02x' % tuple(int(x) for x in clear(np.median(part[ok], 0))) if ok.sum() > 30 else None)
    return out
