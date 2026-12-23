"""Stage the exact website release in this native project from its immutable Git commit."""
import subprocess, pathlib, re, shutil
base=pathlib.Path(__file__).resolve().parent
repo=base.parent
release="b9487ba161ca8227d409ee8609513657f03cd5bb"
web=base/'www'
if web.exists(): shutil.rmtree(web)
web.mkdir()
paths=subprocess.check_output(['git','-C',str(repo),'ls-tree','-r','--name-only','-z',release]).decode().split('\0')
count=0
for name in paths:
    if not (name.startswith(('assets/','vendor/')) or ('/' not in name and re.search(r'\.(html|css|js|png|webmanifest|svg|ico)$',name))): continue
    dst=web/name
    dst.parent.mkdir(parents=True,exist_ok=True)
    dst.write_bytes(subprocess.check_output(['git','-C',str(repo),'show',f'{release}:{name}']))
    count+=1
assert count>=144, count
for name in ['member-billing.js','coach-gym.css','assets/ai-choose.webp','assets/ai-jack.webp','assets/ai-jill.webp','assets/jack-jill-gym.webp']:
    assert (web/name).is_file(),name
assert (web/'release.js').read_text().strip() == 'window.ravnRelease = "1.0.3";'
print(f'Staged {count} web assets from {release}')
assert "['/ai-coaching','Meet the Coaches']" in (web/'app.js').read_text()
assert 'grid-template-columns:repeat(2,minmax(0,1fr))' in (web/'repbook.1809c2f0.css').read_text()
assert 'radial-gradient(circle,#fff6ff' in (web/'repbook.1809c2f0.css').read_text()
