// The sandbox only simulates a subscriber on an owner session with an explicit URL flag.
const premiumSandbox=(()=>{
  const requested=new URLSearchParams(location.search).get('billing')==='sandbox';
  let active=false,managed=false,busy=false,message='',generation=0,expires=0;
  const enabled=()=>requested && !!community.ownerOverview();
  const allowed=()=>enabled() && active && Date.now()<expires;
  function reset(){
    generation++;
    active=managed=busy=false;
    expires=0;
    message='';
  }
  async function run(action){
    if(!enabled()||busy)return;
    const ticket=++generation;
    busy=true;
    message='Checking Stripe sandbox…';
    if(path()==='/membership')render();
    try{
      const {data,error}=await community.client.functions.invoke('premium-sandbox',{body:{action}});
      if(ticket!==generation||!enabled())return;
      if(error)throw error;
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
        managed?'Subscription found. Payment has not been confirmed.':'No active test subscription.';
    }catch{
      if(ticket!==generation)return;
      active=false;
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
    <h3>ravnsouth Premium</h3><div class="price">£9.99 per month</div>
    <p>Test cards only. No real payments. Advanced training still requires earned progress.</p>
    <p role="status">${esc(message)}</p>
    <button type="button" class="btn" data-billing="${managed?'portal':'checkout'}" ${busy?'disabled':''}>${managed?'Manage test subscription':'Test checkout'}</button>
    <button type="button" class="btn" data-billing="status" ${busy?'disabled':''}>Refresh status</button>
    <p><a href="/#/membership">Exit sandbox</a></p>`);
  }
  if(requested){
    document.addEventListener('click',event=>{
      const button=event.target.closest('[data-billing]');
      if(button&&enabled())run(button.dataset.billing);
    });
    window.addEventListener('pageshow',event=>{if(event.persisted)run('status')});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)run('status')});
    setInterval(()=>{if(enabled()&&!document.hidden&&(active||managed))run('status')},60000);
  }
  return {enabled,allowed,panel,reset,refresh:()=>run('status')};
})();
