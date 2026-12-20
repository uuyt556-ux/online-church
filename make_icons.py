from PIL import Image, ImageDraw, ImageFilter
import math, os

OUT = os.path.join(os.path.dirname(__file__), 'icons')
os.makedirs(OUT, exist_ok=True)

def render(size=512, maskable=False):
    S = 1024
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # background gradient (sky -> warm ivory)
    for y in range(S):
        t = y / S
        r = int(126 + (253 - 126) * t)
        g = int(186 + (244 - 186) * t)
        b = int(240 + (218 - 240) * t)
        d.line([(0, y), (S, y)], fill=(r, g, b, 255))
    # soft sun glow behind
    glow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([S*0.22, S*0.08, S*0.78, S*0.64], fill=(255, 240, 190, 150))
    glow = glow.filter(ImageFilter.GaussianBlur(40))
    img.alpha_composite(glow)
    d = ImageDraw.Draw(img)
    # rays
    cx, cy = S/2, S*0.36
    for i in range(12):
        a = i * math.pi / 6 + 0.13
        x1, y1 = cx + math.cos(a) * S*0.1, cy + math.sin(a) * S*0.1
        x2, y2 = cx + math.cos(a) * S*0.62, cy + math.sin(a) * S*0.62
        ov = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        od = ImageDraw.Draw(ov)
        od.line([(x1, y1), (x2, y2)], fill=(255, 240, 190, 70), width=26)
        img.alpha_composite(ov)
    d = ImageDraw.Draw(img)
    # ground hill
    d.pieslice([-S*0.3, S*0.68, S*1.3, S*1.5], 180, 360, fill=(126, 178, 112, 255))
    d.pieslice([-S*0.3, S*0.78, S*1.3, S*1.55], 180, 360, fill=(96, 150, 88, 255))
    # church body
    body_l, body_r, body_t, body_b = S*0.30, S*0.70, S*0.44, S*0.80
    d.rectangle([body_l, body_t, body_r, body_b], fill=(250, 244, 230, 255))
    d.polygon([(body_l - S*0.02, body_t), (body_r + S*0.02, body_t), (S/2, S*0.26)], fill=(84, 104, 138, 255))
    # tower
    tl, tr, tt = S*0.43, S*0.57, S*0.26
    d.rectangle([tl, tt, tr, body_b], fill=(244, 236, 218, 255))
    d.polygon([(tl - S*0.02, tt), (tr + S*0.02, tt), (S/2, S*0.075)], fill=(64, 82, 116, 255))
    # door arch
    d.rectangle([S*0.465, S*0.66, S*0.535, body_b], fill=(148, 52, 44, 255))
    d.pieslice([S*0.465, S*0.625, S*0.535, S*0.70], 180, 360, fill=(148, 52, 44, 255))
    # windows
    for wx in (0.365, 0.60):
        d.rectangle([S*wx, S*0.55, S*(wx+0.045), S*0.66], fill=(120, 170, 230, 255))
        d.pieslice([S*wx, S*0.525, S*(wx+0.045), S*0.585], 180, 360, fill=(120, 170, 230, 255))
    d.rectangle([S*0.485, S*0.36, S*0.515, S*0.43], fill=(120, 170, 230, 255))
    # golden cross on spire
    cxm = S/2
    ctop, cbot = S*0.005, S*0.085
    d.rectangle([cxm - S*0.014, ctop, cxm + S*0.014, cbot], fill=(240, 186, 60, 255))
    d.rectangle([cxm - S*0.05, ctop + (cbot-ctop)*0.3, cxm + S*0.05, ctop + (cbot-ctop)*0.3 + S*0.028], fill=(240, 186, 60, 255))
    # glow on cross
    gl2 = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    gd2 = ImageDraw.Draw(gl2)
    gd2.ellipse([cxm - S*0.07, ctop - S*0.03, cxm + S*0.07, ctop + S*0.11], fill=(255, 230, 150, 160))
    gl2 = gl2.filter(ImageFilter.GaussianBlur(12))
    img.alpha_composite(gl2)

    # rounded mask (not for maskable - full bleed)
    if not maskable:
        mask = Image.new('L', (S, S), 0)
        md = ImageDraw.Draw(mask)
        md.rounded_rectangle([0, 0, S, S], radius=S*0.22, fill=255)
        img.putalpha(mask)
    if maskable:
        # keep content inside safe zone by scaling slightly
        inner = img.resize((int(S*0.86), int(S*0.86)), Image.LANCZOS)
        bg = Image.new('RGBA', (S, S), (126, 186, 240, 255))
        # fill bg with gradient
        bd = ImageDraw.Draw(bg)
        for y in range(S):
            t = y / S
            r = int(126 + (253 - 126) * t); g = int(186 + (244 - 186) * t); b = int(240 + (218 - 240) * t)
            bd.line([(0, y), (S, y)], fill=(r, g, b, 255))
        bg.alpha_composite(inner, (int(S*0.07), int(S*0.07)))
        img = bg
    return img.resize((size, size), Image.LANCZOS)

render(512).save(os.path.join(OUT, 'icon-512.png'))
render(192).save(os.path.join(OUT, 'icon-192.png'))
render(180).save(os.path.join(OUT, 'apple-touch-icon.png'))
render(32).save(os.path.join(OUT, 'favicon-32.png'))
render(512, maskable=True).save(os.path.join(OUT, 'icon-maskable-512.png'))
print('icons written:', os.listdir(OUT))
