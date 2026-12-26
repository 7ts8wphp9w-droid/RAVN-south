"""Apply mobile-only compatibility changes after copying the 1.0.8 web snapshot."""
from pathlib import Path
import subprocess, sys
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
# Shared website fixes are applied to the Android staging directory only.
subprocess.run([sys.executable,str(base/"android-web-patches.py")],check=True)
replace('android/app/build.gradle','versionCode 1\n','versionCode 15\n')
replace('android/app/build.gradle','versionName "1.0"','versionName "1.0.8"')
replace('android/app/build.gradle','compileSdk = rootProject.ext.compileSdkVersion','compileSdk = rootProject.ext.compileSdkVersion\n    buildToolsVersion "36.0.0"')
replace('android/app/src/main/AndroidManifest.xml','android:allowBackup="true"','android:allowBackup="false"')
# Preserve the approved previous native launcher artwork rather than invent a new one.
icon=Image.open(base/'branding/approved-launcher.png').convert('RGB')
bg=icon.getpixel((0,0))
res=base/'android/app/src/main/res'
for p in sorted(res.glob('mipmap-*/ic_launcher*.png')):
    original=Image.open(p); w,h=original.size
    if 'foreground' in p.name:
        foreground=Image.new('RGBA',(w,h),(*bg,0)); small=icon.resize((int(w*.68),int(h*.68)),Image.Resampling.LANCZOS)
        foreground.paste(small,((w-small.width)//2,(h-small.height)//2))
        foreground.save(p)
    else: icon.resize((w,h),Image.Resampling.LANCZOS).save(p)
color='#%02X%02X%02X'%bg
p=res/'values/ic_launcher_background.xml'
p.write_text(p.read_text().replace('#FFFFFF',color))
icon.resize((512,512),Image.Resampling.LANCZOS).save(base/'branding/play-store-icon-512.png')
# Dark launch screens with the original approved company artwork, centered with ample crop clearance.
logo=Image.open(www/'assets/ravn-angular-logo.png').convert('RGB')
for p in list(res.glob('drawable*/splash.png')):
    w,h=Image.open(p).size
    canvas=Image.new('RGB',(w,h),logo.getpixel((0,0)))
    max_width=int(min(w,h)*.45); height=round(max_width*logo.height/logo.width)
    mark=logo.resize((max_width,height),Image.Resampling.LANCZOS)
    canvas.paste(mark,((w-mark.width)//2,(h-mark.height)//2)); canvas.save(p,optimize=True)

# Separate Android build: no iOS project creation or signing.
p=base/'android/app/build.gradle'
s=p.read_text()
assert s.count('dependencies {')==1
p.write_text(s.replace('dependencies {',"dependencies {\n    implementation 'com.android.billingclient:billing:8.0.0'"))
java=base/'android/app/src/main/java/com/ravnsouth/repbook'
(java/'RavnStoreBillingPlugin.java').write_bytes((base/'store-billing/RavnStoreBillingPlugin.java').read_bytes())
(java/'RavnNotificationsPlugin.java').write_bytes((base/'store-billing/RavnNotificationsPlugin.java').read_bytes())
p=java/'MainActivity.java'
s=p.read_text()
assert 'extends BridgeActivity' in s
s=s.replace('extends BridgeActivity {','extends BridgeActivity {\n    @Override public void onCreate(android.os.Bundle savedInstanceState) {\n        registerPlugin(RavnStoreBillingPlugin.class);\n        registerPlugin(RavnNotificationsPlugin.class);\n        super.onCreate(savedInstanceState);\n    }')
p.write_text(s)
assert 'versionCode 15' in (base/'android/app/build.gradle').read_text()


# Local, opt-in device alerts on Android 13+, no Firebase or background push.
manifest=base/'android/app/src/main/AndroidManifest.xml'
s=manifest.read_text()
assert 'android.permission.POST_NOTIFICATIONS' not in s
assert s.count('</manifest>')==1
manifest.write_text(s.replace('</manifest>', '    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\n</manifest>'))
