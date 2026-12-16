#!/usr/bin/env python3
"""Derive the LIGHT-theme hero plate from the dark master.

The hero band shipped one ink-ground plate for both themes, so a light page
opened on a dark slab. Rather than redraw the plate (the motto is shaped
Devanagari type; a second hand-drawn copy would never line up with the first),
this script re-lights the existing master: every pixel keeps its hue and
saturation and only its lightness is remapped, so the chakra, the florals, the
rules and the type land on exactly the same coordinates in both themes.

Lightness map: the measured paper level of the dark plate goes to the site's
ivory canvas (--bg-page, #FAF8F5), the measured ink level goes to the warm
near-black of --ink-primary, and everything between (antialiased type edges,
the 7.5 % chakra watermark, the corner vignette) is interpolated linearly and
clamped.

Usage:  python3 scripts/build-hero-motto-light.py
Output: assets/img/hero-motto-light-{720,1200,1920,2560}.{webp,avif}
"""
import os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "assets", "img")
SRC = os.path.join(IMG, "hero-motto-2560.webp")

WIDTHS = (720, 1200, 1920, 2560)
# Light theme targets, as HSL lightness (see assets/css/tokens.css):
#   the plate ground becomes a sand panel a shade under the ivory canvas,
#   keeping the master's corner vignette; the type becomes warm near-black.
GROUND_HI_L = 0.980    # the master's darkest ground (its corner vignette)
GROUND_LO_L = 0.912    # its brightest ground: the chakra watermark and rules
INK_L = 0.090           # ~#241C15


def rgb_to_hls(a):
    """Vectorised sRGB (0..1) -> HLS. a: (..., 3)"""
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx = a.max(axis=-1)
    mn = a.min(axis=-1)
    l = (mx + mn) / 2.0
    d = mx - mn
    s = np.zeros_like(l)
    nz = d > 1e-9
    s[nz] = d[nz] / (1.0 - np.abs(2.0 * l[nz] - 1.0) + 1e-12)
    h = np.zeros_like(l)
    m = nz
    if np.any(m):
        rn, gn, bn = r[m], g[m], b[m]
        dn = d[m]
        hm = np.where(
            mx[m] == rn, ((gn - bn) / dn) % 6.0,
            np.where(mx[m] == gn, (bn - rn) / dn + 2.0, (rn - gn) / dn + 4.0),
        )
        h[m] = hm * 60.0
    return h, l, s


def hls_to_rgb(h, l, s):
    """Vectorised HLS (h in degrees) -> sRGB (0..1)."""
    c = (1.0 - np.abs(2.0 * l - 1.0)) * s
    hp = (h / 60.0) % 6.0
    x = c * (1.0 - np.abs(hp % 2.0 - 1.0))
    z = np.zeros_like(c)
    r = np.select([hp < 1, hp < 2, hp < 3, hp < 4, hp < 5],
                  [c, x, z, z, x, ], default=c)
    g = np.select([hp < 1, hp < 2, hp < 3, hp < 4, hp < 5],
                  [x, c, c, x, z], default=z)
    b = np.select([hp < 1, hp < 2, hp < 3, hp < 4, hp < 5],
                  [z, z, x, c, c], default=x)
    m = l - c / 2.0
    return np.clip(np.stack([r + m, g + m, b + m], axis=-1), 0.0, 1.0)


def relight(im):
    a = np.asarray(im.convert("RGB"), dtype=np.float32) / 255.0
    h, l, s = rgb_to_hls(a)
    # The master is cleanly bimodal: ground (vignette + watermark) below ~0.16,
    # the cream motto above ~0.85. Two linear segments keep the ground flat and
    # gentle while the type gets the full ivory-to-ink contrast.
    g_lo = float(np.percentile(l, 1))
    g_hi = float(np.percentile(l, 95))
    ink = float(np.percentile(l, 99.5))
    # Ground is inverted as well as lifted: what is brighter than the ground in
    # the ink plate (the watermark, the rules) has to read darker on ivory.
    new_l = np.where(
        l <= g_hi,
        GROUND_HI_L + (l - g_lo) * ((GROUND_LO_L - GROUND_HI_L) / max(g_hi - g_lo, 1e-6)),
        GROUND_LO_L + (l - g_hi) * ((INK_L - GROUND_LO_L) / max(ink - g_hi, 1e-6)),
    )
    new_l = np.clip(new_l, 0.0, 1.0)
    out = hls_to_rgb(h, new_l, s)
    return Image.fromarray((out * 255.0 + 0.5).astype(np.uint8), "RGB")


def main():
    master = relight(Image.open(SRC))
    for w in WIDTHS:
        h = round(master.height * w / master.width)
        frame = master if w == master.width else master.resize((w, h), Image.LANCZOS)
        webp = os.path.join(IMG, "hero-motto-light-%d.webp" % w)
        avif = os.path.join(IMG, "hero-motto-light-%d.avif" % w)
        frame.save(webp, "WEBP", quality=82, method=6)
        frame.save(avif, "AVIF", quality=55, speed=4)
        print("%-40s %6.1f KB" % (os.path.basename(webp), os.path.getsize(webp) / 1024))
        print("%-40s %6.1f KB" % (os.path.basename(avif), os.path.getsize(avif) / 1024))


if __name__ == "__main__":
    main()
