"""Rebuild the existing transition masks without doing this work in the browser.
Run manually with Python + Pillow after changing the gradient geometry.
"""
from pathlib import Path
from math import sin, pi, floor
from PIL import Image
WIDTH = HEIGHT = 512
out = Path(__file__).resolve().parent.parent / 'public' / 'images'
out.mkdir(parents=True, exist_ok=True)
def clamp(x): return max(0, min(1, x))
def ss(x):
    u = clamp(x)
    return u*u*u*(u*(u*6-15)+10)
def write(name, height, rgb, alpha):
    image = Image.new('RGBA', (WIDTH, height))
    pixels = image.load()
    for y in range(height):
        for x in range(WIDTH):
            xn = 2*x/(WIDTH-1)-1
            edge = .2-.2*xn*xn
            t = (y - (2*HEIGHT if height > HEIGHT else 0))/(HEIGHT-1)
            u = (t-edge)/.5
            pixels[x,y] = (*rgb, floor(255*clamp(alpha(u))+.5))
    image.save(out/name, optimize=True)
write('transition-band-light.v1.png', HEIGHT, (0,0,0), ss)
write('transition-band-glow.v1.png', HEIGHT, (52,80,43), lambda u: .62*sin(pi*clamp(u))**1.2)
write('intro-transition-mask.v1.png', HEIGHT*4, (0,0,0), lambda u: 1-ss(u))
