"""Apply mobile-only compatibility changes after copying the 1.0.3 web snapshot."""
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
replace('ios/App/App.xcodeproj/project.pbxproj','CURRENT_PROJECT_VERSION = 1;','CURRENT_PROJECT_VERSION = 13;',2)
replace('ios/App/App.xcodeproj/project.pbxproj','MARKETING_VERSION = 1.0;','MARKETING_VERSION = 1.0.3;',2)
p=base/'ios/App/App/Info.plist'
data=plistlib.loads(p.read_bytes())
data.update(NSCameraUsageDescription="Take photos or record videos to share in Repbook when you choose to use the camera.",NSMicrophoneUsageDescription="Record sound with videos you choose to share in Repbook.",NSPhotoLibraryUsageDescription="Choose your profile photo and the photos or videos you want to share in Repbook.")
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

# Native billing has no Stripe checkout or unverified entitlement grants.
(www/'member-billing.js').write_bytes((base/'store-billing/member-billing.js').read_bytes())
assert 'const web=false;' in (www/'member-billing.js').read_text()
replace('www/app.js','${monthlyPrice(amount)}</b> / month','${esc(memberBilling.displayPrice(id))}</b> / month')
replace('www/app.js','Save £1.99 a month compared with two individual plans.','Choose both coaches in one plan.')
replace('www/app.js','Prices are monthly in GBP. You won’t be charged for using the demos.','Store prices are displayed in your local currency when available. Demos do not require payment.')

# Separate iOS build: no Android project creation or upload.
app=base/'ios/App/App'
with (app/'AppDelegate.swift').open('a') as f:
    f.write('\n'+(base/'store-billing/RavnStoreBilling.swift').read_text())
story=app/'Base.lproj/Main.storyboard'
import re
s=story.read_text()
s,n=re.subn(r'customClass="CAPBridgeViewController"(?: customModule="Capacitor")?', 'customClass="RavnBillingViewController" customModule="App" customModuleProvider="target"',s)
assert n==1,s
story.write_text(s)
assert 'CURRENT_PROJECT_VERSION = 13;' in (base/'ios/App/App.xcodeproj/project.pbxproj').read_text()
