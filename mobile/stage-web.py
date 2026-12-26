"""Stage the immutable approved website 1.0.8 snapshot for this Android-only branch."""
import subprocess, pathlib, re, shutil
base=pathlib.Path(__file__).resolve().parent
repo=base.parent
release="07b771f0f34c364fc4f8c75e5f86882325cc6984"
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
assert (web/'release.js').read_text().strip() == 'window.ravnRelease = "1.0.8";'
assert "release.js?v=1.0.8" in (web/'index.html').read_text()
assert 'class="btn home-journal-cta" href="#/journal"' in (web/'app.js').read_text()
assert 'id="verify-email-form"' in (web/'member-entrance.js').read_text()
assert 'grid-template-columns:repeat(2,minmax(0,1fr))' in (web/'repbook.1809c2f0.css').read_text()
print(f'Staged {count} web assets from {release} (1.0.8)')
