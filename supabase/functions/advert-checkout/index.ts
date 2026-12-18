// Website checkout only. Stripe-hosted, card-only, no recurring debit.
const env=(k:string)=>Deno.env.get(k)?.trim()||'';
const site='https://ravnsouth.com',service=env('SUPABASE_SERVICE_ROLE_KEY'),db=env('SUPABASE_URL');
const live=env('RAVN_AD_MODE')==='live',key=live?env('RAVN_AD_STRIPE_KEY'):env('STRIPE_SANDBOX_SECRET_KEY');
const signing=env(live?'RAVN_AD_WEBHOOK_LIVE':'RAVN_AD_WEBHOOK_TEST');
async function stripe(path:string,fields?:Record<string,string>,idem=''){
 const r=await fetch('https://api.stripe.com/v1/checkout/sessions'+path,{method:fields?'POST':'GET',
 headers:{Authorization:'Bearer '+key,'Stripe-Version':'2026-11-18.endive',...(fields?{'Idempotency-Key':idem}:{})},
 body:fields?new URLSearchParams(fields):undefined,signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error('Checkout unavailable');
 const data=await r.json();if(data.livemode!==live)throw Error('Wrong mode');return data;
}
async function rpc(op:string,cid:string|null,member_id:string|null,session_ref:string|null=null,payment_ref:string|null=null,pence:number|null=null){
 const r=await fetch(db+'/rest/v1/rpc/ad_payment',{method:'POST',headers:{Authorization:'Bearer '+service,apikey:service,'Content-Type':'application/json'},
 body:JSON.stringify({op,cid,member_id,session_ref,payment_ref,pence})});
 if(!r.ok)throw Error('Payment gate');return r.json();
}
async function signed(raw:string,h:string){
 const parts=h.split(',').map(x=>x.trim()),t=parts.find(x=>x.startsWith('t='))?.slice(2);
 if(!t||!/^\d+$/.test(t)||Math.abs(Date.now()/1000-Number(t))>300||!signing.startsWith('whsec_'))return false;
 const enc=new TextEncoder(),k=await crypto.subtle.importKey('raw',enc.encode(signing),{name:'HMAC',hash:'SHA-256'},false,['verify']);
 for(const sig of parts.filter(x=>/^v1=[0-9a-f]{64}$/.test(x))){
 const bytes=Uint8Array.from(sig.slice(3).match(/../g)!,b=>parseInt(b,16));
 if(await crypto.subtle.verify('HMAC',k,bytes,enc.encode(t+'.'+raw)))return true;
 }return false;
}
Deno.serve(async(req:Request)=>{
 const origin=req.headers.get('origin')||site;
 const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization,apikey,x-client-info,content-type','Access-Control-Allow-Methods':'POST,OPTIONS','Cache-Control':'no-store','Vary':'Origin'};
 const reply=(data:unknown,status=200)=>Response.json(data,{headers,status});
 if(![site,'https://www.ravnsouth.com'].includes(origin))return new Response(null,{status:403});
 if(req.method==='OPTIONS')return new Response(null,{headers});
 if(req.method!=='POST')return reply({},405);
 if(!['test','live'].includes(env('RAVN_AD_MODE'))||!key.startsWith(live?'sk_live_':'sk_test_')||!signing.startsWith('whsec_'))return reply({error:'Checkout disabled'},503);
 try{
 const signature=req.headers.get('stripe-signature');
 if(signature){
 const raw=await req.text();if(!await signed(raw,signature))return reply({},400);
 const event=JSON.parse(raw),s=event.data.object;
 if(event.livemode!==live)return reply({},400);
 if(event.type==='charge.refunded'&&s.payment_intent&&s.metadata?.ravn_campaign){
 await rpc('refund',null,null,null,s.payment_intent);return reply({ok:true});
 }
 if(!s.metadata?.ravn_campaign||!['checkout.session.completed','checkout.session.expired'].includes(event.type))return reply({ignored:true});
 const id=s.metadata.ravn_campaign,user=s.metadata.ravn_member;
 if(event.type==='checkout.session.expired'){await rpc('unbind',id,user,s.id);return reply({ok:true})}
 if(s.payment_status!=='paid'||s.currency!=='gbp'||s.mode!=='payment'||!s.payment_intent)return reply({},400);
 await rpc('paid',id,user,s.id,s.payment_intent,s.amount_total);
 return reply({ok:true});
 }
 const token=req.headers.get('authorization');if(!token?.startsWith('Bearer '))return reply({},401);
 const user=await fetch(db+'/auth/v1/user',{headers:{Authorization:token,apikey:env('SUPABASE_ANON_KEY')}});
 if(!user.ok)return reply({},401);
 const {id:uid,email_confirmed_at}=await user.json();if(!email_confirmed_at)return reply({},403);
 const {id}=await req.json();if(typeof id!=='string'||!/^[0-9a-f-]{36}$/.test(id))return reply({},400);
 const quote=await rpc('quote',id,uid);
 if(quote.test!==!live)return reply({},403);
 if(quote.checkout){
  const old=await stripe('/'+encodeURIComponent(quote.checkout));
  if(old.status==='open')return reply({url:old.url});
  if(old.status==='complete')return reply({processing:true});
  await rpc('unbind',id,uid,old.id);
 }
 const expires=Math.floor(Date.now()/60)*60+2400;
 const session=await stripe('',{mode:'payment','payment_method_types[0]':'card','line_items[0][quantity]':'1',
 'line_items[0][price_data][currency]':'gbp','line_items[0][price_data][unit_amount]':String(quote.amount),
 'line_items[0][price_data][product_data][name]':'ravnsouth • '+quote.package+' • 30 days',
 'metadata[ravn_campaign]':id,'metadata[ravn_member]':uid,'payment_intent_data[metadata][ravn_campaign]':id,
 expires_at:String(expires),success_url:site+'/#/advertise?payment=returned',cancel_url:site+'/#/advertise'},'ravn-ad-'+id+'-'+expires);
 await rpc('bind',id,uid,session.id,null,quote.amount);
 return reply({url:session.url});
 }catch{return reply({error:'Unable to confirm checkout'},409)}
});
