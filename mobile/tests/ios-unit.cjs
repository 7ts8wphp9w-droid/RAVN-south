/* Fast, offline tests; use no production network or real customer records. */
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'../www');
const code=name=>fs.readFileSync(path.join(root,name),'utf8');
const flush=()=>new Promise(r=>setImmediate(r));
const plans=['jack','jill','both','programmes','premium'];
async function billing(){
 let route='/home',status=true,payment='cancelled',managed=false,account='mock-account',sessionAccount=account;let calls=[],handlers={},events={};
 const store={
  catalogue:async()=>({environment:'sandbox',purchasesEnabled:status,products:plans.map(p=>({id:'com.ravnsouth.'+p+'.monthly',localizedPrice:p==='premium'?'£19.99':'£4.99'}))}),
  status:async()=>({ready:status,managed}),purchase:async p=>{calls.push(p.productId);return {status:payment,environment:'sandbox'}},
  restore:async()=>{calls.push('restore');managed=true;return {verifiedCount:1}}
 };
 const ctx=vm.createContext({window:{Capacitor:{Plugins:{RavnStoreBilling:store}},addEventListener:(k,h)=>events[k]=h},document:{addEventListener:(k,h)=>handlers[k]=h,querySelector:()=>null},community:{identity:()=>account,client:{auth:{getSession:async()=>({data:{session:{user:{id:sessionAccount},access_token:'mock'}}})},functions:{invoke:async()=>({data:{ready:true}})}}},premiumSandbox:{enabled:()=>false},path:()=>route,render(){},monthlyPlans:plans.map(p=>[p,p]),esc:String,console});
 vm.runInContext(code('member-billing.js'),ctx);
 const api=vm.runInContext('memberBilling',ctx);
 route='/membership';events['ravn:route']();await flush();await flush();
 assert.equal(api.displayPrice('premium'),'£19.99');
 const press=(action,plan)=>handlers.click({target:{closest:()=>({dataset:{memberPayment:action,plan},disabled:false})},preventDefault(){}});
 for(const p of plans){assert.doesNotMatch(api.buy(p),/disabled/);await press('purchase',p)}
 assert.deepEqual(calls,plans.map(x=>'com.ravnsouth.'+x+'.monthly'));
 payment='pending';await press('purchase','premium');
 for(const p of plans)assert.match(api.buy(p),/disabled/);
 await press('purchase','jack');assert.equal(calls.length,6);
 await press('restore');assert.equal(calls.at(-1),'restore');
 for(const p of plans)assert.match(api.buy(p),/disabled/);
 status=false;managed=false;await api.refresh();assert.match(api.buy('premium'),/disabled/);await press('purchase','premium');assert.equal(calls.length,7);
 status=true;await api.refresh();sessionAccount='different-account';await press('purchase','premium');assert.equal(calls.length,7);
 assert.doesNotMatch(code('app.js').match(/function membership\(\)[\s\S]*?\n}/)[0],/href="#\/coach\//);
 console.log('PASS: all 5 StoreKit plan IDs, Premium price presentation, SPA route event, pending/restore, fail-closed and mismatched member.');
}
async function auth(){
 for(const callback of [true,false]){
  let route='/login',handlers={},authEvent,prepareCount=0,saves=[],markup='',mockForm,storage='{"goals":["retain me"]}';
  const user={id:'test-member',user_metadata:{age_16_plus_declared:true}},ses={user};
  const button={disabled:false};const status={textContent:''};
  mockForm={id:'gateway-form',reportValidity:()=>true,querySelector:q=>q.includes('status')?status:button,elements:{email:{value:'mock@example.test'},password:{value:'Test1234'}}};
  const app={set innerHTML(v){markup=v}};
  const ctx=vm.createContext({location:{get hash(){return '#'+route},origin:'capacitor://localhost'},document:{getElementById:()=>app,body:{classList:{remove(){},add(){}}},querySelector:()=>null,addEventListener:(k,h)=>handlers[k]=h},
    path:()=>route,render(){},pageBack:()=>'',onJournal:()=>false,navto(p){route=p},esc:String,defaults:{goals:[],logs:[]},s:{},save(){},recoveryRedirect:false,
    localStorage:{getItem:()=>storage,setItem:(k,v)=>saves.push([k,JSON.parse(v)])},community:{clear(){},prepare:async()=>{prepareCount++;await flush()},recordReferralOpen:async()=>{},client:{auth:{onAuthStateChange(f){authEvent=f;f('INITIAL_SESSION',null)},signInWithPassword:async()=>{if(callback){authEvent('SIGNED_IN',ses);authEvent('TOKEN_REFRESHED',ses)}return {data:{session:ses}}}}}},
    window:{loadCommunity:async()=>{}},syncJournalProgress:async()=>{},memberBilling:{reset(){},refresh(){}},premiumSandbox:{reset(){},enabled:()=>false},setTimeout,clearTimeout,structuredClone,console});
  vm.runInContext(code('member-entrance.js'),ctx);
  await new Promise(r=>setTimeout(r,5));await handlers.submit({target:mockForm,preventDefault(){}});
  await new Promise(r=>setTimeout(r,15));
  assert.equal(prepareCount,1);assert.equal(route,'/repbook');assert.deepEqual(saves[0][1].goals,['retain me']);assert.equal(saves[0][0],'ravn-member-test-member');
 }
 assert.equal((code('member-entrance.js').match(/https:\/\/ravnsouth\.com\//g)||[]).length,3);
 assert.match(code('live-community.js'),/ravn_owner_overview'\)\)\.catch\(\(\)=>null\)/);
 console.log('PASS: existing login with/without callback, duplicate auth events, member cache preserved, all three secure web email redirects.');
}
async function notify(){
 let perm='prompt',key='member-a',storage=new Map(),handlers={},requests=0,settings=0;
 let button={};let status={};const node={querySelectorAll:q=>q==='[data-device-status]'?[status]:[button],addEventListener:(k,h)=>handlers[k]=h};
 const ctx=vm.createContext({document:node,window:{Capacitor:{Plugins:{RavnNotifications:{status:async()=>({permission:perm}),requestPermission:async()=>{requests++;perm='granted';return {permission:perm}},openSettings:async()=>{settings++}}}},addEventListener(){}},community:{identity:()=>key},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},esc:String});
 vm.runInContext(code('ios-notifications.js'),ctx);const api=ctx.window.iosNotifications;await flush();
 const toggle=()=>handlers.click({target:{closest:s=>s==='[data-device-toggle]'?{}:null},preventDefault(){}});
 assert.equal(api.enabled(),false);toggle();await flush();assert.equal(api.enabled(),true);assert.equal(requests,1);
 key='member-b';assert.equal(api.enabled(),false);key='member-a';toggle();await flush();assert.equal(api.enabled(),false);
 perm='denied';await api.refresh();assert.equal(button.disabled,true);
 assert.match(api.panel(),/background push notifications/);
 console.log('PASS: notification native permission, on/off, denied state, member-specific preference.');
}
(async()=>{await billing();await auth();await notify();
 assert.match(code('release.js'),/1\.0\.8/);
 assert.match(code('app.js'),/class="btn home-journal-cta" href="#\/journal"/);
 assert.match(code('app.js'),/class="ios-coach-back" href="#\/ai-coaching"/);
 assert.match(code('index.html'),/viewport-fit=cover/);
 assert.match(code('ios-safe-area.css'),/safe-area-inset-top/);
 console.log('PASS: exact 1.0.8 release, Journal CTA, coach back target, safe area declarations. Native/physical device visual checks remain required.');
})().catch(e=>{console.error(e);process.exit(1)});
