// The sandbox only simulates a subscriber on an owner session with an explicit URL flag.
const premiumSandbox=(()=>{
  const requested=new URLSearchParams(location.search).get('billing')==='sandbox';
  let ready=false,active=false,managed=false,busy=false,message='',generation=0,expires=0;
  const enabled=()=>requested && !!community.ownerOverview();
  const allowed=()=>enabled() && active && Date.now()<expires;
  function reset(){
    generation++;
    ready=active=managed=busy=false;
    expires=0;
    message='';
  }
  async function run(action,plan){
    if(!enabled()||busy)return;
    const ticket=++generation;
    busy=true;
    message='Checking Stripe sandbox…';
    if(path()==='/membership')render();
    try{
      const {data,error}=await community.client.functions.invoke('premium-sandbox',{body:{action,plan}});
      if(ticket!==generation||!enabled())return;
      if(error||data?.catalogue!==2)throw Error();
      ready=true;
      if(action!=='status'){
        const target=new URL(data.url);
        const host=action==='checkout'?'https://checkout.stripe.com':'https://billing.stripe.com';
        if(target.origin!==host)throw Error();
        location.assign(target.href);
        return;
      }
      active=data.active===true;
      managed=data.managed===true;
      expires=Date.now()+90000;
      message=active?'Test payment confirmed. Training and nutrition are unlocked.':
        data.paid?'Coach test payment confirmed. AI is still in preview.':managed?'Subscription found. Payment has not been confirmed.':'No active test subscription.';
    }catch{
      if(ticket!==generation)return;
      ready=active=false;
      message='Unable to verify test billing. Check the sandbox settings and try again.';
    }finally{
      if(ticket===generation){
        busy=false;
        if(enabled()&&action==='status')render();
        else if(enabled()&&path()==='/membership')render();
      }
    }
  }
  function panel(){
    return card(`<div class="eyebrow">OWNER TEST · STRIPE SANDBOX</div>
    <p>Test cards only. No real payments. Advanced training still requires earned progress.</p>
    <p role="status">${esc(message)}</p>
    ${!ready?'':managed?'<button type="button" class="btn" data-billing="portal">Manage test subscription</button>':
      monthlyPlans.map(([id,title,amount])=>`<button type="button" class="btn" data-billing="checkout" data-plan="${id}" ${busy?'disabled':''}>Test ${title} · ${monthlyPrice(amount)}</button>`).join(' ')}
    <p>Finish an open checkout or wait up to 32 minutes before testing a different plan.</p>
    <button type="button" class="btn" data-billing="status" ${busy?'disabled':''}>Refresh status</button>
    <p><a href="#/coach/jack">Test Coach Jack</a> · <a href="#/coach/jill">Test Coach Jill</a></p>
    <p><a href="/#/membership">Exit sandbox</a></p>`);
  }
  if(requested){
    document.addEventListener('click',event=>{
      const button=event.target.closest('[data-billing]');
      if(button&&enabled())run(button.dataset.billing,button.dataset.plan);
    });
    window.addEventListener('pageshow',event=>{if(event.persisted)run('status')});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)run('status')});
    setInterval(()=>{if(enabled()&&!document.hidden&&(active||managed))run('status')},60000);
  }
  return {enabled,allowed,panel,reset,refresh:()=>run('status')};
})();
