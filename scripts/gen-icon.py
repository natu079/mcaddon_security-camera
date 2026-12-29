#!/usr/bin/env python3
"""Security Camera のパックアイコンをドット絵で生成する。"""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
BP = ROOT / "packs" / "BP"
RP = ROOT / "packs" / "RP"
ART = ROOT / "art"

GRID = 32
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

# パレット（Minecraft のテクスチャに寄せた配色）
CLEAR = (0, 0, 0, 0)
OUTLINE = (28, 32, 38, 255)
BODY_HI = (194, 202, 210, 255)
BODY_LIGHT = (158, 168, 178, 255)
BODY_MID = (125, 135, 145, 255)
BODY_DARK = (93, 102, 111, 255)
BODY_DARKER = (71, 79, 87, 255)
LENS_GLASS_LIGHT = (58, 134, 173, 255)
LENS_GLASS_DARK = (39, 96, 127, 255)
LENS_PUPIL = (14, 26, 34, 255)
LENS_HI = (138, 214, 240, 255)
LED = (216, 65, 47, 255)
LED_HI = (245, 130, 114, 255)
ARM_LIGHT = (138, 148, 158, 255)
ARM_MID = (104, 114, 124, 255)
ARM_DARK = (74, 82, 90, 255)


def body_rows() -> dict[int, tuple[int, int]]:
    """カメラ本体の行ごとの x 範囲（角を1段落とした形）。"""
    rows = {}
    for y in range(6, 18):
        if y == 6:
            rows[y] = (6, 25)
        elif y in (7, 16):
            rows[y] = (5, 26)
        elif y == 17:
            rows[y] = (6, 25)
        else:
            rows[y] = (4, 27)
    return rows


def draw_camera() -> Image.Image:
    image = Image.new("RGBA", (GRID, GRID), CLEAR)
    pixels = image.load()

    # 本体
    for y, (x0, x1) in body_rows().items():
        if y <= 7:
            color = BODY_HI
        elif y <= 11:
            color = BODY_LIGHT
        elif y <= 14:
            color = BODY_MID
        elif y == 15:
            color = BODY_DARK
        else:
            color = BODY_DARKER
        for x in range(x0, x1 + 1):
            pixels[x, y] = color

    # レンズ（11x11 のドット円。中心 10,12）
    lens = set()
    for row, half in enumerate((1, 2, 3, 4, 5, 5, 5, 4, 3, 2, 1)):
        y = 7 + row
        for x in range(10 - half, 10 + half + 1):
            lens.add((x, y))

    for x, y in lens:
        if 8 <= x <= 12 and 10 <= y <= 14:
            pixels[x, y] = LENS_PUPIL
        elif x + y <= 21:
            pixels[x, y] = LENS_GLASS_LIGHT
        else:
            pixels[x, y] = LENS_GLASS_DARK

    # レンズの反射（L 字）
    for x, y in ((8, 9), (9, 9), (8, 10)):
        pixels[x, y] = LENS_HI

    # 録画ランプ
    pixels[22, 9] = LED_HI
    pixels[23, 9] = LED
    pixels[22, 10] = LED
    pixels[23, 10] = LED

    # マウント（後ろ側のアームと台座）
    for y in range(18, 23):
        pixels[19, y] = ARM_LIGHT
        pixels[20, y] = ARM_MID
        pixels[21, y] = ARM_MID
        pixels[22, y] = ARM_DARK
    for x in range(15, 27):
        pixels[x, 23] = ARM_LIGHT
        pixels[x, 24] = ARM_MID
        pixels[x, 25] = ARM_DARK

    # 外形線
    solid = image.copy()
    for y in range(GRID):
        for x in range(GRID):
            if solid.getpixel((x, y))[3] == 0:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < GRID and 0 <= ny < GRID and solid.getpixel((nx, ny))[3] == 0:
                    pixels[nx, ny] = OUTLINE

    return image


def pixel_text(text: str, size: int, scale: int, color, shadow=(30, 34, 40, 255)):
    """文字を低解像度で描いてから整数倍に拡大し、ドット文字にする。"""
    font = ImageFont.truetype(FONT, size)
    box = font.getbbox(text)
    w = box[2] - box[0] + 3
    h = box[3] - box[1] + 3

    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).text((1 - box[0], 1 - box[1]), text, font=font, fill=255)
    mask = mask.point(lambda v: 255 if v >= 110 else 0)

    low = Image.new("RGBA", (w + 1, h + 1), CLEAR)
    shadow_mask = Image.new("L", (w + 1, h + 1), 0)
    shadow_mask.paste(mask, (1, 1))
    low.paste(shadow, (0, 0), shadow_mask)
    low.paste(color, (0, 0), mask)
    return low.resize(((w + 1) * scale, (h + 1) * scale), Image.NEAREST)


def credit_text(text: str, color=(222, 206, 162, 255), shadow=(4, 6, 12, 255)):
    font = ImageFont.truetype(FONT, 16)
    box = font.getbbox(text)
    w = box[2] - box[0] + 6
    h = box[3] - box[1] + 6
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.text((3 - box[0], 3 - box[1] + 1), text, font=font, fill=shadow)
    d.text((3 - box[0], 3 - box[1]), text, font=font, fill=color)
    return layer


def draw_thumbnail(icon: Image.Image) -> Image.Image:
    width, height = 720, 340
    image = Image.new("RGBA", (width, height), (23, 32, 43, 255))
    draw = ImageDraw.Draw(image)

    # 外周の枠（ベタ塗り、グラデーションなし）
    draw.rectangle((0, 0, width - 1, height - 1), outline=(44, 58, 74, 255), width=4)
    draw.rectangle((10, 10, width - 11, height - 11), outline=(31, 42, 56, 255), width=2)

    # アイコン（32px の等倍拡大）とブロック影
    big = icon.resize((256, 256), Image.NEAREST)
    shadow = Image.new("RGBA", (width, height), CLEAR)
    mask = big.split()[3].point(lambda v: 90 if v else 0)
    shadow.paste((10, 14, 20, 255), (52, 52), mask)
    image.alpha_composite(shadow)
    image.alpha_composite(big, (44, 44))

    # 見出し
    white = (240, 244, 248, 255)
    muted = (150, 164, 180, 255)
    dim = (104, 118, 134, 255)

    title1 = pixel_text("SECURITY", 18, 3, white)
    title2 = pixel_text("CAMERA", 18, 3, white)
    image.alpha_composite(title1, (336, 74))
    image.alpha_composite(title2, (336, 124))

    sub1 = pixel_text("BLACK & WHITE CAMERAS", 10, 2, muted)
    sub2 = pixel_text("MONITOR / NIGHT VISION", 10, 2, muted)
    image.alpha_composite(sub1, (338, 196))
    image.alpha_composite(sub2, (338, 218))

    footer = pixel_text("MINECRAFT BEDROCK ADDON", 8, 2, dim)
    image.alpha_composite(credit_text("NATUNOA Studio / natu079"), (338, 282))
    image.alpha_composite(footer, (338, 268))

    return image


def main() -> None:
    ART.mkdir(parents=True, exist_ok=True)
    icon = draw_camera()

    icon.resize((1024, 1024), Image.NEAREST).save(ART / "pack_icon_1024.png")
    icon.resize((512, 512), Image.NEAREST).save(ART / "pack_icon_512.png")
    icon.resize((128, 128), Image.NEAREST).save(BP / "pack_icon.png")
    icon.resize((128, 128), Image.NEAREST).save(RP / "pack_icon.png")

    draw_thumbnail(icon).convert("RGB").save(ART / "mcpedl_thumbnail_720x340.png")
    print("security-camera pixel icon generated")


if __name__ == "__main__":
    main()
