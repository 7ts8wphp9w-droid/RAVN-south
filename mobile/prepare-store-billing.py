"""Apply mobile-only compatibility changes after copying the 1.0.8 web snapshot."""
from pathlib import Path
import plistlib
from PIL import Image, ImageDraw
base=Path(__file__).resolve().parent
www=base/'www'
def replace(path,old,new,count=1):
    p=base/path
    b=p.read_bytes()
    if b.count(new.encode())==count and old.encode() not in b:
        return
    assert b.count(old.encode())==count, (path,b.count(old.encode()),count)
    p.write_bytes(b.replace(old.encode(),new.encode()))
# Apply the iOS UI, auth, billing and notification overlay, with strict assertions.
import subprocess, sys
subprocess.run([sys.executable,str(base/'ios-web-patches.py')],check=True)
replace('ios/App/App.xcodeproj/project.pbxproj','CURRENT_PROJECT_VERSION = 1;','CURRENT_PROJECT_VERSION = 16;',2)
replace('ios/App/App.xcodeproj/project.pbxproj','MARKETING_VERSION = 1.0;','MARKETING_VERSION = 1.0.8;',2)
p=base/'ios/App/App/Info.plist'
data=plistlib.loads(p.read_bytes())
data.update(NSCameraUsageDescription="Take photos or record videos to share in Repbook when you choose to use the camera.",NSMicrophoneUsageDescription="Record sound with videos you choose to share in Repbook.",NSPhotoLibraryUsageDescription="Choose your profile photo and the photos or videos you want to share in Repbook.")
# Build 16 changes only navigation CSS, retaining build 15's approved encryption classification.
data["ITSAppUsesNonExemptEncryption"] = False
p.write_bytes(plistlib.dumps(data,sort_keys=False))
icon=Image.open(base/'branding/approved-launcher.png').convert('RGB')
ios=base/'ios/App/App/Assets.xcassets'
icon.resize((1024,1024),Image.Resampling.LANCZOS).save(ios/'AppIcon.appiconset/AppIcon-512@2x.png')
# Dark launch screens with the original approved company artwork, centered with ample crop clearance.
logo=Image.open(www/'assets/ravn-angular-logo.png').convert('RGB')
for p in list((ios/'Splash.imageset').glob('*.png')):
    w,h=Image.open(p).size
    canvas=Image.new('RGB',(w,h),logo.getpixel((0,0)))
    max_width=int(min(w,h)*.45); height=round(max_width*logo.height/logo.width)
    mark=logo.resize((max_width,height),Image.Resampling.LANCZOS)
    canvas.paste(mark,((w-mark.width)//2,(h-mark.height)//2)); canvas.save(p,optimize=True)

# Separate iOS build: no Android project creation or upload.
app=base/'ios/App/App'
with (app/'AppDelegate.swift').open('a') as f:
    f.write('\n'+(base/'store-billing/RavnStoreBilling.swift').read_text())
    f.write('\n'+(base/'store-billing/RavnNotifications.swift').read_text())
story=app/'Base.lproj/Main.storyboard'
import re
s=story.read_text()
s,n=re.subn(r'customClass="CAPBridgeViewController"(?: customModule="Capacitor")?', 'customClass="RavnBillingViewController" customModule="App" customModuleProvider="target"',s)
assert n==1,s
story.write_text(s)
assert 'CURRENT_PROJECT_VERSION = 16;' in (base/'ios/App/App.xcodeproj/project.pbxproj').read_text()
