"""生成「此刻」站点图标 (favicon / apple-touch-icon)。

设计概念: 深靛蓝渐变圆角徽章 + 白色聚焦环 + 暖金色「定格之光」中心，
象征「记录当下、定格此刻」。PNG 格式, 兼容所有浏览器与 iOS 主屏。

用法:
  python scripts/gen_favicon.py
生成:
  app/icon.png        (512x512, 标签页 favicon, 带圆角透明边)
  app/apple-icon.png  (512x512, 主屏图标, 满铺深色底)
"""
from PIL import Image, ImageDraw

SIZE = 512
RADIUS = 112


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def make_icon(full_bg=False):
    size = SIZE
    # 不透明底色渐变 (深靛 -> 近黑蓝), 圆角内全部 alpha=255
    base = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    c1 = (49, 46, 129)   # #312e81 靛
    c2 = (15, 23, 42)    # #0f172a 蓝黑
    db = ImageDraw.Draw(base)
    for y in range(size):
        t = y / (size - 1)
        col = lerp(c1, c2, t)
        db.line([(0, y), (size - 1, y)], fill=col + (255,))

    if full_bg:
        out = base
    else:
        mask = Image.new("L", (size, size), 0)
        ImageDraw.Draw(mask).rounded_rectangle(
            [0, 0, size - 1, size - 1], radius=RADIUS, fill=255
        )
        out = Image.composite(base, Image.new("RGBA", (size, size)), mask)

    d = ImageDraw.Draw(out)
    cx = cy = size // 2

    # 外装饰环 (时间)
    ro = size * 0.40
    d.ellipse([cx - ro, cy - ro, cx + ro, cy + ro], outline=(71, 85, 105, 255), width=7)

    # 内聚焦环 (白)
    ri = ro * 0.50
    d.ellipse([cx - ri, cy - ri, cx + ri, cy + ri], outline=(226, 232, 240, 255), width=14)

    # 中心金圆 (径向渐变: 外深内亮)
    rcore = ro * 0.30
    gc1 = (253, 230, 138)  # #fde68a 亮金
    gc2 = (245, 158, 11)   # #f59e0b 暖金
    steps = 44
    for i in range(steps, 0, -1):
        t = i / steps
        r = rcore * t
        col = lerp(gc2, gc1, 1 - t)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col + (255,))

    # 金圆边缘微光 (细浅金描边)
    d.ellipse(
        [cx - rcore, cy - rcore, cx + rcore, cy + rcore],
        outline=(254, 243, 199, 255),
        width=3,
    )

    # 高光点
    d.ellipse(
        [cx - rcore * 0.38, cy - rcore * 0.42, cx + rcore * 0.04, cy - rcore * 0.02],
        fill=(254, 243, 199, 255),
    )
    return out


if __name__ == "__main__":
    icon = make_icon(full_bg=False)
    icon.save("app/icon.png")
    print("written app/icon.png", icon.size)

    apple = make_icon(full_bg=True)
    apple.save("app/apple-icon.png")
    print("written app/apple-icon.png", apple.size)
