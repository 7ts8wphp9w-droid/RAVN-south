"""Apply Android-only overlays to the staged immutable 1.0.8 website."""
from pathlib import Path
import shutil
base=Path(__file__).resolve().parent
www=base/'www'
def replace(path,old,new,count=1):
    p=www/path
    s=p.read_text()
    assert s.count(old)==count, (path, s.count(old),count)
    p.write_text(s.replace(old,new))

assert (www/'release.js').read_text().strip()=='window.ravnRelease = "1.0.8";'
# Email verification and password recovery happen on the existing secure website.
replace('member-entrance.js',"location.origin+'/'","'https://ravnsouth.com/'",3)
replace('vault-social.3ef5f6b6.js',"new URL('/',location.origin)","new URL('https://ravnsouth.com/')",2)
replace('member-safety.js',"location.origin+'/'+route","'https://ravnsouth.com/'+route")
replace('premium-sandbox.js',"const requested=new URLSearchParams(location.search).get('billing')==='sandbox';","const requested=false; // Never offer web/Stripe checkout in the Android package.")
replace('disclaimer.js',"The site currently does not provide live member messaging, verified identities, background checks or a staffed moderation service. A matching suggestion is not a safety assurance. Do not use demo messaging or contact forms to seek urgent help, and do not assume that anyone has received a message.","Wings Messenger provides private member messaging and group conversations. You can report a message or member and block members in Wings. Accounts are not verified identities and we do not perform background checks. Do not use messaging or contact forms to seek urgent help; they are not monitored for emergencies.")

# Google Play products only. Don't use coaching routes as a purchase fallback.
shutil.copyfile(base/'store-billing/member-billing.js',www/'member-billing.js')
replace('app.js','${monthlyPrice(amount)}</b> / month','${esc(memberBilling.displayPrice(id))}</b> / month')
replace('app.js','Save £1.99 a month compared with two individual plans.','Choose both coaches in one plan.')
replace('app.js','Prices are monthly in GBP. You won’t be charged for using the demos.','Store prices are displayed in your local currency when available. Repbook access is a separate one-time purchase, never a monthly subscription. Existing access is retained.')
replace('app.js','${sandbox?"":memberBilling.buy(id,title,amount)} ${limit===30?`<a href="#/coach/${id}">Open ${title} →</a>`:\'\'}','${memberBilling.buy(id,title,amount)}')
# Use an actual visible target instead of a transparent image hotspot.
replace('app.js','<a href="#/ai-coaching" aria-label="Back to coaches"></a>','<a class="android-coach-back" href="#/ai-coaching" aria-label="Back to coaches"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg></a>')
replace('navigation.js','main.tabIndex = -1;\n    main.focus({preventScroll: true});','if (main) { main.tabIndex = -1; main.focus({preventScroll: true}); }\n    window.dispatchEvent(new Event("ravn:route"));')

# Prevent concurrent auth initialisation on password response + token refresh.
# Keep the same Supabase project, auth storage and account IDs.
replace('member-entrance.js',"let awaitingConfirmation=null;","let awaitingConfirmation=null, pendingUser=null, preserveLocal=false;")
replace('member-entrance.js',"    const ticket=++generation;\n    account=null;","    if(user && pendingUser===user.id && !awaitingConfirmation)return;\n    const ticket=++generation;\n    pendingUser=user?.id||null;preserveLocal=false;\n    account=null;")
replace('member-entrance.js',"        awaitingConfirmation=user;","        pendingUser=null;\n        awaitingConfirmation=user;")
replace('member-entrance.js',"        s={...structuredClone(defaults),...JSON.parse(localStorage.getItem('ravn-member-'+user.id)||'{}'),joined:true,tier:'Free'};","""        let cached={};
        try{
          const parsed=JSON.parse(localStorage.getItem('ravn-member-'+user.id)||'{}');
          if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error('Invalid local member cache');
          cached=parsed;
        }catch{preserveLocal=true;} // Never overwrite an unreadable cache.
        s={...structuredClone(defaults),...cached,joined:true,tier:'Free'};""")
replace('member-entrance.js',"    }catch(e){if(ticket===generation)issue=e.message}\n    if(ticket===generation){render();","    }catch(e){if(ticket===generation)issue=user?'Signed-in account could not load its member data. Check your connection and try again.':(e.message||'Unable to open Ravnsouth.')}\n    if(ticket===generation){pendingUser=null;render();")
replace('member-entrance.js',"save=()=>{if(account)localStorage.setItem('ravn-member-'+account.id,JSON.stringify(s))};","save=()=>{if(account&&!preserveLocal){try{localStorage.setItem('ravn-member-'+account.id,JSON.stringify(s))}catch{/* Never block login on local storage. */}}};")
replace('member-entrance.js',"        showVerification(credentials.email,'Registration submitted. Check your email to continue.',resendCooldown);\n      }","        showVerification(credentials.email,'Registration submitted. Check your email to continue.',resendCooldown);\n      }else if(data?.session?.user){void session(data.session.user);}")
replace('member-entrance.js',"Open the confirmation link in your inbox to finish joining Ravnsouth. Check spam or junk if you can't find it.","Open the confirmation link in your inbox in your browser to finish joining Ravnsouth, then return to this app and log in. Check spam or junk if you can't find it.")
replace('member-entrance.js',"If your email is registered, check your inbox for a password reset link.","If your email is registered, open the reset link in your browser, set a new password, then return to the app and log in.")
# Owner overview and daily badge are supplementary, not authentication requirements.
replace('live-community.js',"const overview=await result(client.rpc('ravn_owner_overview'));","const overview=await result(client.rpc('ravn_owner_overview')).catch(()=>null);")
replace('live-community.js',"const receipt=await result(client.rpc('arena_claim_login_badge'));","const receipt=await result(client.rpc('arena_claim_login_badge')).catch(()=>null);")

# Add general notification preferences to account settings and reuse the bell controls.
replace('app.js',"""+' <button class="btn-outline" data-logout>Log out</button>') + `<div style="margin:28px""","""+' <button class="btn-outline" data-logout>Log out</button>') + androidNotifications.panel() + `<div style="margin:28px""")
replace('vault-social.3ef5f6b6.js',"try{return window.Notification?.permission==='granted'&&localStorage.getItem(deviceKey())==='on'}catch{return false}","return window.androidNotifications.enabled();")
replace('vault-social.3ef5f6b6.js',"function deviceControls(dialog){","function browserDeviceControls(dialog){")
replace('vault-social.3ef5f6b6.js'," deviceControls(alertsDialog);"," window.androidNotifications.mount(alertsDialog);")
replace('vault-social.3ef5f6b6.js',"""  const worker=await navigator.serviceWorker.getRegistration();
  if(!document.hidden)repbookSounds.bell();
  if(worker?.active&&key===deviceKey()&&enabled())await worker.showNotification('Repbook',{body:'You have new activity. Tap the bell to see it.',tag:'repbook-activity'});""","""  if(!document.hidden)repbookSounds.bell();
  if(key===deviceKey()&&enabled())await window.androidNotifications.alert();""")
# Direct access from the profile and the bell, not just the website footer.
replace('vault-social.3ef5f6b6.js',"profileProgress()+ownerPanel()+'<button", 'profileProgress()+ownerPanel()+\'<a class="btn-outline" href="#/settings">Account settings</a> <button')
replace('vault-social.3ef5f6b6.js','<h2>Notifications</h2><p role="status" data-device-status>', '<h2>Notifications</h2><a class="btn-outline" href="#/settings">Notification settings</a><p role="status" data-device-status>')
# Remove browser-only device controls in the native bundle.
p=www/'vault-social.3ef5f6b6.js'
s=p.read_text(); start=s.index('function browserDeviceControls(dialog){'); end=s.index('async function notifyActivity(',start)
p.write_text(s[:start]+s[end:])
# Native safe-area styling is loaded after the web styles. Use a real 44px coach target.
replace('index.html','width=device-width,initial-scale=1','width=device-width,initial-scale=1,viewport-fit=cover')
replace('index.html','<script defer src="./app.js?v=1.0.6"></script>','<script defer src="./android-notifications.js"></script><script defer src="./app.js?v=1.0.6"></script>')
replace('index.html','</head>','<link rel="stylesheet" href="./android-safe-area.css"></head>')
for file in ('android-notifications.js','android-safe-area.css'):
    shutil.copyfile(base/'store-billing'/file,www/file)
assert "hasOwnerDirectory()" in (www/'vault-social.3ef5f6b6.js').read_text()
assert 'home-journal-cta' in (www/'app.js').read_text()
print("Applied 1.0.8 Android-only fixes; no database migration, iOS changes or deployment")

# Android-only pull to refresh. The explicit refresh path reads existing data,
# never reinitialises auth, claims honours, submits a form or buys anything.
replace('live-community.js','async function snapshot(){','async function snapshot({claimHonours=true}={}){')
replace('live-community.js',"result(client.rpc('claim_my_hidden_honours')).catch(()=>null)","claimHonours?result(client.rpc('claim_my_hidden_honours')).catch(()=>null):Promise.resolve(null)")
replace('vault-social.3ef5f6b6.js','window.loadCommunity=async()=>{\n const version=++feedVersion,me=community.identity(),live=await community.snapshot();','window.loadCommunity=async({readOnly=false}={})=>{\n const version=++feedVersion,me=community.identity(),live=await community.snapshot({claimHonours:!readOnly});')
replace('vault-social.3ef5f6b6.js','if(version!==feedVersion||community.identity()!==me)return;','if(version!==feedVersion||community.identity()!==me)return false;')
replace('vault-social.3ef5f6b6.js',' celebrations.update(me,arenaTrophyData(),live.daily);',' if(!readOnly)celebrations.update(me,arenaTrophyData(),live.daily);\n return true;')
replace('repbook-messenger.js','window.repbookMessenger={layout,mount,navLink,sync(){','''// Manual pull reads messages without sending them, changing read receipts,
 // replacing the composer, or restarting the signed-in session.
 async function refreshForPull(safe){
   if(!me||busy||loading||!root()||!safe())return false;
   const generation=epoch,chat=selected,host=root(),ticket=activeLoad;
   const next=await rpc('list');
   if(generation!==epoch||activeLoad!==ticket||loading||busy||root()!==host||selected!==chat||!safe())return false;
   if(chat&&!next?.chats?.some(c=>c.id===chat))return false;
   const recent=chat?await rpc('history',{chat}):null;
   if(generation!==epoch||activeLoad!==ticket||loading||busy||root()!==host||selected!==chat||!safe())return false;
   inbox=next||{chats:[],invites:[]};
   if(chat&&Array.isArray(recent)){messages=recent;more=recent.length===50;}
   badge();paintList();paintThread();return true;
 }
 window.repbookMessenger={layout,mount,navLink,refreshForPull,sync(){''')
replace('index.html','<script defer src="./navigation.js?v=pointer-focus1"></script>','<script defer src="./navigation.js?v=pointer-focus1"></script><script defer src="./android-pull-refresh.js"></script>')
shutil.copyfile(base/'store-billing'/'android-pull-refresh.js',www/'android-pull-refresh.js')

# Android-only community safety policy approved by Ravnsouth's owner.
# This is rule disclosure, posting attestation and an email reporting channel,
# NOT automated detection, staffed moderation, or server-side blocking.
replace("app.js","Only upload media you have permission to share. Respect other members and their privacy.","Only upload media you have permission to share. Respect other members and their privacy. Public nudity and graphic real-world violence are prohibited in posts, stories, reels, profiles, comments and Arena entries. Report prohibited content or a member using the safety controls. Ravnsouth may remove prohibited content and restrict or suspend accounts.")
replace("disclaimer.js","do not share material without the necessary permission or post harmful or unlawful content.","do not share material without the necessary permission or post harmful or unlawful content. Public nudity and graphic real-world violence are prohibited on Repbook and Arena, including posts, stories, reels, profiles and comments.")
replace("vault-social.3ef5f6b6.js","    <p id=\"vs-error\" role=\"alert\"></p>","    <p id=\"vs-error\" role=\"alert\"></p>\n    <label class=\"mini\" style=\"display:flex;align-items:flex-start;gap:.6rem\"><input type=\"checkbox\" name=\"communityRules\" required> I confirm this public update contains no nudity or graphic real-world violence and follows the <a href=\"#/terms\" target=\"_blank\" rel=\"noopener\">community rules</a>.</label>")
replace("vault-social.3ef5f6b6.js","   if(uploadChecking || (form.querySelector('#vs-upload').files.length&&!pending))","   if(!form.elements.communityRules?.checked)throw Error('Confirm the community rules before posting.');\n   if(uploadChecking || (form.querySelector('#vs-upload').files.length&&!pending))")
replace("member-safety.js","Report possible under-16 account by email","Report content or a member by email")
replace("member-safety.js","Private report: possible under-16 account","Private report: member or content safety")
replace("member-safety.js","What raised your concern? Please include only the details needed for review.","What is your concern (age, public nudity, graphic violence, harassment or other rule violation)? Please include only the details needed for review.")
replace("member-safety.js","Concerned someone may be under 16? Email the member’s profile link or name and a brief reason. We review reports privately.","Report an under-16 account, public nudity, graphic real-world violence, harassment or another community-rule violation. Email the member’s profile link or name, post reference if known, and a brief reason. Reports are handled privately.")
replace("member-safety.js","Report an age concern by email","Report content or a member by email")
replace("member-safety.js","Review reports in info@ravnsouth.com. Open the reported profile and check the stated evidence.","Review reports in info@ravnsouth.com. Public nudity and graphic real-world violence are prohibited. Review the reported content and profile, record the report privately, remove violating content and restrict accounts as appropriate. Review credible age concerns separately.")
