"""Stage the exact website release in this native project from its immutable Git commit."""
import subprocess, pathlib, re, shutil
base=pathlib.Path(__file__).resolve().parent
repo=base.parent
release="21458e43997426481c0ffdbd8cd3439b9597c402"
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
assert count==146, count
assert '0.2.2 Beta' in (web/'release.js').read_text()
print(f'Staged {count} web assets from {release}')
