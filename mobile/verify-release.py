"""Check the web payload actually copied to each native project."""
from pathlib import Path
from hashlib import sha256
import re
root=Path(__file__).resolve().parent
for target in ['ios/App/App/public','android/app/src/main/assets/public']:
    folder=root/target
    for item in (root/'www').rglob('*'):
        if item.is_file():
            assert (folder/item.relative_to(root/'www')).read_bytes()==item.read_bytes(), item
    assert '0.2.3 Beta' in (folder/'release.js').read_text()
    assert 'const requested=false;' in (folder/'premium-sandbox.js').read_text()
    for asset in re.findall(r'(?:href|src)="\./([^"?]+\.(?:js|css))', (folder/'index.html').read_text()):
        assert (folder/asset).is_file(), asset
    print(target, 'matches 0.2.3 Beta')
    assert 'const web=false;' in (folder/'member-billing.js').read_text()
    for name in ('ai-choose','ai-jack','ai-jill'):
        assert (folder/'assets'/(name+'.webp')).stat().st_size>1000
