const env=(key:string)=>Deno.env.get(key)?.trim()||'';
const db=env('SUPABASE_URL'),service=env('SUPABASE_SERVICE_ROLE_KEY');
const origin='https://ravnsouth.com';

const key=env('STRIPE_LIVE_SECRET_KEY'), back=origin+'/#/membership';
const plans:Record<string,[string,number]>={jack:['Coach Jack',499],jill:['Coach Jill',499],both:['Both coaches',799],programmes:['Training and Nutrition',999],premium:['Premium',1999]};
const priceIds:Record<string,string>={"jack":"price_1UpXswHqdH1WX4uvxY6c4xnk","jill":"price_1UpXsyHqdH1WX4uv98pwG6tM","both":"price_1UpXt0HqdH1WX4uvXPkdm4KJ","programmes":"price_1UpXt3HqdH1WX4uvSuaHJypc","premium":"price_1UpXr7HqdH1WX4uvhGDafw6N"};
async function eligible(sub:any,customer:string){
 return paid(sub,customer)&&!(await rpc('ravn_stripe_charge_on_hold',{charge_id:sub.latest_invoice.charge.id}));
}
async function selectPaid(list:any,customer:string){
 for(const sub of list.data)if(await eligible(sub,customer))return sub;
 return undefined;
}
async function syncMember(customer:string,sub:any,observed:string,eventId:string|null=null,kind:string|null=null){
 return rpc('ravn_stripe_member_sync',{cid:customer,sid:sub?.id||null,plan:sub?.metadata?.ravn_plan||null,
 start_at:sub?new Date(sub.current_period_start*1000).toISOString():null,end_at:sub?new Date(sub.current_period_end*1000).toISOString():null,
 charge_id:sub?.latest_invoice?.charge?.id||null,observed,evt:eventId,kind});
}
async function stripe(path:string,fields?:Record<string,string>,idem?:string){
  if(! /^(sk|rk)_live_/.test(key)) throw Error('Unavailable');
  const r=await fetch('https://api.stripe.com/v1/'+path,{
    method:fields?'POST':'GET',
    headers:{Authorization:'Bearer '+key,'Stripe-Version':'2024-06-20',
      ...(idem?{'Idempotency-Key':idem}:{})},
    body:fields?new URLSearchParams(fields):undefined,
    signal:AbortSignal.timeout(9000)
  });
  if(!r.ok) throw Error('Stripe '+r.status);
  const obj=await r.json();
  if(obj.livemode===false) throw Error('Test mode rejected');
  return obj;
}

async function rpc(name:string,body:object){
 const r=await fetch(db+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(6000)});
 if(!r.ok)throw Error();return r.json();
}
function paid(sub:any,customer:string){
 const plan=sub.metadata?.ravn_plan,items=sub.items?.data,price=items?.[0]?.price,invoice=sub.latest_invoice,charge=invoice?.charge;
 return Object.hasOwn(plans,plan)&&sub.livemode===true&&sub.customer===customer&&sub.status==='active'&&!sub.pause_collection&&
 items?.length===1&&items[0].quantity===1&&price.id===priceIds[plan]&&price.currency==='gbp'&&price.unit_amount===plans[plan][1]&&price.recurring?.interval==='month'&&price.recurring.interval_count===1&&
 invoice?.status==='paid'&&invoice.customer===customer&&invoice.amount_paid===price.unit_amount&&typeof charge?.id==='string'&&charge?.paid===true&&charge.customer===customer&&!charge.disputed&&charge.amount_refunded===0&&
 sub.current_period_start<=Date.now()/1000&&sub.current_period_end>Date.now()/1000;
}

const eventTypes=new Set(['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed','customer.subscription.created','customer.subscription.updated','customer.subscription.deleted','customer.subscription.paused','customer.subscription.resumed','invoice.paid','invoice.payment_failed','charge.refunded','charge.dispute.created','radar.early_fraud_warning.created']);
const encoder=new TextEncoder();
async function verify(body:string,header:string,secret:string){
 const fields=header.split(',').map(p=>p.trim().split('='));
 const timestamps=fields.filter(([k])=>k==='t');
 if(timestamps.length!==1)return false;
 const t=timestamps[0][1]; if(!/^\d+$/.test(t)||Math.abs(Date.now()/1000-Number(t))>300)return false;
 const signatures=fields.filter(([k,v])=>k==='v1'&&/^[0-9a-f]{64}$/.test(v)).map(([,v])=>v);
 const cryptoKey=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
 for(const signature of signatures){
   const bytes=Uint8Array.from(signature.match(/../g)!,s=>parseInt(s,16));
   if(await crypto.subtle.verify('HMAC',cryptoKey,bytes,encoder.encode(t+'.'+body)))return true;
 }
 return false;
}
function id(value:any){return typeof value==='string'?value:typeof value?.id==='string'?value.id:'';}
let healthCache:{at:number,ok:boolean}|undefined;
Deno.serve(async(req:Request)=>{
 const reply=(data:object,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','Access-Control-Allow-Origin':'*'}});
 if(req.method==='GET'){
  if(!healthCache||Date.now()-healthCache.at>300000){
   try{const [secret,price]=await Promise.all([rpc('ravn_member_webhook_secret',{}),stripe('prices/'+priceIds.premium)]);
   healthCache={at:Date.now(),ok:typeof secret==='string'&&secret.startsWith('whsec_')&&price.id===priceIds.premium&&price.livemode===true&&price.active===true};}
   catch(e){console.warn('Ravnsouth billing readiness: '+(!key?'live Stripe credential is not configured':e instanceof Error&&/^Stripe [0-9]+$/.test(e.message)?e.message:'server configuration or network issue'));healthCache={at:Date.now(),ok:false};}
  }
  return reply({endpoint:'ravnsouth-member-webhook',billingReady:healthCache.ok},healthCache.ok?200:503);
 }
 if(req.method!=='POST')return reply({},405);
 const signature=req.headers.get('stripe-signature');
 if(!signature)return reply({},400);
 if(Number(req.headers.get('content-length'))>1048576)return reply({},413);
 try{
  const secret=env('STRIPE_MEMBER_WEBHOOK_SECRET')||await rpc('ravn_member_webhook_secret',{});
  if(typeof secret!=='string'||!secret.startsWith('whsec_'))return reply({},503);
  const raw=await req.text();
  if(raw.length>1048576)return reply({},413);
  if(!await verify(raw,signature,secret))return reply({},400);
  const event=JSON.parse(raw);
  if(event.livemode!==true||typeof event.id!=='string'||!/^evt_[A-Za-z0-9]+$/.test(event.id)||!eventTypes.has(event.type))return reply({ignored:true});
  const obj=event.data?.object;
  if(!obj)return reply({},400);
  let customer=id(obj.customer),chargeId='';
  if(event.type==='charge.dispute.created'||event.type==='radar.early_fraud_warning.created'){
    chargeId=id(obj.charge);
    if(!/^ch_[A-Za-z0-9]+$/.test(chargeId))return reply({},400);
    const charge=await stripe('charges/'+encodeURIComponent(chargeId));
    customer=id(charge.customer);
  }
  if(!customer||!await rpc('ravn_stripe_member_known',{cid:customer}))return reply({ignored:true});
  if(event.type==='radar.early_fraud_warning.created')await rpc('ravn_stripe_risk_hold',{charge_id:chargeId,evt:event.id});
  const observed=new Date().toISOString();
  const list=await stripe('subscriptions?customer='+encodeURIComponent(customer)+'&status=all&limit=100&expand[]=data.latest_invoice.charge');
  if(list.has_more)throw Error('Incomplete subscription lookup');
  const sub=await selectPaid(list,customer);
  const result=await syncMember(customer,sub,observed,event.id,event.type);
  return reply({received:true,result});
 }catch{return reply({},503);}
});