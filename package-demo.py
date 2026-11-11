from pathlib import Path
from base64 import b64encode
root=Path(__file__).parent
template=(root/'template.html').read_text(encoding='utf-8-sig')
css=(root/'styles.css').read_text(encoding='utf-8-sig')
js=(root/'app.js').read_text(encoding='utf-8-sig')
hero=b64encode((root/'hero.webp').read_bytes()).decode('ascii')
css=css.replace('/* HERO_IMAGE */',f'url("data:image/webp;base64,{hero}"),')
html=template.replace('/* APP_STYLES */',css).replace('/* APP_SCRIPT */',js)
(root/'dist'/'index.html').write_text(html,encoding='utf-8')
