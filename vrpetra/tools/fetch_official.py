"""Download the official maps of Petra to tools/cache/ (run once; about 40 MB).

- Balearic 1:1000 city map (IDEIB, 2004): every building volume with its measured height and floors,
  pavements, trees, street lamps, street centre lines with heights
- Balearic 1:5000 base map (IDEIB, 2018): walls and fences
- Land registry plots with the year of construction (IDEIB, 2025)
- Terrain model with 5 m cells and 2024 aerial photo (IGN / PNOA)
"""
import io
import json
import os
from concurrent.futures import ThreadPoolExecutor

import requests
from PIL import Image
from pyproj import Transformer

LAT0, LON0, HALF = 39.6143884, 3.1121998, 900
PROJ = f'+proj=tmerc +lat_0={LAT0} +lon_0={LON0} +ellps=GRS80'
CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cache')
REST = 'https://ideib.caib.es/geoserveis/rest/services/'
to_utm = Transformer.from_crs(PROJ, 25831, always_xy=True).transform
to_utm30 = Transformer.from_crs(PROJ, 25830, always_xy=True).transform
LAYERS = {
    'volumes': ('public/GOIB_MTIB1m_IB', 59), 'points': ('public/GOIB_MTIB1m_IB', 49), 'streets': ('public/GOIB_MTIB1m_IB', 57),
    'plots': ('public/GOIB_Habitatge_ParcExistent_Cadastre_IB', 6), 'walls': ('public/2021BTIB5000', 15),
}


def extent(r, fn=to_utm):
    xs, ys = zip(*[fn(x, y) for x in (-r, r) for y in (-r, r)])
    return min(xs), min(ys), max(xs), max(ys)


def layer(name):
    service, number = LAYERS[name]
    url = f'{REST}{service}/MapServer/{number}/query'
    ids = requests.get(url, params={'f': 'json', 'geometry': ','.join(map(str, extent(HALF + 40))), 'inSR': 25831,
                                    'geometryType': 'esriGeometryEnvelope', 'returnIdsOnly': 'true'}, timeout=60).json()['objectIds']
    out = []
    for k in range(0, len(ids), 200):
        r = requests.post(url, data={'f': 'json', 'objectIds': ','.join(map(str, ids[k:k + 200])), 'outFields': '*',
                                     'outSR': 25831, 'returnZ': 'true'}, timeout=60)
        out += r.json()['features']
    with open(os.path.join(CACHE, name + '.json'), 'w') as f:
        json.dump(out, f)
    print(name, len(out))


def photo():
    """2024 aerial photo, 25 cm per pixel, turned to the axes of the model."""
    n, size = 4, 1800
    whole = Image.new('RGB', (n * size, n * size))
    x0, y0, x1, y1 = extent(HALF + 5)
    w = (x1 - x0) / n
    h = (y1 - y0) / n

    def tile(t):
        i, j = t
        r = requests.get(REST + 'imatges/PNOA_2024_BAL_22_25cm/ImageServer/exportImage', params={
            'bbox': f'{x0 + i * w},{y1 - (j + 1) * h},{x0 + (i + 1) * w},{y1 - j * h}', 'bboxSR': 25831, 'imageSR': 25831,
            'size': f'{size},{size}', 'format': 'jpg', 'f': 'image'}, timeout=90)
        whole.paste(Image.open(io.BytesIO(r.content)).convert('RGB'), (i * size, j * size))
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(tile, [(i, j) for i in range(n) for j in range(n)]))
    # model corners (upper left, lower left, lower right, upper right) in photo pixels
    quad = []
    for x, y in ((-HALF, HALF), (-HALF, -HALF), (HALF, -HALF), (HALF, HALF)):
        e, m = to_utm(x, y)
        quad += [(e - x0) / (x1 - x0) * n * size, (y1 - m) / (y1 - y0) * n * size]
    whole.transform((n * size, n * size), Image.QUAD, quad, Image.BILINEAR).save(os.path.join(CACHE, 'photo.jpg'), quality=92)
    print('photo')


def terrain():
    x0, y0, x1, y1 = extent(HALF + 60, to_utm30)
    r = requests.get('https://servicios.idee.es/wcs-inspire/mdt', params=[
        ('service', 'WCS'), ('version', '2.0.1'), ('request', 'GetCoverage'), ('CoverageId', 'Elevacion25830_5'),
        ('format', 'image/tiff'), ('subset', f'x({x0},{x1})'), ('subset', f'y({y0},{y1})')], timeout=60)
    with open(os.path.join(CACHE, 'terrain.tif'), 'wb') as f:
        f.write(r.content)
    print('terrain')


if __name__ == '__main__':
    os.makedirs(CACHE, exist_ok=True)
    with ThreadPoolExecutor(4) as pool:
        jobs = [pool.submit(layer, n) for n in LAYERS] + [pool.submit(photo), pool.submit(terrain)]
        for j in jobs:
            j.result()
