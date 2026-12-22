"""Apply mobile-only compatibility changes after copying the 1.0.2 web snapshot."""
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
replace('android/app/build.gradle','versionCode 1\n','versionCode 12\n')
replace('android/app/build.gradle','versionName "1.0"','versionName "1.0.2"')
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

# Native builds never open Stripe checkout. Catalogue pricing comes from the installed storefront.
replace('www/member-billing.js',"const web=['https://ravnsouth.com','https://www.ravnsouth.com'].includes(location.origin);","const web=false;")
p=www/'member-billing.js'
js=p.read_text()
js=js.replace("let state={},epoch=0,loading=false,notice='',busy=false;","let state={},epoch=0,loading=false,notice='',busy=false;\n let nativePrices={},catalogueChecked=false;\n async function nativeCatalogue(){if(catalogueChecked)return;catalogueChecked=true;try{const c=await window.Capacitor?.Plugins?.RavnStoreBilling?.catalogue();for(const p of c?.products||[]){const m=/^com\\.ravnsouth\\.(jack|jill|both|programmes|premium)\\.monthly$/.exec(p.id);if(m&&typeof p.localizedPrice==='string')nativePrices[m[1]]=p.localizedPrice;}if(path()==='/membership')render()}catch{catalogueChecked=false}}\n function displayPrice(plan){return nativePrices[plan]||'Store price unavailable'}")
js=js.replace("if(loading||premiumSandbox.enabled())return;","if(loading||premiumSandbox.enabled())return;\n   if(path()==='/membership')void nativeCatalogue();")
js=js.replace(":'Check your existing membership status.'",":'Store purchase activation is not yet available. You can refresh existing membership.'")
js=js.replace("return {reset,refresh,coach,programmes,panel,buy};","return {reset,refresh,coach,programmes,panel,buy,displayPrice};")
assert 'function displayPrice(plan)' in js and 'const web=false;' in js
p.write_text(js)
replace('www/app.js','${monthlyPrice(amount)}</b> / month','${esc(memberBilling.displayPrice(id))}</b> / month')
replace('www/app.js','Save £1.99 a month compared with two individual plans.','Choose both coaches in one plan.')
replace('www/app.js','Prices are monthly in GBP. You won’t be charged for using the demos.','Store prices are displayed in your local currency when available. Demos do not require payment.')

# Separate Android build: no iOS project creation or signing.
p=base/'android/app/build.gradle'
s=p.read_text()
assert s.count('dependencies {')==1
p.write_text(s.replace('dependencies {',"dependencies {\n    implementation 'com.android.billingclient:billing:8.0.0'"))
java=base/'android/app/src/main/java/com/ravnsouth/repbook'
(java/'RavnStoreBillingPlugin.java').write_bytes((base/'store-billing/RavnStoreBillingPlugin.java').read_bytes())
p=java/'MainActivity.java'
s=p.read_text()
assert 'extends BridgeActivity' in s
s=s.replace('extends BridgeActivity {','extends BridgeActivity {\n    @Override public void onCreate(android.os.Bundle savedInstanceState) {\n        registerPlugin(RavnStoreBillingPlugin.class);\n        super.onCreate(savedInstanceState);\n    }')
p.write_text(s)
assert 'versionCode 12' in (base/'android/app/build.gradle').read_text()
