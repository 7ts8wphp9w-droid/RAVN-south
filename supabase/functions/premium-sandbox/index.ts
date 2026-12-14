// Owner-only test environment. Stripe remains the source of truth.
const legacy='price_1UlRUQHzXMPHpkxjWuI35WL2';
const prices:Record<string,[string,number]>={
  "jack": [
    "price_1UmRr9HzXMPHpkxjZ4b9uNUk",
    499
  ],
  "jill": [
    "price_1UmRrJHzXMPHpkxjrNtp0MpR",
    499
  ],
  "both": [
    "price_1UmRrPHzXMPHpkxjQUWlhkhV",
    799
  ],
  "programmes": [
    "price_1UmRrUHzXMPHpkxjwd72Ot3Q",
    999
  ],
  "premium": [
    "price_1UmRrFHzXMPHpkxj0pLi7ViF",
    1499
  ]
};
const origin='https://ravnsouth.com';
const back=origin+'/?billing=sandbox#/membership';
const env=(name:string)=>Deno.env.get(name)?.trim() || '';
const key=env('STRIPE_SANDBOX_SECRET_KEY');
const db=env('SUPABASE_URL');
const service=env('SUPABASE_SERVICE_ROLE_KEY');

async function stripe(path:string,fields?:Record<string,string>,idem?:string){
  if(!key.startsWith('sk_test_')) throw Error('Sandbox unavailable');
  const r=await fetch('https://api.stripe.com/v1/'+path,{
    method:fields?'POST':'GET',
    headers:{Authorization:'Bearer '+key,'Stripe-Version':'2024-06-20',
      ...(idem?{'Idempotency-Key':idem}:{})},
    body:fields?new URLSearchParams(fields):undefined,
    signal:AbortSignal.timeout(9000)
  });
  if(!r.ok) throw Error('Stripe '+r.status);
  const obj=await r.json();
  if(obj.livemode===true) throw Error('Live mode rejected');
  return obj;
}
async function binding(member_id:string,new_customer:string|null=null){
  const r=await fetch(db+'/rest/v1/rpc/premium_sandbox_binding',{
    method:'POST',headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'},
    body:JSON.stringify({member_id,new_customer})
  });
  if(!r.ok) throw Error('Binding unavailable');
  return await r.json();
}
async function validPrice(PRICE:string,amount:number){
  const p=await stripe('prices/'+PRICE);
  return p.active && p.livemode===false && p.currency==='gbp' && p.unit_amount===amount &&
    p.recurring?.interval==='month' && p.recurring.interval_count===1;
}
function paid(sub:any){
  const invoice=sub.latest_invoice;
  return sub.status==='active' && !sub.pause_collection && invoice?.paid===true &&
    invoice.amount_paid>0 && invoice.currency==='gbp' && sub.current_period_end>Date.now()/1000;
}
Deno.serve(async (req:Request)=>{
  const from=req.headers.get('origin')||origin;
  const headers={'Access-Control-Allow-Origin':from,'Vary':'Origin','Cache-Control':'no-store',
    'Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type',
    'Access-Control-Allow-Methods':'POST, OPTIONS'};
  const reply=(data:Record<string,unknown>,status=200)=>Response.json({...data,catalogue:2},{headers,status});
  if(![origin,'https://www.ravnsouth.com'].includes(from))return new Response(null,{status:403});
  if(req.method==='OPTIONS')return new Response(null,{headers});
  if(req.method!=='POST')return reply({},405);
  try{
    const token=req.headers.get('authorization');
    if(!token?.startsWith('Bearer '))return reply({},401);
    const auth=await fetch(db+'/auth/v1/user',{headers:{apikey:env('SUPABASE_ANON_KEY'),Authorization:token}});
    if(!auth.ok)return reply({},401);
    const user=await auth.json();
    if(!user.id||!user.email_confirmed_at)return reply({},403);
    const {action,plan}=await req.json();
    if(action==='checkout' && (typeof plan!=='string'||!Object.hasOwn(prices,plan)))return reply({},400);
    const [PRICE,amount]=prices[plan]??['',0];
    let customer=await binding(user.id);
    if(customer===null)return reply({},403);
    if(action==='checkout' && !await validPrice(PRICE,amount))return reply({},503);
    if(!customer && action==='checkout'){
      const created=await stripe('customers',{'metadata[purpose]':'ravnsouth-sandbox'},'premium-test-'+user.id);
      customer=await binding(user.id,created.id);
    }
    if(!customer)return reply({active:false,managed:false});
    const list=await stripe('subscriptions?customer='+encodeURIComponent(customer) +
      '&status=all&limit=100&expand[]=data.latest_invoice');
    const subs=list.data.filter((s:any)=>s.customer===customer && s.livemode===false &&
      !['canceled','incomplete_expired'].includes(s.status));
    const programmes=[legacy,prices.programmes[0],prices.premium[0]];
    const active=subs.some((s:any)=>paid(s)&&s.items.data.some((i:any)=>programmes.includes(i.price.id)));
    const state={active,paid:subs.some((s:any)=>paid(s)&&s.items.data.some((i:any)=>
      i.price.id===legacy||Object.values(prices).some(([price])=>price===i.price.id))),managed:subs.length>0};
    if(action==='status')return reply(state);
    if(action==='portal' && state.managed){
      const portal=await stripe('billing_portal/sessions',{customer,return_url:back});
      return reply({url:portal.url});
    }
    if(action!=='checkout'||state.managed||list.has_more)return reply(state,409);
    const open=await stripe('checkout/sessions?customer='+encodeURIComponent(customer)+'&status=open');
    const existing=open.data.find((s:any)=>s.mode==='subscription' && s.metadata?.plan===PRICE);
    if(!existing && open.data.some((s:any)=>s.mode==='subscription'))return reply({},409);
    const session=existing||await stripe('checkout/sessions',{
      mode:'subscription',customer,'line_items[0][price]':PRICE,'line_items[0][quantity]':'1',
      'metadata[plan]':PRICE,'payment_method_types[0]':'card',success_url:back,cancel_url:back,expires_at:String((Math.floor(Date.now()/60000)+32)*60)
    },'premium-'+customer+'-'+Math.floor(Date.now()/60000));
    if(session.livemode!==false||!session.url)throw Error('Invalid session');
    return reply({url:session.url});
  }catch(e){
    console.warn('Sandbox request failed',e instanceof Error && /^Stripe \d+$/.test(e.message)?e.message:'check configuration');
    return reply({error:'Sandbox unavailable'},503);
  }
});
