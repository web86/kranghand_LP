"""Run after editing site.css or site.js. Use the same content hashes on all pages."""
from hashlib import sha256
from pathlib import Path
import re

root = Path(__file__).resolve().parents[1]
for extension in ('css', 'js'):
    asset = 'assets/site.' + extension
    version = sha256((root / asset).read_bytes()).hexdigest()[:12]
    for page in ('index.html', 'en/index.html', 'ru/index.html'):
        path = root / page
        html = path.read_text(encoding='utf-8')
        updated, count = re.subn(re.escape(asset) + r'(?:\?v=[a-f0-9]+)?(?=")', asset + '?v=' + version, html)
        if count != 1:
            raise ValueError(f'Expected one reference to {asset} in {page}')
        if updated != html:
            path.write_text(updated, encoding='utf-8')
