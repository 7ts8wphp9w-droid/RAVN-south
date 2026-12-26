const memberBilling=(()=>{
 const web=false; // Google Play purchases must not open Stripe checkout.
 const store=()=>window.Capacitor?.Plugins?.RavnStoreBilling;
 const plans=['jack','jill','both','programmes','premium'];
 const productId=plan=>plans.includes(plan)?'com.ravnsouth.'+plan+'.monthly':null;
 let state={},native={},catalogue={},epoch=0,loading=false,queued=false,notice='',busy=false,nativePrices={},pendingPlan=null;
 function reset(){epoch++;state={};native={};catalogue={};nativePrices={};loading=false;queued=false;busy=false;notice='';pendingPlan=null}
 function active(){return state.ends*1000>Date.now()?state.tier:''}
 function coach(who){return state.ready&&[who,'both','premium'].includes(active())}
 function programmes(){return ['programmes','premium'].includes(active())}
 function displayPrice(plan){return nativePrices[plan]||'Store price unavailable'}
 function mayPurchase(plan){return !!(productId(plan)&&nativePrices[plan]&&catalogue.purchasesEnabled===true&&native.ready===true&&!native.managed&&!busy&&!pendingPlan&&(catalogue.environment==='sandbox'||!state.managed))}
 async function credentials(){
   const accountId=community.identity();
   const {data,error}=await community.client.auth.getSession();
   if(error||data?.session?.user?.id!==accountId||!data.session.access_token)throw Error('Sign in');
   return {accountId,accessToken:data.session.access_token};
 }
 async function refresh({manual=false}={}){
   if(manual&&(busy||loading))return false;
   if(loading){queued=true;return}
   if(premiumSandbox.enabled())return false;
   try{community.identity()}catch{return false}
   const id=epoch;loading=true;queued=false;
   const onMembership=path()==='/membership';
   try{
     const {data,error}=await community.client.functions.invoke('member-billing',{body:{action:'status'}});
     if(id!==epoch)return;
     if(error||!data)throw Error();
     state=data;
     if(onMembership){
       // Never leave stale purchase readiness while the provider is rechecked.
       native={};catalogue={};nativePrices={};
       if(store()){
         try{
           const c=await store().catalogue();if(id!==epoch)return;
           catalogue=c||{};
           for(const p of catalogue.products||[]){
             const plan=plans.find(key=>productId(key)===p.id);
             if(plan&&typeof p.localizedPrice==='string')nativePrices[plan]=p.localizedPrice;
           }
           if(catalogue.purchasesEnabled===true){
             const auth=await credentials();if(id!==epoch)return;
             const result=await store().status({...auth,environment:catalogue.environment});if(id!==epoch)return;
             native=result||{};
             if(native.managed)pendingPlan=null;
           }
         }catch{if(id===epoch){native={};catalogue={};nativePrices={}}}
       }
     }
     if(!manual&&id===epoch&&(!document.querySelector('#coachChat')||!document.querySelector('#coachInput')?.value))render();
     return id===epoch;
   }catch{if(id===epoch){state={};native={};catalogue={};nativePrices={};notice='Unable to check membership. Please try again.';if(!manual&&path()==='/membership')render()}return false}
   finally{
     if(id===epoch){
       loading=false;
       if(!manual&&path()==='/membership')render();
       if(queued){queued=false;void refresh()}
     }
   }
 }
 function panel(){
   const selected=monthlyPlans.find(([key])=>key===active());
   const sandbox=catalogue.environment==='sandbox';
   const message=notice||(pendingPlan?'Payment confirmation is pending. Do not purchase again; use Restore Purchases.':sandbox&&native.managed?'Sandbox subscription verified. This test does not activate production membership.':selected?selected[1].replace('&amp;','&')+' membership active.':native.managed?'Store subscription verified. Refresh membership to check access.':catalogue.purchasesEnabled&&native.ready?(sandbox?'Google Play license testing — use an authorised tester.':'Plans renew monthly until cancelled in Google Play subscriptions.'):loading?'Checking Google Play subscriptions…':'Google Play purchasing is currently unavailable. Refresh to try again; you will not be charged.');
   return '<p role="status">'+esc(message)+'</p>'+((native.managed||state.provider==='google')?'<button type="button" class="btn" data-member-payment="manage">Manage Google Play subscription</button> ':'')+
   '<button type="button" class="btn-soft" data-member-payment="restore" '+(catalogue.purchasesEnabled===true&&!busy?'':'disabled')+'>Restore Purchases</button> <button type="button" class="btn-soft" data-member-payment="status" '+(busy?'disabled':'')+'>Refresh membership</button>';
 }
 function buy(id){
   const sandbox=catalogue.environment==='sandbox';
   const available=mayPurchase(id);
   return '<button type="button" class="btn" data-member-payment="purchase" data-plan="'+esc(id)+'" '+(available?'':'disabled aria-disabled="true"')+'>'+(available?(sandbox?'Test subscription':'Subscribe')+' · '+esc(nativePrices[id])+' / month':loading?'Checking Google Play…':'Subscription unavailable')+'</button>';
 }
 document.addEventListener('click',async e=>{
   const b=e.target.closest('[data-member-payment]');
   if(!b||b.disabled||busy||premiumSandbox.enabled())return;
   e.preventDefault();
   const action=b.dataset.memberPayment;
   if(action==='status'){notice='';return refresh()}
   if(action==='manage'&&store()){try{await store().manage();await refresh()}catch{notice='Unable to open Google Play subscription management.';render()}return}
   if(!store()||catalogue.purchasesEnabled!==true||!['purchase','restore'].includes(action))return;
   const plan=b.dataset.plan;
   if(action==='purchase'&&!mayPurchase(plan))return;
   const id=epoch;busy=true;b.disabled=true;notice='';
   try{
     const auth=await credentials();if(id!==epoch)return;
     if(action==='restore'){
       const data=await store().restore({...auth,environment:catalogue.environment});if(id!==epoch)return;
       if(data?.verifiedCount)pendingPlan=null;
       notice=data?.verifiedCount?'Google Play purchases restored.':'No confirmed store purchases for this account. If you have an outstanding payment, check Google Play purchase history before retrying.';
     }else{
       pendingPlan=plan;
       const result=await store().purchase({...auth,environment:catalogue.environment,productId:productId(plan)});
       if(id!==epoch)return;
       if(result?.status==='cancelled')pendingPlan=null;
       notice=result?.status==='verified'?(result.environment==='sandbox'?'Sandbox payment verified, no production charge.':'Google Play payment verified. Refreshing your membership.'):result?.status==='pending'?'Payment awaiting confirmation. Do not purchase again; use Restore Purchases.':result?.status==='cancelled'?'Purchase cancelled.':'Payment is not confirmed. Use Restore Purchases.';
     }
   }catch{if(id===epoch)notice='The purchase is not confirmed. Do not buy again; use Restore Purchases to check.'}
   finally{if(id===epoch){busy=false;b.disabled=false;await refresh();if(path()==='/membership')render()}}
 });
 window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!busy)refresh()});
 const routeChanged=()=>{if(/^\/(membership|coach\/|fitness|nutrition)/.test(path()))refresh()};
 window.addEventListener('ravn:route',routeChanged); // pushState doesn't emit hashchange.
 window.addEventListener('hashchange',routeChanged);
 return {reset,refresh,coach,programmes,panel,buy,displayPrice};
})();
