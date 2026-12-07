"""Manual font regeneration: requires fontTools, Brotli and Pillow; not run during deployment."""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.pens.recordingPen import RecordingPen
from PIL import Image,ImageDraw,ImageFont,ImageChops
root=Path(__file__).resolve().parent.parent;out=root/'public/fonts';css=[]
core=set(range(0x100))|set(range(0x300,0x370))|set(range(0x2000,0x2070))|set(range(0x2190,0x21a0))|{0x131,0x152,0x153,0x2bb,0x2bc,0x2c6,0x2da,0x2dc,0x20ac,0x2122,0x2212,0x2215,0xfeff,0xfffd}
def ranges(codes):
    values=sorted(codes);result=[]
    if not values:return ''
    start=last=values[0]
    for code in values[1:]:
        if code==last+1:last=code;continue
        result.append(f'U+{start:X}' if start==last else f'U+{start:X}-{last:X}');start=last=code
    result.append(f'U+{start:X}' if start==last else f'U+{start:X}-{last:X}')
    return ','.join(result)
for weight in [400,500,600]:
    source=root/f'node_modules/@fontsource/open-runde/files/open-runde-latin-{weight}-normal.woff2'
    full=TTFont(source);cmap=full.getBestCmap();full.flavor=None;full.save(f'/tmp/open-runde-full-{weight}.ttf')
    (out/f'open-runde-{weight}-full.v1.woff2').write_bytes(source.read_bytes())
    font=TTFont(source);options=subset.Options();options.layout_features=['*'];options.name_IDs=['*'];options.name_legacy=True;options.name_languages=['*'];sub=subset.Subsetter(options=options);sub.populate(unicodes=core);sub.subset(font)
    for code in core&set(cmap):
        name=font.getBestCmap()[code];original=cmap[code]
        assert font['hmtx'][name]==full['hmtx'][original]
        a=RecordingPen();b=RecordingPen();font.getGlyphSet()[name].draw(a);full.getGlyphSet()[original].draw(b);assert a.value==b.value
    font.flavor='woff2';path=out/f'open-runde-{weight}-core.v1.woff2';font.save(path)
    font.flavor=None;font.save(f'/tmp/open-runde-core-{weight}.ttf')
    sample='Lavankit Dariwal | Explore my work. Product Designer — AE/SAE 94.5%'
    images=[]
    for version in ['full','core']:
        image=Image.new('L',(1200,80),255);ImageDraw.Draw(image).text((0,8),sample,font=ImageFont.truetype(f'/tmp/open-runde-{version}-{weight}.ttf',24),fill=0);images.append(image)
    assert ImageChops.difference(*images).getbbox() is None
    for label,codes in [('core',core&set(cmap)),('full',set(cmap)-core)]:
        css.append(f"@font-face {{ font-family:'Open Runde'; font-style:normal; font-weight:{weight}; font-display:swap; src:url('/fonts/open-runde-{weight}-{label}.v1.woff2') format('woff2'); unicode-range:{ranges(codes)}; }}")
    print(weight,source.stat().st_size,'-> core',path.stat().st_size,'outlines, widths and rendered sample identical')
(root/'src/fonts.css').write_text('/* Same fonts, split by character coverage; extended characters retain the full original glyphs. */\n'+'\n'.join(css)+'\n')
p=root/'src/index.css';text=p.read_text();text=text.replace('@import "@fontsource/open-runde/400.css";\n@import "@fontsource/open-runde/500.css";\n@import "@fontsource/open-runde/600.css";','@import "./fonts.css";');p.write_text(text)
