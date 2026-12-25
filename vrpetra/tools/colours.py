#!/usr/bin/env python3
"""Measures the colour of the wall and of the green shutters in the photos the Catastro publishes, and writes
colours.json: {reference: [wall, shutters]}. The photos themselves are not part of the project.

    python3 colours.py folder-with-photos        (named reference.jpg)

Photos differ in light and exposure, so each colour is drawn towards what is usual for that kind of wall.
Needs opencv-python-headless and numpy.
"""
import json
import os
import sys

import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
EXPOSURE = 2.35             # a white wall in the average photo comes out white
GREENS, BLUES = 'gl', 'ue'


def linear(rgb):
    return (np.asarray(rgb, float) / 255) ** 2.2


def code(rgb):
    return '%02x%02x%02x' % tuple(int(v) for v in np.clip(np.asarray(rgb) ** (1 / 2.2) * 255, 0, 255))


def usual(pixels, least):
    """The most common colour among some pixels (RGB)."""
    if len(pixels) < least:
        return None
    lab = cv2.cvtColor(pixels[None], cv2.COLOR_BGR2LAB)[0].astype(np.float32)[::2]
    cv2.setRNGSeed(1)
    _, label, centre = cv2.kmeans(lab, 4, None, (3, 12, 1.0), 1, cv2.KMEANS_PP_CENTERS)
    k = (np.bincount(label.ravel(), minlength=4) * (centre[:, 0] > 60)).argmax()
    return cv2.cvtColor(np.uint8([[centre[k]]]), cv2.COLOR_LAB2RGB)[0, 0]


def measure(path, shutters):
    im = cv2.imread(path, cv2.IMREAD_REDUCED_COLOR_2)
    if im is None:
        return None, None
    im = cv2.resize(im, (240, 180), interpolation=cv2.INTER_AREA)[35:140, 30:210].reshape(-1, 3)
    h, s, v = cv2.cvtColor(im[None], cv2.COLOR_BGR2HSV)[0].T
    wall = usual(im[(v > 85) & (v < 252) & (s < 150) & ~((h > 38) & (h < 135) & (s > 28))], 2500)
    hue = (h > 35) & (h < 95) if shutters in GREENS else (h > 95) & (h < 130)
    paint = usual(im[hue & (s > 55) & (v > 35) & (v < 220)], 150) if shutters in GREENS + BLUES else None
    return wall, paint


def main(folder):
    notes, found = {}, {}
    with open(os.path.join(HERE, 'readings.txt')) as f:
        for line in f:
            line = line.split('#')[0].split()
            path = os.path.join(folder, line[0] + '.jpg') if line else ''
            if os.path.exists(path):
                notes[line[0]] = line[1:3]
                found[line[0]] = measure(path, line[2])
    out = {}
    for n, kinds, light, hue in ((0, 'srcwyotpg', 0.55, 0.75), (1, GREENS + BLUES, 0.7, 0.85)):
        for kind in kinds:
            refs = [r for r in found if notes[r][n] == kind and found[r][n] is not None]
            if len(refs) < 5:
                continue
            log = np.log(np.array([linear(found[r][n]) * EXPOSURE for r in refs]) + 1e-3)
            level = log.mean(1, keepdims=True)
            tint = log - level
            mid, tone = np.median(level), np.median(tint, 0)
            if kind == 'g' and n == 0:              # the camera makes a grey wall as light as a white one
                level, mid, tone, tint = level - 0.48, mid - 0.48, tone * 0.5, tint * 0.5
            log = mid + (level - mid).clip(-0.7, 0.7) * light + tone + (tint - tone) * hue
            print('wall' if n == 0 else 'shutters', kind, len(refs), code(np.exp(mid + tone)))
            for r, c in zip(refs, np.exp(log)):
                out.setdefault(r, ['', ''])[n] = code(c)
    with open(os.path.join(HERE, 'colours.json'), 'w') as f:
        f.write('{\n' + ',\n'.join(f'"{r}": {json.dumps(c)}' for r, c in sorted(out.items())) + '\n}\n')


if __name__ == '__main__':
    main(sys.argv[1])
