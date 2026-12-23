"""Apply mobile-only compatibility changes after copying the 1.0.4 web snapshot."""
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
replace('android/app/build.gradle','versionCode 1\n','versionCode 14\n')
replace('android/app/build.gradle','versionName "1.0"','versionName "1.0.4"')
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

# Native builds never open Stripe checkout; use the tested Google Play adapter.
(www/'member-billing.js').write_bytes((base/'store-billing/member-billing.js').read_bytes())
assert 'const web=false;' in (www/'member-billing.js').read_text()
assert 'store().purchase' in (www/'member-billing.js').read_text()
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
assert 'versionCode 14' in (base/'android/app/build.gradle').read_text()

# Android-only community safety policy approved by Ravnsouth's owner.
# This is rule disclosure, posting attestation and an email reporting channel,
# NOT automated detection, staffed moderation, or server-side blocking.
replace("www/app.js","Only upload media you have permission to share. Respect other members and their privacy.","Only upload media you have permission to share. Respect other members and their privacy. Public nudity and graphic real-world violence are prohibited in posts, stories, reels, profiles, comments and Arena entries. Report prohibited content or a member using the safety controls. Ravnsouth may remove prohibited content and restrict or suspend accounts.")
replace("www/disclaimer.js","do not share material without the necessary permission or post harmful or unlawful content.","do not share material without the necessary permission or post harmful or unlawful content. Public nudity and graphic real-world violence are prohibited on Repbook and Arena, including posts, stories, reels, profiles and comments.")
replace("www/vault-social.3ef5f6b6.js","    <p id=\"vs-error\" role=\"alert\"></p>","    <p id=\"vs-error\" role=\"alert\"></p>\n    <label class=\"mini\" style=\"display:flex;align-items:flex-start;gap:.6rem\"><input type=\"checkbox\" name=\"communityRules\" required> I confirm this public update contains no nudity or graphic real-world violence and follows the <a href=\"#/terms\" target=\"_blank\" rel=\"noopener\">community rules</a>.</label>")
replace("www/vault-social.3ef5f6b6.js","   if(uploadChecking || (form.querySelector('#vs-upload').files.length&&!pending))","   if(!form.elements.communityRules?.checked)throw Error('Confirm the community rules before posting.');\n   if(uploadChecking || (form.querySelector('#vs-upload').files.length&&!pending))")
replace("www/member-safety.js","Report possible under-16 account by email","Report content or a member by email")
replace("www/member-safety.js","Private report: possible under-16 account","Private report: member or content safety")
replace("www/member-safety.js","What raised your concern? Please include only the details needed for review.","What is your concern (age, public nudity, graphic violence, harassment or other rule violation)? Please include only the details needed for review.")
replace("www/member-safety.js","Concerned someone may be under 16? Email the member’s profile link or name and a brief reason. We review reports privately.","Report an under-16 account, public nudity, graphic real-world violence, harassment or another community-rule violation. Email the member’s profile link or name, post reference if known, and a brief reason. Reports are handled privately.")
replace("www/member-safety.js","Report an age concern by email","Report content or a member by email")
replace("www/member-safety.js","Review reports in info@ravnsouth.com. Open the reported profile and check the stated evidence.","Review reports in info@ravnsouth.com. Public nudity and graphic real-world violence are prohibited. Review the reported content and profile, record the report privately, remove violating content and restrict accounts as appropriate. Review credible age concerns separately.")
