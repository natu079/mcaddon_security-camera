#!/usr/bin/env python3
"""Security Camera のパックアイコンを生成する。"""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
BP = ROOT / "packs" / "BP"
RP = ROOT / "packs" / "RP"
ART = ROOT / "art"

SIZE = 1024


def rounded(draw, box, radius, fill, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def main() -> None:
    ART.mkdir(parents=True, exist_ok=True)
    image = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)

    # 背景
    rounded(draw, (24, 24, SIZE - 24, SIZE - 24), 180, (13, 26, 43, 255), (40, 68, 98, 255), 14)
    for x in range(80, SIZE - 40, 96):
        draw.line((x, 60, x, SIZE - 60), fill=(20, 38, 60, 150), width=2)
    for y in range(80, SIZE - 40, 96):
        draw.line((60, y, SIZE - 60, y), fill=(20, 38, 60, 150), width=2)

    # カメラの後ろの光
    glow = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((210, 180, 820, 790), fill=(40, 160, 220, 60))
    glow = glow.filter(ImageFilter.GaussianBlur(55))
    image.alpha_composite(glow)

    # カメラ本体
    rounded(draw, (170, 250, 790, 570), 110, (238, 243, 248, 255), (150, 165, 180, 255), 12)
    rounded(draw, (200, 280, 760, 540), 80, (249, 251, 253, 255), None)
    # レンズ
    draw.ellipse((245, 290, 515, 560), fill=(24, 34, 50, 255), outline=(120, 145, 170, 255), width=14)
    draw.ellipse((285, 330, 475, 520), fill=(12, 20, 32, 255))
    draw.ellipse((315, 360, 420, 465), fill=(32, 52, 74, 255))
    draw.ellipse((335, 375, 380, 420), fill=(120, 220, 255, 255))
    # 赤い録画ランプ
    draw.ellipse((690, 300, 740, 350), fill=(255, 70, 60, 255), outline=(160, 30, 30, 255), width=6)
    draw.ellipse((705, 315, 725, 335), fill=(255, 220, 210, 255))

    # マウント
    draw.rectangle((470, 560, 510, 720), fill=(160, 175, 190, 255))
    rounded(draw, (370, 700, 610, 790), 30, (150, 165, 180, 255), (100, 115, 130, 255), 8)

    # モニター
    rounded(draw, (600, 590, 930, 900), 42, (26, 35, 50, 255), (70, 95, 120, 255), 10)
    rounded(draw, (622, 612, 908, 855), 22, (8, 38, 28, 255), None)
    # モニターのカメラ映像
    draw.rectangle((640, 630, 890, 835), fill=(12, 62, 42, 255))
    for y in (670, 720, 770):
        draw.line((640, y, 890, y), fill=(25, 110, 70, 160), width=2)
    # カメラのシルエット
    rounded(draw, (690, 690, 840, 760), 18, (200, 240, 220, 255), None)
    draw.ellipse((710, 705, 765, 760), fill=(20, 50, 40, 255))
    draw.rectangle((820, 715, 850, 735), fill=(200, 240, 220, 255))
    # モニターの録画ランプ
    draw.ellipse((850, 622, 880, 652), fill=(255, 70, 60, 255))

    # 出力
    image.save(ART / "pack_icon_1024.png")
    image.resize((512, 512), Image.LANCZOS).save(ART / "pack_icon_512.png")
    icon = image.resize((128, 128), Image.LANCZOS)
    icon.save(BP / "pack_icon.png")
    icon.save(RP / "pack_icon.png")
    print("security-camera icon generated")


if __name__ == "__main__":
    main()
