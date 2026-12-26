/* Regression on the staged 1.0.8 UI. Every backend and Google Play call is mocked. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../www');
const mock=String.raw`
(()=>{
let account=null; const listeners=[];
const user={id:'12345678-1234-4123-8123-123456789abc',user_metadata:{age_16_plus_declared:true,display_name:'Regression Member'}};
const profile={id:user.id,display_name:'Regression Member',discoverable:true};
window.testCalls={purchase:[],restore:0,profileWrites:0,auth:0,settings:0,permission:0,prepare:0,statusReads:0,snapshotReads:0,hiddenClaims:0,loginClaims:0,signOut:0};
window.testFlags={ready:true,permission:'prompt',nativeManaged:false,payment:'cancelled',callback:true};
const ok=data=>({data,error:null});
const session=()=>account?{user:account,access_token:'fake-test-session-token'}:null;
const emit=(event)=>listeners.forEach(f=>f(event,session()));
const query=table=>{
 if(table==='vault_posts')testCalls.snapshotReads++;
 const q={select(){return q},eq(){return q},limit(){return q},order(){return q},not(){return q},range(){return q},gte(){return q},lte(){return q},lt(){return q},gt(){return q},
 maybeSingle(){return Promise.resolve(ok(table==='vault_profiles'?profile:null))},
 upsert(){testCalls.profileWrites++;return q},update(){testCalls.profileWrites++;return q},delete(){testCalls.profileWrites++;return q},
 then(resolve,reject){return Promise.resolve(ok(table==='vault_profiles'?[profile]:[])).then(resolve,reject)}};
 return q;
};
const held={tier:'',ends:0,ready:true,managed:false};
window.supabase={createClient(){return {
 storage:{from(){return {createSignedUrl:async()=>ok({signedUrl:''})}}},
 from:query,
 rpc:async (name)=>{
  if(name==='ravn_owner_overview'){testCalls.prepare++;return {data:null,error:{message:'optional overview unavailable'}}}
  if(name==='arena_claim_login_badge'){testCalls.loginClaims++;return {data:null,error:{message:'optional award service unavailable'}}}
  if(name==='claim_my_hidden_honours'){testCalls.hiddenClaims++;return ok([])}
  if(name==='repbook_messenger')return ok({chats:[],invites:[]});
  return ok([]);
 },
 functions:{invoke:async (name,opts)=>{if(name!=='member-billing'||opts.body.action!=='status')throw Error('Unexpected backend call');testCalls.statusReads++;if(testFlags.pullError)return {data:null,error:{message:'Mock connection failure'}};return ok(held)}},
 auth:{
  onAuthStateChange(cb){listeners.push(cb);setTimeout(()=>cb('INITIAL_SESSION',session()),0);return {data:{subscription:{unsubscribe(){}}}}},
  getSession:async()=>ok({session:session()}),
  signInWithPassword:async({email,password})=>{testCalls.auth++;if(email!=='mock@example.test'||password!=='Test-only-1234')return {error:{message:'Invalid credentials'}};account=user;if(testFlags.callback){emit('SIGNED_IN');emit('TOKEN_REFRESHED')}return ok({session:session(),user})},
  signOut:async()=>{testCalls.signOut++;account=null;emit('SIGNED_OUT');return ok(null)}
 },
 channel(){let chan={on(){return chan},subscribe(){return chan}};return chan},removeChannel(){},
}}};
const ids=['jack','jill','both','programmes','premium'],prices=['£4.99','£4.99','£7.99','£9.99','£19.99'];
window.Capacitor={Plugins:{
 RavnStoreBilling:{
  catalogue:async()=>({purchasesEnabled:testFlags.ready,environment:'sandbox',products:ids.map((id,i)=>({id:'com.ravnsouth.'+id+'.monthly',localizedPrice:prices[i]}))}),
  status:async(v)=>{if(v.environment!=='sandbox')throw Error('Wrong Play environment');return {ready:testFlags.ready,managed:testFlags.nativeManaged}},
  purchase:async(v)=>{if(v.environment!=='sandbox')throw Error('Wrong Play environment');testCalls.purchase.push(v.productId);if(!testFlags.ready)throw Error('blocked');return {status:testFlags.payment,environment:'sandbox'}},
  restore:async(v)=>{if(v.environment!=='sandbox')throw Error('Wrong Play environment');testCalls.restore++;testFlags.nativeManaged=true;return {verifiedCount:1}},
  manage:async()=>{}
 },
 RavnNotifications:{
  status:async()=>({permission:testFlags.permission}),
  requestPermission:async()=>{testCalls.permission++;testFlags.permission='granted';return {permission:'granted'}},
  openSettings:async()=>{testCalls.settings++},alert:async()=>{}
 }
}};
})();
`;
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname;
 if(p==='/mock.js'){res.writeHead(200,{'Content-Type':'application/javascript'});return res.end(mock)}
 const target=path.resolve(root,'.'+(p==='/'?'/index.html':p));
 if(!target.startsWith(root+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile()){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream'});
 if(p==='/'||p==='/index.html'){
   // Replace only the Supabase dependency in the test harness, never in the app.
   return res.end(fs.readFileSync(target,'utf8').replace(/<script defer src="\.\/vendor\/supabase-[^"]+"[^>]*><\/script>/,'<script defer src="/mock.js"></script>'));
 }
 fs.createReadStream(target).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3});
  page.setDefaultTimeout(10000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
  await page.goto(origin+'/#/login');
  await page.locator('#gateway-form').waitFor();
  await page.evaluate(()=>{localStorage.setItem('ravn-member-12345678-1234-4123-8123-123456789abc',JSON.stringify({goals:['Preserve this test goal']}));document.documentElement.style.setProperty('--safe-area-inset-top','59px');document.documentElement.style.setProperty('--safe-area-inset-bottom','34px')});
  await page.locator('input[name=email]').fill('mock@example.test');
  await page.locator('input[name=password]').fill('Test-only-1234');
  await page.locator('#gateway-form button.gate-primary').click();
  await page.waitForFunction(()=>s.joined===true&&!document.body.classList.contains('gateway-active'));
  assert.equal(await page.evaluate(()=>testCalls.auth),1);
  assert.equal(await page.evaluate(()=>testCalls.prepare),1,'duplicate auth events must not initialise twice');
  assert.equal(await page.evaluate(()=>testCalls.profileWrites),0,'existing profile must not be overwritten');
  assert.deepEqual(await page.evaluate(()=>s.goals),['Preserve this test goal']);
  // Real-device report from build 15: the relative header was offset twice,
  // leaving the page-back circle behind the banner. Verify geometry AND hit
  // testing before clicking; a Playwright click alone might scroll it into view.
  async function assertSharedBack(route, insets){
    await page.evaluate(({top,bottom,left,right,route})=>{
      for(const [edge,value] of Object.entries({top,bottom,left,right})){
        document.documentElement.style.setProperty('--safe-area-inset-'+edge,value+'px');
      }
      navto('/home');
      navto(route);
    },{...insets,route});
    const back=page.locator('main.page > .page-return > [data-site-back]');
    await back.waitFor({state:'visible'});
    await page.evaluate(()=>window.scrollTo(0,0));
    const geometry=await back.evaluate((el,top)=>{
      const h=document.querySelector('#app > .topbar');
      const a=el.getBoundingClientRect(),b=h.getBoundingClientRect();
      const hit=(x,y)=>{const e=document.elementFromPoint(x,y);return !!e&&el.contains(e)};
      return {headerTop:b.top,headerBottom:b.bottom,backTop:a.top,backBottom:a.bottom,
        width:a.width,height:a.height,left:a.left,right:a.right,
        hitCenter:hit(a.x+a.width/2,a.y+a.height/2),
        hitUpper:hit(a.x+a.width/2,a.y+6),hitLower:hit(a.x+a.width/2,a.bottom-6),
        viewportWidth:innerWidth,viewportHeight:innerHeight,expectedTop:top};
    },insets.top);
    assert.ok(Math.abs(geometry.headerTop-insets.top)<=1,route+' header must start at the safe-area boundary exactly once: '+JSON.stringify(geometry));
    assert.ok(geometry.backTop>=geometry.headerBottom-1,route+' back button overlaps header: '+JSON.stringify(geometry));
    assert.ok(geometry.width>=44&&geometry.height>=44,route+' back target too small');
    assert.ok(geometry.left>=insets.left-1&&geometry.right<=geometry.viewportWidth-insets.right+1&&geometry.backBottom<=geometry.viewportHeight-insets.bottom+1,route+' back control outside safe area');
    assert.ok(geometry.hitCenter&&geometry.hitUpper&&geometry.hitLower,route+' back target occluded: '+JSON.stringify(geometry));
    await back.click();
    await page.waitForURL('**/#/home');
  }
  const portraitRoutes=['/nutrition','/ai-coaching','/fitness-programmes','/membership','/journal','/settings','/mentality','/nutrition/snacks','/nutrition/shopping','/nutrition/rotation','/nutrition/plan/pescatarian/bulking/1'];
  for(const [width,height,top,bottom,left,right] of [[320,568,20,0,0,0],[390,844,59,34,0,0],[430,932,62,34,0,0],[844,390,0,21,47,47],[834,1194,24,20,0,0]]){
    await page.setViewportSize({width,height});
    for(const route of portraitRoutes)await assertSharedBack(route,{top,bottom,left,right});
  }
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>{for(const [edge,value] of Object.entries({top:59,bottom:34,left:0,right:0}))document.documentElement.style.setProperty('--safe-area-inset-'+edge,value+'px')});
  console.log('PASS: shared banner and back hit targets on nutrition, AI coaching and other pages at five Android phone/tablet layouts, including landscape.');
  // Visit home and click the latest Journal CTA, then visit coach pages.
  await page.evaluate(()=>navto('/home'));
  await page.locator('a.home-journal-cta').click();
  assert.match(page.url(),/#\/journal$/);
  await page.evaluate(()=>navto('/ai-coaching'));
  for(const who of ['jack','jill']){
    await page.locator('.gym-buttons a[href="#/coach/'+who+'"]').click();
    const back=page.getByRole('link',{name:'Back to coaches'});
    const rect=await back.boundingBox();assert.ok(rect.width>=44&&rect.height>=44&&rect.y>=59);
    await back.click();assert.match(page.url(),/#\/ai-coaching$/);
  }
  // A real SPA pushState transition must refresh catalogue (not a hashchange-only test).
  await page.evaluate(()=>navto('/membership'));
  await page.waitForFunction(()=>[...document.querySelectorAll('[data-member-payment=purchase]')].length===5 && [...document.querySelectorAll('[data-member-payment=purchase]')].every(b=>!b.disabled));
  assert.equal(await page.locator('.rs-options a[href^="#/coach/"]').count(),0);
  assert.equal(await page.locator('[data-plan=premium]').textContent(),'Test subscription · £19.99 / month');
  for(const plan of ['jack','jill','both','programmes','premium']){
    await page.locator('[data-member-payment=purchase][data-plan='+plan+']').click();
    await page.waitForFunction(p=>testCalls.purchase.includes('com.ravnsouth.'+p+'.monthly'),plan);
    await page.waitForFunction(()=>[...document.querySelectorAll('[data-member-payment=purchase]')].every(b=>!b.disabled));
    assert.match(page.url(),/#\/membership$/);
  }
  assert.deepEqual(await page.evaluate(()=>testCalls.purchase),['jack','jill','both','programmes','premium'].map(p=>'com.ravnsouth.'+p+'.monthly'));
  await page.evaluate(()=>{testFlags.payment='pending'});
  await page.locator('[data-member-payment=purchase][data-plan=premium]').click();
  await page.waitForFunction(()=>document.querySelector('[role=status]')?.textContent.includes('awaiting confirmation'));
  assert.equal(await page.locator('[data-member-payment=purchase]:disabled').count(),5);
  await page.locator('[data-member-payment=restore]').click();
  await page.waitForFunction(()=>testCalls.restore===1&&document.querySelector('[role=status]')?.textContent.includes('restored'));
  assert.equal(await page.locator('[data-member-payment=purchase]:disabled').count(),5);
  await page.evaluate(()=>{testFlags.ready=false;testFlags.nativeManaged=false;});
  await page.locator('[data-member-payment=status]').click();
  await page.waitForFunction(()=>document.querySelector('[data-member-payment=restore]').disabled);
  assert.equal(await page.locator('[data-member-payment=purchase]:disabled').count(),5);
  // General notification controls: permission, preference, denial, system settings.
  await page.evaluate(()=>navto('/settings'));
  await page.locator('[data-device-toggle]').click();
  await page.waitForFunction(()=>document.querySelector('[data-device-toggle]').textContent==='Turn off device alerts');
  assert.equal(await page.evaluate(()=>testCalls.permission),1);
  await page.locator('[data-device-toggle]').click();
  await page.waitForFunction(()=>document.querySelector('[data-device-toggle]').textContent==='Allow device alerts');
  await page.evaluate(async()=>{testFlags.permission='denied';await androidNotifications.refresh()});
  assert.equal(await page.locator('[data-device-toggle]').isDisabled(),true);
  await page.locator('[data-android-notification-settings]').click();
  await page.waitForFunction(()=>testCalls.settings===1);
  assert.match(await page.locator('main').innerText(),/1\.0\.8/);
  const header=await page.locator('.topbar').boundingBox();assert.ok(header.y>=59);
  for(const width of [320,390,430,834]){
    await page.setViewportSize({width,height:844});
    await page.evaluate(()=>navto('/home'));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow at '+width);
  }
  // A real Android-only gesture refreshes existing data without a WebView reload,
  // reauthentication, award claims, purchase/restore or draft deletion.
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>{navto('/home');window.scrollTo(0,0);window.refreshMarker='still-open'});
  // Use TouchEvent objects so the app's real touchstart/move/end handlers run.
  async function pull(dx=0,dy=100,steps=3){
    await page.evaluate(({dx,dy,steps})=>{
      const target=document.querySelector('main');
      const x=170,y=190;
      function fire(type,x,y,end=false){
        const touch=new Touch({identifier:7,target,clientX:x,clientY:y,pageX:x,pageY:y});
        target.dispatchEvent(new TouchEvent(type,{bubbles:true,cancelable:true,touches:end?[]:[touch],targetTouches:end?[]:[touch],changedTouches:[touch]}));
      }
      fire('touchstart',x,y);
      for(let i=1;i<=steps;i++)fire('touchmove',x+dx*i/steps,y+dy*i/steps);
      fire('touchend',x+dx,y+dy,true);
    },{dx,dy,steps});
  }
  await page.waitForURL('**/#/home');
  await page.waitForTimeout(350);
  await page.evaluate(()=>window.scrollTo(0,0));
  const before=await page.evaluate(()=>structuredClone(testCalls));
  const sessionMarker=await page.evaluate(()=>s);
  await pull(105,20);await pull(0,30);
  assert.equal(await page.evaluate(()=>testCalls.snapshotReads),before.snapshotReads,'horizontal and short pulls must not refresh');
  await pull();
  await page.waitForFunction(()=>document.querySelector('.android-pull-indicator')?.dataset.state==='done');
  assert.equal(await page.evaluate(()=>testCalls.snapshotReads),before.snapshotReads+1,'one deliberate pull must fetch latest feed');
  assert.equal(await page.evaluate(()=>testCalls.statusReads),before.statusReads+1);
  assert.equal(await page.evaluate(()=>testCalls.loginClaims),before.loginClaims,'never re-claim login awards');
  assert.equal(await page.evaluate(()=>testCalls.hiddenClaims),before.hiddenClaims,'manual refresh must not claim honours');
  assert.deepEqual(await page.evaluate(()=>testCalls.purchase),before.purchase);
  assert.equal(await page.evaluate(()=>testCalls.restore),before.restore);
  assert.equal(await page.evaluate(()=>testCalls.signOut),before.signOut);
  assert.equal(await page.evaluate(()=>testCalls.profileWrites),before.profileWrites);
  assert.equal(await page.evaluate(()=>window.refreshMarker),'still-open','no document reload');
  assert.deepEqual(await page.evaluate(()=>s.goals),sessionMarker.goals);
  assert.match(page.url(),/#\/home$/);
  // Pulling while already scrolled, typing a draft, or offline must not
  // destroy any content or run the provider again.
  await page.evaluate(()=>window.scrollTo(0,200));
  await page.waitForFunction(()=>scrollY>2);
  await pull();
  assert.equal(await page.evaluate(()=>testCalls.snapshotReads),before.snapshotReads+1);
  await page.evaluate(()=>{navto('/goals');window.scrollTo(0,0)});
  await page.locator('#goalText').fill('Keep this unsaved draft');
  await page.locator('#goalText').blur();
  await page.evaluate(()=>window.scrollTo(0,0));
  const draftReads=await page.evaluate(()=>testCalls.snapshotReads);
  await pull();
  await page.waitForFunction(()=>document.querySelector('.android-pull-indicator')?.textContent.includes('Finish editing'));
  assert.equal(await page.locator('#goalText').inputValue(),'Keep this unsaved draft');
  assert.equal(await page.evaluate(()=>testCalls.snapshotReads),draftReads);
  await page.evaluate(()=>{navto('/ai-coaching');navto('/coach/jack')});
  // No full rerender of an open coach chat, even with an empty composer.
  await page.waitForFunction(()=>document.querySelector('#coachChat'));
  await page.evaluate(()=>{const node=document.createElement('div');node.id='test-coach-message';node.textContent='Keep this coaching conversation';document.querySelector('#coachChat').append(node)});
  // Allow the existing route-driven status load to settle before a deliberate pull.
  await page.waitForTimeout(250);
  await page.evaluate(()=>{if(!document.querySelector('#test-coach-message')){const node=document.createElement('div');node.id='test-coach-message';node.textContent='Keep this coaching conversation';document.querySelector('#coachChat').append(node)}});
  assert.equal(await page.evaluate(()=>window.ravnPullToRefresh.refresh()),true);
  assert.equal(await page.locator('#test-coach-message').textContent(),'Keep this coaching conversation');
  await page.evaluate(()=>navto('/home'));
  await page.waitForURL('**/#/home');
  await page.waitForTimeout(250);
  await page.evaluate(()=>{testFlags.pullError=true});
  assert.equal(await page.evaluate(()=>window.ravnPullToRefresh.refresh()),false);
  await page.evaluate(()=>{testFlags.pullError=false});
  assert.match(await page.locator('.android-pull-indicator').innerText(),/Could not refresh/);
  assert.equal(await page.evaluate(()=>testCalls.auth),1);
  assert.equal(await page.evaluate(()=>testCalls.prepare),1);
  assert.equal(await page.evaluate(()=>testCalls.profileWrites),0);
  console.log('PASS: Android pull-to-refresh gesture, one read-only reload, no auth replay, awards, purchases, restore or writes; scroll, horizontal swipe, small pull, drafts, coach chat and connection failure protected.');
  assert.equal(errors.length,0,errors.join('; '));
  console.log('PASS: mocked existing-member login + duplicate event, data preservation, Journal route, both coach back links, all five Google Play product mappings, Premium display, pending/restore/unavailable purchases, permission denial/toggle/settings, safe-area and responsive widths, web 1.0.8.');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exit(1)});
