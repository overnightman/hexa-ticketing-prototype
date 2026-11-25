from base64 import b64encode
from pathlib import Path

root = Path(__file__).parent
assets = root / "assets"
fonts = assets / "fonts"

def data_url(path, mime):
    return f"data:{mime};base64,{b64encode(path.read_bytes()).decode('ascii')}"

template = (root / "template.html").read_text(encoding="utf-8-sig")
styles = (root / "styles.css").read_text(encoding="utf-8-sig")
scripts = [
    (root / filename).read_text(encoding="utf-8-sig")
    for filename in ("exchange.js", "app.js")
]
styles = styles.replace("/* HERO_IMAGE */", f'url("{data_url(assets / "afterglow-stage.webp", "image/webp")}")')
styles = styles.replace("/* INSTRUMENT_SANS */", data_url(fonts / "instrument-sans.woff2", "font/woff2"))
styles = styles.replace("/* BARLOW_CONDENSED */", data_url(fonts / "barlow-condensed-700.woff2", "font/woff2"))
font_licenses = "\n\n".join(path.read_text(encoding="utf-8-sig") for path in sorted(fonts.glob("*-OFL.txt")))
styles = "/* " + font_licenses + " */\n" + styles
html = template.replace("/* APP_STYLES */", styles).replace(
    "/* APP_SCRIPT */", '"use strict";\n' + "\n".join(scripts)
)
dist = root / "dist"
dist.mkdir(exist_ok=True)
(dist / "index.html").write_text(html, encoding="utf-8")
