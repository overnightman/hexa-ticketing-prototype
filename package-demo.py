from base64 import b64encode
from pathlib import Path

root = Path(__file__).parent
template = (root / "template.html").read_text(encoding="utf-8-sig")
styles = (root / "styles.css").read_text(encoding="utf-8-sig")
scripts = [
    (root / filename).read_text(encoding="utf-8-sig")
    for filename in ("assets/vendor/pico.js", "head-movement.js", "exchange.js", "app.js")
]
photo = b64encode((root / "hero.webp").read_bytes()).decode("ascii")
qr = b64encode((root / "assets" / "iam-demo-qr.png").read_bytes()).decode("ascii")
face_model = b64encode((root / "assets/vendor/facefinder.bin").read_bytes()).decode("ascii")
pico_license = (root / "assets/vendor/PICO-LICENSE.txt").read_text(encoding="utf-8")
styles = styles.replace("/* HERO_IMAGE */", f'url("data:image/webp;base64,{photo}"),')
script = "\n".join(scripts).replace("/* IAM_DEMO_QR */", qr).replace("/* PICO_FACE_MODEL */", face_model)
html = template.replace("/* APP_STYLES */", styles).replace(
    "/* APP_SCRIPT */", f'"use strict";\n/*\n{pico_license}*/\nlet pico;\n' + script
)
dist = root / "dist"
dist.mkdir(exist_ok=True)
(dist / "index.html").write_text(html, encoding="utf-8")
