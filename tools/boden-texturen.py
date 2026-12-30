# Fototexturen für js/ground.js aufbereiten (PROJEKT.md 7.11). Rohdaten: assets/boden/roh/ (nur lokal, Herkunft siehe
# assets/boden/LIZENZEN.md). Je Material entstehen zwei Bilder, je in 1024 und 512 Pixeln:
#   <name>.webp    Farbe als Wurzel(Farbe / örtlicher Mittelwert / 3), ohne großflächige Flecken (würden sich wiederholen)
#   <name>_d.webp  vier Graubilder untereinander: Höhe, Steigung x, Steigung z (je −2…2), Verdeckung
# Aufruf im Projektordner: python tools/boden-texturen.py
import io, os, zipfile
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image

R, OUT = 'assets/boden/roh/', 'assets/boden/'
SETS = [  # Name, Quelle, Stärke der Normalen
    ('rasen', 'Grass001', 0.8), ('wiese', 'Grass004', 0.9), ('erde', 'dirt', 1.0),
    ('kies', 'gravel_floor_02', 0.8), ('asphalt', 'asphalt_01', 1.0), ('pflaster', 'concrete_pavers_02', 1.0)]
ACG = dict(diff='Color', nor_gl='NormalGL', ao='AmbientOcclusion', disp='Displacement')

def load(src, kind):
    if src.startswith('Grass'):
        z = zipfile.ZipFile(f'{R}{src}/{src}_1K-JPG.zip')
        im = Image.open(io.BytesIO(z.read(f'{src}_1K-JPG_{ACG[kind]}.jpg')))
    else:
        im = Image.open(f'{R}{src}/{src}_{kind}_1k.jpg')
    return np.asarray(im.convert('RGB'), dtype=np.float64) / 255

def blur(a, sigma):  # Gauß mit umlaufendem Rand (kachelbar)
    f = np.fft.fftfreq(a.shape[0])
    g = np.exp(-2 * (np.pi * sigma) ** 2 * (f[:, None] ** 2 + f[None, :] ** 2))
    return np.real(np.fft.ifft2(np.fft.fft2(a, axes=(0, 1)) * g[..., None], axes=(0, 1)))

def make(job):
    name, src, gain = job
    c = load(src, 'diff')
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    c /= c.mean((0, 1))
    c /= blur(c, 110)                       # Flecken ab etwa 40 cm glätten, die Körnung bleibt
    c /= c.mean((0, 1))
    h = load(src, 'disp')[..., 0]
    lo, hi = np.percentile(h, [1, 99]); h = np.clip((h - lo) / max(hi - lo, 1e-3), 0, 1)
    n = load(src, 'nor_gl') * 2 - 1
    nz = np.maximum(n[..., 2], 0.25)
    sx, sz = n[..., 0] / nz * gain, -n[..., 1] / nz * gain   # Bildzeile läuft nach Süden, OpenGL-Normale nach Norden
    ao = load(src, 'ao')[..., 0]; ao = np.clip(ao / np.percentile(ao, 95), 0, 1)
    col = np.sqrt(np.clip(c / 3, 0, 1))
    data = np.concatenate([h, 0.5 + (sx - sx.mean()) / 4, 0.5 + (sz - sz.mean()) / 4, ao])
    to = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype('uint8'))
    size = 0
    for s, suf in ((1024, ''), (512, '-512')):
        a = to(col).resize((s, s), Image.BOX) if s < 1024 else to(col)
        parts = [to(p).resize((s, s), Image.BOX) for p in np.split(data, 4)]
        b = Image.new('RGB', (s, s * 4))
        for i, p in enumerate(parts): b.paste(p.convert('RGB'), (0, i * s))
        for im, end in ((a, ''), (b, '_d')):
            f = f'{OUT}{name}{end}{suf}.webp'; im.save(f, quality=55 if end else 70, method=4)
            if s == 1024: size += os.path.getsize(f)
    return (f'{name:9s} {size / 1e3:6.0f} KB  Steigung {np.sqrt((sx**2 + sz**2).mean()):.2f}  Kontrast {c.std():.2f}  AO {ao.mean():.2f}  Hoehe {h.mean():.2f}')

if __name__ == '__main__':
    with ProcessPoolExecutor(4) as pool:
        print('\n'.join(pool.map(make, SETS)))
