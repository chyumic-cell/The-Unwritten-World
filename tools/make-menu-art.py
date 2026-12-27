# Cuts the menu picture (tools/menu-source.webp) into the pieces the first screen is laid out from:
# the whole scene for wide screens, and the name, the man and the land apart for phones. Needs Pillow.
from PIL import Image, ImageDraw, ImageFilter, ImageChops
S = Image.open('tools/menu-source.webp').convert('RGB')

def feather(size, l, t, r, b):
    """Opaque in the middle, fading to nothing over the given widths at each side."""
    w, h = size
    X = Image.new('L', (w, 1)); Y = Image.new('L', (1, h))
    f = lambda i, n, a, z: max(0, min(1, (i / a if a else 1), ((n - 1 - i) / z if z else 1)))
    s = lambda v: int(255 * v * v * (3 - 2 * v))
    X.putdata([s(f(i, w, l, r)) for i in range(w)]); Y.putdata([s(f(i, h, t, b)) for i in range(h)])
    return ImageChops.multiply(X.resize(size), Y.resize(size))

# The painted buttons go: real ones stand there.
wide = S.copy(); box = (158, 760, 590, 926); m = Image.new('L', S.size, 0); ImageDraw.Draw(m).rectangle(box, fill=255)
patch = S.crop((575, 800, 835, 941)).resize((box[2] - box[0], box[3] - box[1])).filter(ImageFilter.GaussianBlur(7)).point(lambda v: int(v * .62))
wide.paste(patch, box[:2]); wide = Image.composite(wide, S, m)
soft = wide.filter(ImageFilter.GaussianBlur(9)); edge = Image.new('L', S.size, 0); ImageDraw.Draw(edge).rectangle(box, outline=255, width=20)
wide = Image.composite(soft, wide, edge.filter(ImageFilter.GaussianBlur(6))); wide.save('art/menu-wide.webp', quality=86, method=6)

def piece(name, box, fade, q=86):
    c = S.crop(box); c.putalpha(feather(c.size, *fade)); c.save(f'art/{name}.webp', quality=q, method=6)
piece('menu-name', (100, 40, 846, 480), (45, 30, 45, 24), 90)
# His hair touches the top of the picture, so more sky goes above it before the edge fades.
UP = 100; man = S.crop((828, 0, 1672, 941)); tall = Image.new('RGB', (man.width, man.height + UP))
tall.paste(man.crop((0, 0, man.width, 3)).resize((man.width, UP + 2)).filter(ImageFilter.GaussianBlur(12)), (0, 0)); tall.paste(man, (0, UP))
tall.putalpha(feather(tall.size, 60, 90, 26, 230)); tall.save('art/menu-man.webp', quality=86, method=6)
piece('menu-land', (0, 455, 850, 770), (0, 70, 0, 60))
