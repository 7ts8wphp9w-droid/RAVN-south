const memberBilling=(()=>{
 const web=false; // Google Play purchases must not open Stripe checkout.
 const store=()=>window.Capacitor?.Plugins?.RavnStoreBilling;
 let state={},native={},catalogue={},epoch=0,loading=false,notice='',busy=false;
 let nativePrices={};
 function reset(){epoch++;state={};native={};catalogue={};nativePrices={};loading=false;busy=false;notice=''}
 function active(){return state.ends*1000>Date.now()?state.tier:''}
 function coach(who){return state.ready&&[who,'both','premium'].includes(active())}
 function programmes(){return ['programmes','premium'].includes(active())}
 function displayPrice(plan){return nativePrices[plan]||'Store price unavailable'}
 async function credentials(){
   const accountId=community.identity();
   const {data,error}=await community.client.auth.getSession();
   if(error||data?.session?.user?.id!==accountId||!data.session.access_token)throw Error('Sign in');
   return {accountId,accessToken:data.session.access_token};
 }
 async function refresh(){
   if(loading||premiumSandbox.enabled())return;
   try{community.identity()}catch{return}
   const id=epoch;loading=true;
   try{
     const {data,error}=await community.client.functions.invoke('member-billing',{body:{action:'status'}});
     if(id!==epoch)return;
     if(error||!data)throw Error();
     state=data;
     if(path()==='/membership'&&store()){
       try{
         const c=await store().catalogue();if(id!==epoch)return;
         catalogue=c||{};nativePrices={};
         for(const p of catalogue.products||[]){const m=/^com\.ravnsouth\.(jack|jill|both|programmes|premium)\.monthly$/.exec(p.id);if(m&&typeof p.localizedPrice==='string')nativePrices[m[1]]=p.localizedPrice;}
         native=catalogue.purchasesEnabled===true?await store().status({...await credentials(),environment:catalogue.environment}):{};
       }catch{native={};catalogue={};nativePrices={}}
     }
     if(id!==epoch)return;
     loading=false;
     if((!document.querySelector('#coachChat')||!document.querySelector('#coachInput')?.value))render();
   }catch{if(id===epoch){state={};native={};notice='Unable to check membership. Please try again.';if(path()==='/membership')render()}}
   finally{if(id===epoch)loading=false}
 }
 function panel(){
   const selected=monthlyPlans.find(([key])=>key===active());
   const sandbox=catalogue.environment==='sandbox';
   const message=notice||(sandbox&&native.managed?'Sandbox subscription verified. This test does not activate production membership.':selected?selected[1].replace('&amp;','&')+' membership active.':native.managed?'Store subscription verified. Refresh membership to check access.':catalogue.purchasesEnabled&&native.ready?(sandbox?'License test mode — use an authorised Google Play license tester account.':'Plans renew monthly until cancelled in Google Play subscriptions.'):loading?'Checking Google Play subscriptions…':'Google Play purchase verification is not available. You can refresh existing membership.');
   return '<p role="status">'+esc(message)+'</p>'+((native.managed||state.provider==='google')?'<button class="btn" data-member-payment="manage">Manage Google Play subscription</button> ':'')+(catalogue.purchasesEnabled?'<button class="btn-soft" data-member-payment="restore">Restore Purchases</button> ':'')+'<button class="btn-soft" data-member-payment="status">Refresh membership</button>';
 }
 function buy(id,title,amount){
   const sandbox=catalogue.environment==='sandbox';
   return catalogue.purchasesEnabled===true&&native.ready===true&&!native.managed&&(sandbox||!state.managed)&&nativePrices[id]?'<button class="btn" data-member-payment="purchase" data-plan="'+id+'">'+(sandbox?'Test subscription':'Subscribe')+' · '+esc(nativePrices[id])+' / month</button>':'';
 }
 document.addEventListener('click',async e=>{
   const b=e.target.closest('[data-member-payment]');
   if(!b||busy||premiumSandbox.enabled())return;
   const action=b.dataset.memberPayment;
   if(action==='status')return refresh();
   if(action==='manage'&&store()){try{await store().manage();await refresh()}catch{notice='Unable to open Google Play subscription management.';render()}return}
   if(!store()||catalogue.purchasesEnabled!==true||!['purchase','restore'].includes(action))return;
   const id=epoch;busy=true;b.disabled=true;notice='';
   try{
     const auth=await credentials();if(id!==epoch)return;
     if(action==='restore'){
       const data=await store().restore({...auth,environment:catalogue.environment});if(id!==epoch)return;
       notice=data?.verifiedCount?'Google Play purchases restored.':'No confirmed store purchases for this account.';
     }else{
       const plan=b.dataset.plan;
       if(!monthlyPlans.some(p=>p[0]===plan)||!nativePrices[plan]||!native.ready||native.managed||(catalogue.environment!=='sandbox'&&state.managed))return;
       const result=await store().purchase({...auth,environment:catalogue.environment,productId:'com.ravnsouth.'+plan+'.monthly'});
       if(id!==epoch)return;
       notice=result?.status==='verified'?(result.environment==='sandbox'?'Sandbox payment verified, no production charge.':'Google Play payment verified. Refreshing your membership.'):result?.status==='pending'?'Payment awaiting confirmation. Do not purchase again; use Restore Purchases.':'Purchase cancelled.';
     }
   }catch{if(id===epoch)notice='The purchase is not confirmed. Do not buy again; use Restore Purchases to check.'}
   finally{if(id===epoch){busy=false;b.disabled=false;await refresh();if(path()==='/membership')render()}}
 });
 window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!busy)refresh()});
 window.addEventListener('hashchange',()=>{if(/^\/(membership|coach\/|fitness|nutrition)/.test(path()))refresh()});
 return {reset,refresh,coach,programmes,panel,buy,displayPrice};
})();
