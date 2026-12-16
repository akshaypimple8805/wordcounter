#!/usr/bin/env python3
"""Generate WordCounter Studio brand icons, favicons, manifest.webmanifest, and 1200x630 OG image."""
from pathlib import Path
import json
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
IMG_DIR = ROOT / "assets" / "img"
IMG_DIR.mkdir(parents=True, exist_ok=True)

# Warm Ivory Paper + Studio Indigo + Teal palette
BG_IVORY = (251, 250, 248, 255)      # #fbfaf8
SURFACE_WARM = (243, 241, 236, 255)  # #f3f1ec
BORDER = (226, 221, 213, 255)        # #e2ddd5
INK = (27, 25, 41, 255)              # #1b1929
MUTED = (82, 79, 102, 255)           # #524f66
INDIGO = (67, 56, 202, 255)          # #4338ca
INDIGO_DARK = (55, 48, 163, 255)     # #3730a3
INDIGO_SOFT = (224, 231, 255, 255)   # #e0e7ff
TEAL = (15, 118, 110, 255)           # #0f766e
TEAL_LT = (45, 212, 191, 255)        # #2dd4bf
TEAL_SOFT = (204, 251, 241, 255)     # #ccfbf1
WHITE = (255, 255, 255, 255)


def write_favicon_svg() -> None:
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" fill="none">
  <defs>
    <linearGradient id="wcIndigo" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#4338ca"/>
      <stop offset="100%" stop-color="#312e81"/>
    </linearGradient>
  </defs>
  <rect x="4" y="4" width="56" height="56" rx="14" fill="url(#wcIndigo)"/>
  <rect x="14" y="13" width="32" height="38" rx="5" fill="#ffffff" fill-opacity="0.14" stroke="#e0e7ff" stroke-width="2.4"/>
  <path d="M21 23H39M21 31H35M21 39H30" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round"/>
  <circle cx="44" cy="44" r="11" fill="#0f766e" stroke="#ffffff" stroke-width="2.4"/>
  <path d="M40 44L43 47L48.5 41" stroke="#ccfbf1" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
"""
    (ROOT / "favicon.svg").write_text(svg, encoding="utf-8")


def draw_brand_icon(size: int) -> Image.Image:
    scale = 4
    s = size * scale
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    pad = int(s * 0.06)
    rad = int(s * 0.22)
    d.rounded_rectangle([pad, pad, s - pad, s - pad], radius=rad, fill=INDIGO)

    # Document sheet inside indigo card
    dx0, dy0, dx1, dy1 = int(s * 0.22), int(s * 0.20), int(s * 0.72), int(s * 0.80)
    d.rounded_rectangle(
        [dx0, dy0, dx1, dy1],
        radius=max(2, int(s * 0.075)),
        fill=(255, 255, 255, 34),
        outline=INDIGO_SOFT,
        width=max(2, int(s * 0.036)),
    )

    # Clean text lines representing words
    lw = max(2, int(s * 0.056))
    lx = int(s * 0.32)
    for y_frac, rx_frac in ((0.36, 0.61), (0.49, 0.55), (0.62, 0.47)):
        yy = int(s * y_frac)
        d.line([lx, yy, int(s * rx_frac), yy], fill=WHITE, width=lw)

    # Teal counter badge in lower-right corner
    cx, cy, cr = int(s * 0.69), int(s * 0.69), max(4, int(s * 0.175))
    d.ellipse(
        [cx - cr, cy - cr, cx + cr, cy + cr],
        fill=TEAL,
        outline=WHITE,
        width=max(2, int(s * 0.036)),
    )
    # Crisp check/cursor mark inside teal badge
    cw = max(2, int(s * 0.042))
    d.line([cx - int(cr * 0.36), cy + int(cr * 0.02), cx - int(cr * 0.08), cy + int(cr * 0.30)], fill=TEAL_SOFT, width=cw)
    d.line([cx - int(cr * 0.08), cy + int(cr * 0.30), cx + int(cr * 0.40), cy - int(cr * 0.26)], fill=TEAL_SOFT, width=cw)

    return img.resize((size, size), Image.Resampling.LANCZOS)


def load_font(size: int, bold: bool = False):
    candidates = [
        "C:/Windows/Fonts/segoeui.ttf" if not bold else "C:/Windows/Fonts/segoeuib.ttf",
        "C:/Windows/Fonts/arial.ttf" if not bold else "C:/Windows/Fonts/arialbd.ttf",
    ]
    for path in candidates:
        try:
            return ImageFont.truetype(path, size=size)
        except OSError:
            continue
    return ImageFont.load_default()


def generate_og_image() -> None:
    w, h = 1200, 630
    img = Image.new("RGBA", (w, h), BG_IVORY)
    d = ImageDraw.Draw(img)

    # Top Studio Indigo & Teal accent bars
    d.rectangle([0, 0, w, 10], fill=INDIGO)
    d.rectangle([0, 10, w, 15], fill=TEAL)

    # Right editor card preview
    d.rounded_rectangle([658, 54, 1142, 576], radius=24, fill=WHITE, outline=BORDER, width=2)

    # Mini KPI metric strip inside right card
    kpis = [
        ("WORDS", "1,248", INDIGO, INDIGO_SOFT),
        ("CHARS", "7,890", TEAL, TEAL_SOFT),
        ("READ", "5m 15s", INK, SURFACE_WARM),
    ]
    kx = 686
    kw = 136
    for lbl, val, fg, bg in kpis:
        d.rounded_rectangle([kx, 84, kx + kw, 174], radius=14, fill=bg, outline=BORDER, width=1)
        f_lbl = load_font(15, bold=True)
        f_val = load_font(30, bold=True)
        d.text((kx + 16, 98), lbl, font=f_lbl, fill=MUTED)
        d.text((kx + 16, 124), val, font=f_val, fill=fg)
        kx += kw + 14

    # Simulated clean editor block with Latin + Hindi/Marathi metric lines
    d.rounded_rectangle([686, 198, 1114, 464], radius=16, fill=BG_IVORY, outline=BORDER, width=2)
    f_code = load_font(20, bold=False)
    f_code_b = load_font(20, bold=True)
    d.text((712, 222), "Standard + MS Word Mode", font=f_code_b, fill=INDIGO)
    d.text((712, 258), "Unicode Akshar & Grapheme Engine", font=f_code, fill=INK)
    d.text((712, 294), "Local PDF, DOCX & TXT Extractor", font=f_code, fill=INK)
    d.text((712, 330), "Exclude References / Bibliography", font=f_code, fill=TEAL)
    d.text((712, 366), "Keyword Density 1x / 2x / 3x", font=f_code, fill=MUTED)
    d.text((712, 402), "Reading & Speaking Time WPM", font=f_code, fill=MUTED)

    # Bottom status bar inside right card
    f_pill = load_font(19, bold=True)
    d.rounded_rectangle([686, 488, 1114, 544], radius=12, fill=SURFACE_WARM, outline=BORDER, width=1)
    d.text((710, 504), "100% Local Browser Engine  |  0 Uploads", font=f_pill, fill=INDIGO_DARK)

    # Left branding + typography
    icon = draw_brand_icon(84)
    img.paste(icon, (64, 62), icon)

    f_brand = load_font(34, bold=True)
    f_title = load_font(52, bold=True)
    f_sub = load_font(24, bold=False)
    f_badge = load_font(19, bold=True)

    d.text((164, 84), "WordCounter", font=f_brand, fill=INDIGO_DARK)
    d.text((64, 184), "Count Words, PDFs,", font=f_title, fill=INK)
    d.text((64, 252), "Hindi & Marathi Free", font=f_title, fill=INDIGO)
    d.text((64, 342), "Words, Characters, Akshars & Density", font=f_sub, fill=MUTED)
    d.text((64, 380), "Pure Client-Side Studio in 72 Languages", font=f_sub, fill=MUTED)

    pills = ["PDF & DOCX", "Hindi & Marathi", "MS Word Mode", "No Uploads"]
    px = 64
    for label in pills:
        pw = len(label) * 11 + 32
        d.rounded_rectangle([px, 466, px + pw, 514], radius=24, fill=INDIGO_SOFT, outline=INDIGO, width=2)
        d.text((px + 16, 479), label, font=f_badge, fill=INDIGO_DARK)
        px += pw + 12

    img.convert("RGB").save(IMG_DIR / "og-image.png", format="PNG", optimize=True)


def write_manifest() -> None:
    manifest = {
        "name": "WordCounter Studio",
        "short_name": "WordCounter",
        "description": "Count words, characters, PDFs, DOCX files, Hindi and Marathi Devanagari text, and reading time locally in your browser.",
        "start_url": "/",
        "display": "standalone",
        "background_color": "#fbfaf8",
        "theme_color": "#4338ca",
        "icons": [
            {"src": "/assets/img/icon-192.png", "sizes": "192x192", "type": "image/png"},
            {"src": "/assets/img/icon-512.png", "sizes": "512x512", "type": "image/png"},
        ],
    }
    (ROOT / "manifest.webmanifest").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")


def main() -> None:
    write_favicon_svg()

    icon16 = draw_brand_icon(16)
    icon32 = draw_brand_icon(32)
    icon48 = draw_brand_icon(48)
    icon180 = draw_brand_icon(180)
    icon192 = draw_brand_icon(192)
    icon512 = draw_brand_icon(512)

    icon16.save(IMG_DIR / "favicon-16x16.png", format="PNG", optimize=True)
    icon32.save(IMG_DIR / "favicon-32x32.png", format="PNG", optimize=True)
    icon180.save(IMG_DIR / "apple-touch-icon.png", format="PNG", optimize=True)
    icon192.save(IMG_DIR / "icon-192.png", format="PNG", optimize=True)
    icon512.save(IMG_DIR / "icon-512.png", format="PNG", optimize=True)

    icon48.save(ROOT / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])
    generate_og_image()
    write_manifest()
    print("WC_ASSETS_GENERATED_OK")


if __name__ == "__main__":
    main()
