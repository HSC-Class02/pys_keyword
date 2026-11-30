"""Build a local-file-picker edition when the source CSV is not checked in."""
from pathlib import Path
from shutil import copyfile

ROOT = Path(__file__).resolve().parents[1]
site = ROOT / '_site'
assets = site / 'assets'
assets.mkdir(parents=True, exist_ok=True)
html = (ROOT / 'templates/index.html').read_text(encoding='utf-8')
for marker, content in [
    ('<!-- INLINE_STYLE -->', '<style>' + (ROOT / 'assets/style.css').read_text(encoding='utf-8') + '</style>'),
    ('__DISTRICT_DATA__', 'null'),
    ('<!-- INLINE_APP -->', '<script src="./assets/upload.js"></script>'),
]:
    if html.count(marker) != 1:
        raise ValueError(f'Expected exactly one {marker}')
    html = html.replace(marker, content)
(site / 'index.html').write_text(html, encoding='utf-8')
for filename in ('app.js', 'upload.js'):
    copyfile(ROOT / 'assets' / filename, assets / filename)
