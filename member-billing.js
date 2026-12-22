const memberBilling=(()=>{
 const web=['https://ravnsouth.com','https://www.ravnsouth.com'].includes(location.origin);
 let state={},epoch=0,loading=false,notice='',busy=false;
 function reset(){epoch++;state={};loading=false;busy=false;notice=''}
 function active(){return state.ends*1000>Date.now()?state.tier:''}
 function coach(who){return state.ready&&[who,'both','premium'].includes(active())}
 function programmes(){return ['programmes','premium'].includes(active())}
 async function refresh(){
   if(loading||premiumSandbox.enabled())return;
   try{community.identity()}catch{return}
   const id=epoch;loading=true;
   try{
    const {data,error}=await community.client.functions.invoke('member-billing',{body:{action:'status'}});
    if(id!==epoch)return;
    if(error||!data)throw Error();
    if(web&&data.ready&&!data.managed){
      try{const readiness=await fetch('https://boalacuzelujpifbbptm.supabase.co/functions/v1/stripe-member-webhook',{cache:'no-store',signal:AbortSignal.timeout(10000)});data.checkoutReady=readiness.ok&&(await readiness.json()).billingReady===true}catch{data.checkoutReady=false}
    }
    if(id!==epoch)return;
    const changed=JSON.stringify(state)!==JSON.stringify(data);
    state=data;notice='';
    if(changed&&(!document.querySelector('#coachChat')||!document.querySelector('#coachInput')?.value))render();
   }catch{if(id===epoch){state={};notice='Unable to check membership. Please try again.';if(path()==='/membership')render()}}
   finally{if(id===epoch)loading=false}
 }
 function panel(){
   const selected=monthlyPlans.find(([key])=>key===active());
   return '<p role="status">'+esc(notice||(selected?selected[1].replace('&amp;','&')+' membership active.':state.managed?'Payment is not confirmed.':state.ready&&state.checkoutReady&&web?'Plans renew monthly until cancelled. Manage or cancel your subscription here.':web?(loading?'Checking membership availability…':'Unable to open subscriptions right now. Sign in and refresh your membership to try again.'):'Check your existing membership status.'))+'</p>'+
   (web&&state.managed?'<button class="btn" data-member-payment="portal">Manage subscription</button> ':'')+
   '<button class="btn-soft" data-member-payment="status">Refresh membership</button>';
 }
 function buy(id,title,amount){
   return web&&state.ready&&state.checkoutReady&&!state.managed?'<button class="btn" data-member-payment="checkout" data-plan="'+id+'">Subscribe · '+monthlyPrice(amount)+' / month</button>':'';
 }
 document.addEventListener('click',async e=>{
   const b=e.target.closest('[data-member-payment]');
   if(!b||busy||premiumSandbox.enabled())return;
   const action=b.dataset.memberPayment;
   if(action==='status')return refresh();
   if(!web)return;
   const id=epoch;busy=true;b.disabled=true;
   try{
     const {data,error}=await community.client.functions.invoke('member-billing',{body:{action,plan:b.dataset.plan}});
     if(id!==epoch)return;
     if(data?.issue==='pending'){notice='You have an open checkout. Resume that plan or wait 33 minutes.';render();return}
     if(error||!data?.url)throw Error();
     const target=new URL(data.url);
     if(target.origin!==(action==='checkout'?'https://checkout.stripe.com':'https://billing.stripe.com'))throw Error();
     location.assign(target.href);
   }catch{if(id===epoch){notice='Stripe could not open. Refresh your membership before retrying.';render()}}
   finally{if(id===epoch){busy=false;b.disabled=false}}
 });
 window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 window.addEventListener('hashchange',()=>{if(/^\/(membership|coach\/|fitness|nutrition)/.test(path()))refresh()});
 return {reset,refresh,coach,programmes,panel,buy};
})();