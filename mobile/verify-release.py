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
    assert (folder/'release.js').read_text().strip() == 'window.ravnRelease = "1.0.2";'
    assert 'rep-people-directory' in (folder/'vault-social.3ef5f6b6.js').read_text()
    assert 'repbook_presence_heartbeat' in (folder/'live-community.js').read_text()
    assert 'mask-composite: intersect' in (folder/'coach-gym.css').read_text()
    assert (folder/'assets/welcome-app-icon.svg').is_file()
    assert 'welcome-app-icon.svg' in (folder/'member-entrance.js').read_text()
    assert 'data-vs="logout"' in (folder/'vault-social.3ef5f6b6.js').read_text()
    assert 'const requested=false;' in (folder/'premium-sandbox.js').read_text()
    for asset in re.findall(r'(?:href|src)="\./([^"?]+\.(?:js|css))', (folder/'index.html').read_text()):
        assert (folder/asset).is_file(), asset
    print(target, 'matches 1.0.2')
    assert 'const web=false;' in (folder/'member-billing.js').read_text()
    for name in ('ai-choose','ai-jack','ai-jill'):
        assert (folder/'assets'/(name+'.webp')).stat().st_size>1000

assert 'versionCode 11' in (root/'android/app/build.gradle').read_text()
assert 'versionName "1.0.2"' in (root/'android/app/build.gradle').read_text()
project=(root/'ios/App/App.xcodeproj/project.pbxproj').read_text()
assert project.count('MARKETING_VERSION = 1.0.2;') == 2
assert project.count('CURRENT_PROJECT_VERSION = 11;') == 2
