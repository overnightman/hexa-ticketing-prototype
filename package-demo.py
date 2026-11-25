from base64 import b64encode
from pathlib import Path

root = Path(__file__).parent
template = (root / "template.html").read_text(encoding="utf-8-sig")
styles = (root / "styles.css").read_text(encoding="utf-8-sig")
scripts = [
    (root / filename).read_text(encoding="utf-8-sig")
    for filename in ("exchange.js", "app.js")
]
photo = b64encode((root / "hero.webp").read_bytes()).decode("ascii")
styles = styles.replace("/* HERO_IMAGE */", f'url("data:image/webp;base64,{photo}"),')
html = template.replace("/* APP_STYLES */", styles).replace(
    "/* APP_SCRIPT */", '"use strict";\n' + "\n".join(scripts)
)
dist = root / "dist"
dist.mkdir(exist_ok=True)
(dist / "index.html").write_text(html, encoding="utf-8")
