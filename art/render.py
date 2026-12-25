"""Optional macOS artwork export. The launcher uses the committed images directly."""
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

root = Path(__file__).resolve().parent.parent
assets = root / 'assets'
rng = np.random.default_rng(27)


def noise(w, h, spacing):
    grid = rng.standard_normal((max(2, h // spacing), max(2, w // spacing))).astype('f')
    return np.asarray(Image.fromarray(grid).resize((w, h), Image.Resampling.BICUBIC))


def wash(source, density):
    with TemporaryDirectory() as temp:
        path = Path(temp) / 'layer.png'
        path.with_suffix('.svg').write_text(source)
        run(['sips', '-s', 'format', 'png', path.with_suffix('.svg'), '--out', path], check=True)
        im = Image.open(path).convert('RGBA')
    w, h = im.size
    y, x = np.indices((h, w))
    # Broken pigment at the ink edges, and a light pool of wash outside the line.
    def warp(coords, limit):
        offset = .65 * noise(w,h,2) + 1.15 * noise(w,h,9) + 2 * noise(w,h,55)
        return np.clip(np.rint(coords + offset).astype(int), 0, limit-1)

    paint = Image.fromarray(np.asarray(im)[warp(y,h), warp(x,w)])
    wet = paint.filter(ImageFilter.GaussianBlur(5))
    wet.putalpha(wet.getchannel('A').point(lambda a: a * .45))
    pigment = np.array(paint).astype('f')
    stain = noise(w,h,58)*.072 + noise(w,h,16)*.052 + noise(w,h,3)*.055 + noise(w,h,1)*.05
    pigment[:,:,3] *= np.clip(density + stain, .12, 1)
    pigment[:,:,:3] += (stain * 55)[:,:,None]
    return Image.alpha_composite(wet, Image.fromarray(np.clip(pigment,0,255).astype('uint8')))


def save(image, name, w):
    image = image.resize((w, round(image.height * w / image.width)), Image.Resampling.LANCZOS)
    image.save(assets / f'{name}.webp', quality=87, method=6, alpha_quality=86)


study = (root / 'art/orchid.svg').read_text()
details = study.split('<defs>')[1].split('</defs>')[0]
source = (root / 'art/branch.svg').read_text().replace('<!-- orchid details -->', details)
save(wash(source, .76), 'branch', 1560)

rng = np.random.default_rng(17)
paper = noise(240,240,1) * 3.5 + noise(240,240,3) * 1.6
Image.fromarray(np.clip(128 + paper, 0, 255).astype('uint8')).save(assets / 'paper.png', optimize=True)

# A single bloom cropped from the same drawing for the launcher icon.
canvas = Image.new('RGBA',(1024,1024))
draw = ImageDraw.Draw(canvas)
draw.rounded_rectangle((90,90,934,934), radius=190, fill='#fcf3e4', outline='#ddc8ae', width=5)
with TemporaryDirectory() as temp:
    source = Path(temp) / 'icon.svg'
    source.write_text(study.split('</defs>')[0] +
                      '</defs><use xlink:href="#bloom" transform="translate(180 265) rotate(-23)"/></svg>')
    run(['sips', '-s', 'format', 'png', source, '--out', source.with_suffix('.png')], check=True)
    bloom = Image.open(source.with_suffix('.png')).convert('RGBA')
    canvas.alpha_composite(bloom.crop((144,399,936,1191)), (116,116))
canvas.save(assets / 'icon.png', optimize=True)
