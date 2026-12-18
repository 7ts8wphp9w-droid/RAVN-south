"""Stage the exact website release in this native project from its immutable Git commit."""
import subprocess, pathlib, re, shutil
base=pathlib.Path(__file__).resolve().parent
repo=base.parent
release="93dd868fd3fa63cc03ef62595735cf09369990e8"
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
assert count==144, count
assert '0.2.1 Beta' in (web/'release.js').read_text()
print(f'Staged {count} web assets from {release}')
