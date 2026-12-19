"""Apply mobile-only compatibility changes after copying the 0.2.2 Beta web snapshot."""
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
# Public HTTPS routes are needed in email links generated from a native local origin.
replace('www/member-entrance.js',"location.origin+'/'","'https://ravnsouth.com/'",2)
replace('www/vault-social.3ef5f6b6.js',"new URL('/',location.origin)","new URL('https://ravnsouth.com/')",2)
replace('www/member-safety.js',"location.origin+'/'+route","'https://ravnsouth.com/'+route")
# Owner-only web payment tests do not belong in the store binary.
replace('www/premium-sandbox.js',"const requested=new URLSearchParams(location.search).get('billing')==='sandbox';","const requested=false; // Native test/review distribution: no external checkout.")
# Fix the outdated disclaimer about the newly launched Wings Messenger.
replace('www/disclaimer.js',"The site currently does not provide live member messaging, verified identities, background checks or a staffed moderation service. A matching suggestion is not a safety assurance. Do not use demo messaging or contact forms to seek urgent help, and do not assume that anyone has received a message.","Wings Messenger provides private member messaging and group conversations. You can report a message or member and block members in Wings. Accounts are not verified identities and we do not perform background checks. Do not use messaging or contact forms to seek urgent help; they are not monitored for emergencies.")
replace('android/app/build.gradle','versionCode 1','versionCode 5')
replace('android/app/build.gradle','versionName "1.0"','versionName "0.2.2"')
replace('android/app/build.gradle','compileSdk = rootProject.ext.compileSdkVersion','compileSdk = rootProject.ext.compileSdkVersion\n    buildToolsVersion "36.0.0"')
replace('android/app/src/main/AndroidManifest.xml','android:allowBackup="true"','android:allowBackup="false"')
replace('ios/App/App.xcodeproj/project.pbxproj','MARKETING_VERSION = 1.0;','MARKETING_VERSION = 0.2.2;',2)
replace('ios/App/App.xcodeproj/project.pbxproj','CURRENT_PROJECT_VERSION = 1;','CURRENT_PROJECT_VERSION = 5;',2)
p=base/'ios/App/App/Info.plist'
data=plistlib.loads(p.read_bytes())
data.update(NSCameraUsageDescription="Take photos or record videos to share in Repbook when you choose to use the camera.",NSMicrophoneUsageDescription="Record sound with videos you choose to share in Repbook.",NSPhotoLibraryUsageDescription="Choose your profile photo and the photos or videos you want to share in Repbook.")
p.write_bytes(plistlib.dumps(data,sort_keys=False))
# Preserve the approved previous native launcher artwork rather than invent a new one.
icon=Image.open(base/'branding/approved-launcher.png').convert('RGB')
bg=icon.getpixel((0,0))
res=base/'android/app/src/main/res'
for p in sorted(res.glob('mipmap-*/ic_launcher*.png')):
    original=Image.open(p); w,h=original.size
    if 'foreground' in p.name:
        foreground=Image.new('RGBA',(w,h),(*bg,0)); small=icon.resize((int(w*.68),int(h*.68)),Image.Resampling.LANCZOS)
        # Convert only the dark flat background to actual transparency in the adaptive icon.
        rgb=small.convert('RGBA')
        for y in range(rgb.height):
            for x in range(rgb.width):
                r,g,b,a=rgb.getpixel((x,y)); opacity=round(max(0,min(1,(max(r,g,b)-max(bg))/(255-max(bg))))*255)
                rgb.putpixel((x,y),(255,255,255,opacity))
        foreground.alpha_composite(rgb,((w-rgb.width)//2,(h-rgb.height)//2)); foreground.save(p)
    else: icon.resize((w,h),Image.Resampling.LANCZOS).save(p)
color='#%02X%02X%02X'%bg
p=res/'values/ic_launcher_background.xml'
p.write_text(p.read_text().replace('#FFFFFF',color))
ios=base/'ios/App/App/Assets.xcassets'
icon.resize((1024,1024),Image.Resampling.LANCZOS).save(ios/'AppIcon.appiconset/AppIcon-512@2x.png')
icon.resize((512,512),Image.Resampling.LANCZOS).save(base/'branding/play-store-icon-512.png')
# Dark launch screens with the original approved company artwork, centered with ample crop clearance.
logo=Image.open(www/'assets/ravn-angular-logo.png').convert('RGB')
for p in list(res.glob('drawable*/splash.png'))+list((ios/'Splash.imageset').glob('*.png')):
    w,h=Image.open(p).size
    canvas=Image.new('RGB',(w,h),logo.getpixel((0,0)))
    max_width=int(min(w,h)*.45); height=round(max_width*logo.height/logo.width)
    mark=logo.resize((max_width,height),Image.Resampling.LANCZOS)
    canvas.paste(mark,((w-mark.width)//2,(h-mark.height)//2)); canvas.save(p,optimize=True)

# Public Google sample application IDs for test builds. No active ad units.
import os, subprocess, re
android_id=os.getenv('RAVN_ADMOB_ANDROID_APP','ca-app-pub-3940256099942544~3347511713')
ios_id=os.getenv('RAVN_ADMOB_IOS_APP','ca-app-pub-3940256099942544~1458002511')
assert all(re.fullmatch(r'ca-app-pub-\d{16}~\d{10}',x) for x in (android_id,ios_id))
manifest=base/'android/app/src/main/AndroidManifest.xml'
manifest.write_text(manifest.read_text().replace('</application>',f'''<meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="{android_id}" />
        <meta-data android:name="com.google.android.gms.ads.DELAY_APP_MEASUREMENT_INIT" android:value="true" />
    </application>'''))
info=base/'ios/App/App/Info.plist'
contents=plistlib.loads(info.read_bytes())
contents.update(GADApplicationIdentifier=ios_id,GADDelayAppMeasurementInit=True)
info.write_bytes(plistlib.dumps(contents,sort_keys=False))
subprocess.run([str(base/'node_modules/.bin/esbuild'),str(base/'network-entry.js'),'--bundle','--minify','--outfile='+str(www/'network-native.js')],check=True)
html=www/'index.html'
html.write_text(html.read_text().replace('<script defer src="./advertising.js','<script defer src="./network-native.js"></script><script defer src="./advertising.js'))
