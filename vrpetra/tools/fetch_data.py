"""Download the open map data for Petra into tools/cache/ (not committed).

    pip install pyarrow requests numpy pillow
    python fetch_data.py

- Buildings, streets and places: Overture Maps (mostly OpenStreetMap and IGN Spain), public S3 bucket.
- Terrain: EU-DEM elevation, through the public "terrarium" tiles on S3.
"""
import concurrent.futures as cf
import io
import json
import math
import os

import numpy as np
import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.fs as pafs
import pyarrow.parquet as pq
import requests
from PIL import Image

W, S, E, N = 3.098, 39.605, 3.127, 39.625
BUCKET = 'overturemaps-us-west-2/release/'
LAYERS = ['transportation/segment', 'buildings/building', 'base/land_use', 'base/infrastructure', 'base/land']
CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cache')


def filesystem():
    opts = {}
    if os.environ.get('HTTPS_PROXY'):
        opts['proxy_options'] = os.environ['HTTPS_PROXY']
    if os.environ.get('SSL_CERT_FILE'):
        opts['tls_ca_file_path'] = os.environ['SSL_CERT_FILE']
    return pafs.S3FileSystem(anonymous=True, region='us-west-2', **opts)


def fetch_layer(fs, release, layer):
    theme, kind = layer.split('/')
    folder = f'{release}/theme={theme}/type={kind}/'
    files = [f.path for f in fs.get_file_info(pafs.FileSelector(folder)) if f.size]

    def read(path):
        f = pq.ParquetFile(fs.open_input_file(path))
        md = f.metadata
        col = {md.schema.column(i).path: i for i in range(md.num_columns)}
        groups = []
        for g in range(md.num_row_groups):
            st = {k: md.row_group(g).column(col['bbox.' + k]).statistics for k in ('xmin', 'xmax', 'ymin', 'ymax')}
            if st['xmin'].min <= E and st['xmax'].max >= W and st['ymin'].min <= N and st['ymax'].max >= S:
                groups.append(g)
        if not groups:
            return None
        t = f.read_row_groups(groups)
        b = {k: pc.struct_field(t['bbox'], k) for k in ('xmin', 'xmax', 'ymin', 'ymax')}
        keep = pc.and_(pc.and_(pc.less_equal(b['xmin'], E), pc.greater_equal(b['xmax'], W)),
                       pc.and_(pc.less_equal(b['ymin'], N), pc.greater_equal(b['ymax'], S)))
        return t.filter(keep)

    with cf.ThreadPoolExecutor(16) as ex:
        tables = [t for t in ex.map(read, files) if t is not None and len(t)]
    table = pa.concat_tables(tables)
    pq.write_table(table, os.path.join(CACHE, kind + '.parquet'))
    print(layer, len(table))


def fetch_terrain(z=15):
    def pixel(lon, lat):
        n = 2 ** z * 256
        return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n

    x0, y0 = pixel(W, N)
    x1, y1 = pixel(E, S)
    tx0, ty0, tx1, ty1 = int(x0 // 256), int(y0 // 256), int(x1 // 256), int(y1 // 256)
    dem = np.zeros(((ty1 - ty0 + 1) * 256, (tx1 - tx0 + 1) * 256))
    for ty in range(ty0, ty1 + 1):
        for tx in range(tx0, tx1 + 1):
            r = requests.get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{tx}/{ty}.png', timeout=60)
            r.raise_for_status()
            a = np.asarray(Image.open(io.BytesIO(r.content)).convert('RGB')).astype(float)
            j, i = (ty - ty0) * 256, (tx - tx0) * 256
            dem[j:j + 256, i:i + 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    np.save(os.path.join(CACHE, 'dem.npy'), dem)
    with open(os.path.join(CACHE, 'dem.json'), 'w') as f:
        json.dump({'x0': tx0 * 256, 'y0': ty0 * 256, 'z': z}, f)
    print('terrain', dem.shape)


if __name__ == '__main__':
    os.makedirs(CACHE, exist_ok=True)
    s3 = filesystem()
    newest = sorted(f.path for f in s3.get_file_info(pafs.FileSelector(BUCKET)))[-1]
    print(newest)
    for name in LAYERS:
        fetch_layer(s3, newest, name)
    fetch_terrain()
