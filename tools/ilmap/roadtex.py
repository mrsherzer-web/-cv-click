# the kit's own asphalt photo without its pale round stains: every stain is covered with a clean piece of the same photo
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
src, dst = sys.argv[1], sys.argv[2]
a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32); L = a.mean(2)
g = lambda x, s: nd.gaussian_filter(x, s, mode='wrap')
hp = g(L, 5) - nd.median_filter(g(L, 5)[::4, ::4], 41, mode='wrap').repeat(4, 0).repeat(4, 1)
m = hp > 7.5; m = nd.binary_dilation(np.pad(m, 40, mode='wrap'), iterations=13)[40:-40, 40:-40]
print('stained', round(float(m.mean()) * 100, 1), '%')
out = a.copy(); left = m.copy(); ok = (~m).astype(np.float32); den = g(ok, 34) + 1e-3; low = np.stack([g(a[..., c] * ok, 34) / den for c in range(3)], 2)
for dy, dx in [(300, 170), (-210, 340), (140, -390), (430, 60), (-90, -150), (250, 500), (60, 260), (-330, -60), (180, 90), (-60, 420), (370, -240), (95, -310)]:
    s = np.roll(a, (dy, dx), (0, 1)); ms = np.roll(m, (dy, dx), (0, 1)); sl = np.roll(low, (dy, dx), (0, 1)); use = left & ~ms
    if not use.any(): continue
    lab, n = nd.label(left)
    w = np.clip(g(use.astype(np.float32), 2.2) * 1.0, 0, 1)[..., None]
    fill = s - sl + low
    out = np.where(use[..., None], fill, out); left &= ~use
    print('left', int(left.sum()))
    if not left.any(): break
# soft seam: blend 3 px round every edge of the mask
w = np.clip(g(m.astype(np.float32), 2.5), 0, 1)[..., None]; out = a * (1 - np.where(m[..., None], 1, 0)) + out * np.where(m[..., None], 1, 0)
# even out the slow light and dark patches (they repeat every five metres otherwise)
lo = np.stack([g(out[..., c], 46) for c in range(3)], 2); out = out - (lo - lo.mean((0, 1))) * 0.75
Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS).save(dst, quality=88); print('saved')
