#!/usr/bin/env python3
"""assets-src/*.webp -> assets/<pose>.webp (1x) and assets/<pose>@2x.webp.

Cuts the figure out of the white background (if there is no alpha yet),
crops it to the figure and adds a white sticker border.
Usage: python3 scripts/build.py [--check]
"""
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / "assets-src", ROOT / "assets"
SIZE_2X = 512          # longest side of the @2x file, sticker included
BORDER = 0.035         # border width as a share of the figure's longest side
MAX_BYTES_2X = 40_000  # target from docs/plan-uwusuite.md
# Narrow gaps the sticker border would fill with white: left, top, right, bottom as shares of the
# source image. Only what is transparent in there stays transparent.
OPEN_GAPS = {"herz": (0.488, 0.74, 0.54, 1.0)}


def cut_out(im: Image.Image) -> Image.Image:
    """White background connected to the edge -> transparent. Enclosed whites (eyes, socks) stay."""
    im = im.convert("RGBA")
    if im.getchannel("A").getextrema()[0] < 255:
        return im  # already cut out
    rgb = im.convert("RGB")
    pad = Image.new("RGB", (rgb.width + 2, rgb.height + 2), "white")
    pad.paste(rgb, (1, 1))
    ImageDraw.floodfill(pad, (0, 0), (255, 0, 255), thresh=45)
    r, g, b = pad.split()
    bg = ImageChops.multiply(
        r.point(lambda v: 255 if v == 255 else 0),
        ImageChops.multiply(g.point(lambda v: 255 if v == 0 else 0), b.point(lambda v: 255 if v == 255 else 0)),
    ).crop((1, 1, rgb.width + 1, rgb.height + 1))
    im.putalpha(ImageChops.invert(bg))
    return im


def sticker(im: Image.Image, gap: tuple[float, float, float, float] | None = None) -> Image.Image:
    box = im.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
    full = im.size
    im = im.crop(box)
    r = max(2, round(max(im.size) * BORDER))
    canvas = Image.new("RGBA", (im.width + 4 * r, im.height + 4 * r), (0, 0, 0, 0))
    canvas.paste(im, (2 * r, 2 * r))
    a = canvas.getchannel("A").point(lambda v: 255 if v > 24 else 0)
    # grow the silhouette by r and round it off; fill holes between limbs smaller than the border
    grown = a.filter(ImageFilter.MaxFilter(2 * r + 1)).filter(ImageFilter.GaussianBlur(r / 3))
    grown = grown.point(lambda v: 255 if v > 110 else 0).filter(ImageFilter.GaussianBlur(0.8))
    if gap:
        left, top, right, bottom = (round(share * full[i % 2]) - box[i % 2] + 2 * r for i, share in enumerate(gap))
        ImageDraw.Draw(grown).rectangle((left, top, right, canvas.height if gap[3] == 1 else bottom), fill=0)
        # round the corners the cut leaves at the feet
        grown = grown.filter(ImageFilter.GaussianBlur(r * 0.7)).point(lambda v: 255 if v > 127 else 0)
        grown = grown.filter(ImageFilter.GaussianBlur(0.8))
    shadow = Image.new("RGBA", canvas.size, (40, 20, 40, 0))
    shadow.putalpha(grown.filter(ImageFilter.GaussianBlur(r / 2)).point(lambda v: v * 0.18))
    white = Image.new("RGBA", canvas.size, (255, 255, 255, 0))
    white.putalpha(grown)
    out = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    out.alpha_composite(shadow, (0, max(1, r // 4)))
    out.alpha_composite(white)
    out.alpha_composite(canvas)
    return out.crop(out.getchannel("A").getbbox())


def main() -> int:
    check = "--check" in sys.argv
    OUT.mkdir(exist_ok=True)
    failed = []
    for src in sorted(SRC.glob("*.webp")):
        im = cut_out(Image.open(src))
        if gap := OPEN_GAPS.get(src.stem):
            # no border hides the light fringe in there, so trim it
            area = tuple(round(share * im.size[i % 2]) for i, share in enumerate(gap))
            alpha = im.getchannel("A")
            alpha.paste(alpha.filter(ImageFilter.MinFilter(5)).crop(area), area)
            im.putalpha(alpha)
        im.thumbnail((SIZE_2X * 1.25, SIZE_2X * 1.25), Image.LANCZOS)  # keeps the filters fast
        im = sticker(im, gap)
        scale = SIZE_2X / max(im.size)
        two = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
        one = two.resize((round(two.width / 2), round(two.height / 2)), Image.LANCZOS)
        p2, p1 = OUT / f"{src.stem}@2x.webp", OUT / f"{src.stem}.webp"
        for q in (82, 74, 66, 58):
            two.save(p2, quality=q, method=6, alpha_quality=80)
            if p2.stat().st_size <= MAX_BYTES_2X:
                break
        one.save(p1, quality=q, method=6, alpha_quality=80)
        size = p2.stat().st_size
        print(f"{src.stem:12} {two.width}x{two.height}  q{q}  {size // 1024} KB")
        if size > MAX_BYTES_2X:
            failed.append(src.stem)
    if failed:
        print("over budget:", ", ".join(failed))
    return 1 if failed and check else 0


if __name__ == "__main__":
    sys.exit(main())
