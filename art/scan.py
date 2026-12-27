"""Turns one public CT scan into the chest that opens under the cursor at the top of the front page.

usage: python art/scan.py <folder with the .nii.gz files of case s1380>     (needs: numpy scipy scikit-image nibabel pillow)
The case is from the TotalSegmentator dataset (Wasserthal et al., 2023, CC BY 4.0, https://zenodo.org/records/10047292), the same one
as in assets/ct.js. It writes two files in assets/:
  scan.bin   dots on the surface of the bones, the lungs and the heart, 6 bytes each: x, y, z in 12 bits and the normal in 6 + 6
  scan.webp  56 slices of the scan itself, 8 to a row, from the lowest to the highest"""
import pathlib, sys
import nibabel as nib, numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
src, dst = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).parent.parent / 'assets'
Z0, Z1, TILE, SPAN = 186, 392, (256, 186), (1.2, .872) # voxels of 1.5 mm; tile size in px; half width and half depth of a tile, where 1 is half the height
HALF = (Z1 - Z0) / 2; rng = np.random.default_rng(7)
vol = lambda name: np.asarray(nib.load(src / f'{name}.nii.gz').dataobj)[:, :, Z0 - 6:Z1 + 7]
ct = vol('ct').astype(np.float32)

# the body without the table: the largest thing that is not air, with its lungs filled in
solid = nd.binary_opening(ct > -300, iterations=2); lab, n = nd.label(solid); body = lab == 1 + np.argmax(np.bincount(lab.ravel())[1:])
for k in range(body.shape[2]): body[:, :, k] = nd.binary_fill_holes(nd.binary_closing(body[:, :, k], iterations=2))
xs, ys = np.where(body.any(2)); cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
print('body, half width and half depth:', round((xs.max() - xs.min()) / 2 / HALF, 3), round((ys.max() - ys.min()) / 2 / HALF, 3))

# ---- the slices. Left to right as you face the person, front of the body at the bottom of the tile
w, h = TILE; gx = cx - np.linspace(-SPAN[0], SPAN[0], w) * HALF; gy = cy + np.linspace(-SPAN[1], SPAN[1], h) * HALF; atlas = np.zeros((7 * h, 8 * w, 4), np.uint8)
grey = np.clip((nd.gaussian_filter(ct, .4) + 1000) / 1350, 0, 1) ** 1.25; near = nd.distance_transform_edt(~nd.binary_erosion(body, iterations=2), return_distances=False, return_indices=True); grey = np.where(body, grey, np.maximum(grey[tuple(near)], .5)); # past the skin its colour goes on, so the edge has no dark line
mask = nd.gaussian_filter(body.astype(np.float32), .7)
for s in range(56):
    z = 6 + s / 55 * (Z1 - Z0); X, Y = np.meshgrid(gx, gy); at = [X, Y, np.full_like(X, z)]
    g, m = nd.map_coordinates(grey, at, order=1), nd.map_coordinates(mask, at, order=1); t = atlas[s // 8 * h:(s // 8 + 1) * h, s % 8 * w:(s % 8 + 1) * w]; t[..., :3] = (g * 255)[..., None]; t[..., 3] = np.round(np.clip(m * 1.6 - .3, 0, 1) * 8) / 8 * 255
atlas[..., :3][atlas[..., 3] == 0] = 128; Image.fromarray(atlas).save(dst / 'scan.webp', quality=46, method=6, exact=True)

# ---- the dots, spread evenly over each surface
def dots(names, want, blur):
    m = np.zeros(ct.shape, bool)
    for p in names:
        for f in src.glob(p + '.nii.gz'): m |= vol(f.name[:-7]) > 0
    v, f, _, _ = marching_cubes(nd.gaussian_filter(np.pad(m, 2).astype(np.float32), blur), .42); v -= 2; tri = v[f]; cr = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); area = np.linalg.norm(cr, axis=1)
    pick = rng.choice(len(f), want * 7, p=area / area.sum()); a, b = np.sqrt(rng.random(len(pick))), rng.random(len(pick)); t = tri[pick]; p = t[:, 0] * (1 - a)[:, None] + t[:, 1] * (a * (1 - b))[:, None] + t[:, 2] * (a * b)[:, None]; nrm = cr[pick] / area[pick][:, None]
    out = nd.map_coordinates(nd.gaussian_filter(m.astype(np.float32), 1.5), (p + nrm * 1.5).T, order=1) > nd.map_coordinates(nd.gaussian_filter(m.astype(np.float32), 1.5), (p - nrm * 1.5).T, order=1); nrm[out] *= -1
    ok = (p[:, 2] > 6) & (p[:, 2] < 6 + Z1 - Z0); p, nrm = p[ok], nrm[ok]; tree = cKDTree(p); lo, hi = .2, 8
    for _ in range(12): # the spacing that leaves the number of dots asked for
        r = (lo + hi) / 2; dead = np.zeros(len(p), bool); keep = []
        for i, near in enumerate(tree.query_ball_point(p, r)):
            if not dead[i]: keep.append(i); dead[near] = True
        lo, hi = (r, hi) if len(keep) > want else (lo, r)
        if abs(len(keep) - want) < want * .015: break
    p, nrm = p[keep], nrm[keep]; print(names[0], len(p), 'dots,', round(r * 1.5, 1), 'mm apart')
    return np.stack([-(p[:, 0] - cx), p[:, 2] - 6 - HALF, p[:, 1] - cy], 1) / HALF, np.stack([-nrm[:, 0], nrm[:, 2], nrm[:, 1]], 1)
sets = [dots(['rib_*', 'sternum', 'costal_cartilages', 'vertebrae_C7', 'vertebrae_T*', 'vertebrae_L1', 'vertebrae_L2', 'clavicula_*', 'scapula_*'], 17000, .6), dots(['lung_*'], 5000, 1.2), dots(['heart', 'aorta', 'atrial*', 'pulmonary_vein', 'superior_vena_cava', 'brachio*', 'trachea'], 4500, 1)]
raw = [np.array([len(p) for p, _ in sets], '<u2').tobytes()]
for p, n in sets:
    o = np.argsort(p[:, 1]); p, n = p[o], n[o]; q = np.round((np.clip(p / 1.25, -1, 1) + 1) / 2 * 4095).astype(np.uint64)
    n = n / np.abs(n).sum(1, keepdims=True); e = n[:, :2].copy(); under = n[:, 2] < 0; e[under] = (1 - np.abs(n[under][:, 1::-1])) * np.where(n[under][:, :2] >= 0, 1, -1); e = np.round((e + 1) / 2 * 63).astype(np.uint64)
    bits = q[:, 0] | q[:, 1] << np.uint64(12) | q[:, 2] << np.uint64(24) | e[:, 0] << np.uint64(36) | e[:, 1] << np.uint64(42); raw.append(bits.astype('<u8').view(np.uint8).reshape(-1, 8)[:, :6].tobytes())
(dst / 'scan.bin').write_bytes(b''.join(raw))

# ---- a quiet place in a lung for the made-up spot: far from the walls and the vessels, a third of the way in
lung = sum((vol(f.name[:-7]) > 0).astype(np.uint8) for f in src.glob('lung_*_right.nii.gz')) > 0; free = nd.distance_transform_edt(lung & (nd.gaussian_filter(ct, 1) < -760))
for z in range(72, 100, 4): i, j = np.unravel_index(np.argmax(free[:, :, z]), free.shape[:2]); print('spot at', [round(float(v), 3) for v in (-(i - cx) / HALF, (z - 6 - HALF) / HALF, (j - cy) / HALF)], 'free', round(float(free[i, j, z] * 1.5), 1), 'mm')
for f in ('scan.bin', 'scan.webp'): print(f, (dst / f).stat().st_size // 1024, 'KB')
