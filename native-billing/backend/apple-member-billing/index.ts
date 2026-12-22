import { AppStoreServerAPIClient, Environment, SignedDataVerifier } from 'npm:@apple/app-store-server-library@4.0.0';
import { Buffer } from 'node:buffer';
import { appleId, bundle, entitlement, products, uuid } from './verification.ts';
const env=(key:string)=>Deno.env.get(key)?.trim()||'';
const db=env('SUPABASE_URL'), service=env('SUPABASE_SERVICE_ROLE_KEY'), anon=env('SUPABASE_ANON_KEY');
const appleKey=env('APPLE_IAP_PRIVATE_KEY'), issuer=env('APPLE_IAP_ISSUER_ID'), keyId=env('APPLE_IAP_KEY_ID');
const configured=!!(appleKey.includes('-----BEGIN PRIVATE KEY-----') && issuer && keyId);
const enabled=(e:'production'|'sandbox')=>configured && (e==='production'?env('APPLE_BILLING_ENABLED')==='true'&&env('RAVN_NATIVE_MEMBER_ACCESS_READY')==='true':env('APPLE_BILLING_SANDBOX_ENABLED')==='true');
const origins=new Set(['https://ravnsouth.com','https://www.ravnsouth.com','capacitor://localhost','https://localhost']);
const certificateUrl='https://www.apple.com/certificateauthority/AppleRootCA-G3.cer';
const certificateHash='63343abfb89a6a03ebb57e9b3f5fa7be7c4f5c756f3017b3a8c488c3653e9179';
let root:Promise<Buffer>|undefined;
async function trustedRoot(){
  if (!root) root=(async()=>{
    const response=await fetch(certificateUrl,{signal:AbortSignal.timeout(8000),redirect:'error'});
    if(!response.ok)throw Error('Apple root unavailable');
    const raw=await response.arrayBuffer();
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),b=>b.toString(16).padStart(2,'0')).join('');
    if(hash!==certificateHash)throw Error('Apple root fingerprint mismatch');
    return Buffer.from(raw);
  })().catch(e=>{root=undefined;throw e});
  return root;
}
const verifier=async (e:'production'|'sandbox')=>new SignedDataVerifier([await trustedRoot()],true,e==='production'?Environment.PRODUCTION:Environment.SANDBOX,bundle,e==='production'?appleId:undefined);
const client=(e:'production'|'sandbox')=>new AppStoreServerAPIClient(appleKey, keyId, issuer, bundle,e==='production'?Environment.PRODUCTION:Environment.SANDBOX);
async function rpc(name:string,body:object){
  const response=await fetch(db+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw Error('Membership storage unavailable');
  return response.json();
}
async function memberFrom(req:Request){
  const token=req.headers.get('authorization');
  if (!token?.startsWith('Bearer ')) return '';
  const r=await fetch(db+'/auth/v1/user',{headers:{apikey:anon,Authorization:token},signal:AbortSignal.timeout(5000)});
  if(!r.ok)return '';
  const user=await r.json();
  return user.email_confirmed_at && typeof user.id==='string' && uuid.test(user.id) ? user.id : '';
}
function validJws(v:unknown):v is string{return typeof v==='string' && v.length>=100 && v.length<=64000 && /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(v)}
async function reconcile(member:string, original:string, e:'production'|'sandbox'){
  if(!enabled(e))throw Error('Verification disabled');
  // Always consult current Apple server status; never grant from an old receipt alone.
  const observed=Date.now(), api=client(e), v=await verifier(e);
  const response=await api.getAllSubscriptionStatuses(original);
  const entries=(response.data||[]).flatMap(g=>g.lastTransactions||[]).filter(s=>s.originalTransactionId===original);
  if(entries.length!==1 || !entries[0].signedTransactionInfo || !Number.isInteger(entries[0].status))throw Error('Unambiguous subscription state unavailable');
  const item=entries[0], tx=await v.verifyAndDecodeTransaction(item.signedTransactionInfo!);
  const values=entitlement(tx,{member,original,environment:e==='production'?'Production':'Sandbox',status:Number(item.status),observed});
  if(await rpc('ravn_native_store_sync',values)!==true)throw Error('Subscription cannot be linked to this account');
  return {tier:values.p_tier, active:values.p_active, ends:Math.floor(Date.parse(values.p_ends)/1000), transactionId:values.p_transaction};
}
async function existing(uid:string,e:'production'|'sandbox'){
  const refs=await rpc('ravn_native_store_refs',{p_member:uid,p_provider:'apple',p_environment:e});
  if(!Array.isArray(refs)||refs.length>20)throw Error('Membership history unavailable');
  // A new subscription is never selected in preference to an already active one without an authoritative read.
  const results=[];
  for(const row of refs){
    if(typeof row.original_ref!=='string')throw Error('Invalid saved reference');
    results.push(await reconcile(uid,row.original_ref,e));
  }
  const rank:Record<string,number>={premium:4,both:3,programmes:2,jack:1,jill:1};
  const current=results.filter(x=>x.active).sort((a,b)=>(rank[b.tier]||0)-(rank[a.tier]||0)||b.ends-a.ends)[0];
  return {ready:enabled(e),managed:!!current,tier:current?.tier||'',ends:current?.ends||0};
}
Deno.serve(async req=>{
  const origin=req.headers.get('origin');
  const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin',...(origin&&origins.has(origin)?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type','Access-Control-Allow-Methods':'POST, GET, OPTIONS'}:{})};
  const reply=(data:object,status=200)=>Response.json(data,{status,headers});
  if(origin&&!origins.has(origin))return reply({},403);
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method==='GET')return reply({service:'ravnsouth-apple-subscriptions',configured,productionEnabled:enabled('production'),sandboxEnabled:enabled('sandbox')});
  if(req.method!=='POST')return reply({},405);
  if(Number(req.headers.get('content-length'))>100000)return reply({},413);
  try{
    const raw=await req.text();if(raw.length>100000)return reply({},413);
    const body=JSON.parse(raw);
    if(!body||typeof body!=='object')return reply({},400);
    // Apple sends signed V2 notices with no Supabase bearer. Only signed Apple data is accepted.
    if(Object.hasOwn(body,'signedPayload')){
      if(origin||!validJws(body.signedPayload))return reply({},400);
      // Try the configured environments independently, never promoting a sandbox event to production.
      let notice:any, which:'production'|'sandbox'|undefined;
      for(const e of ['production','sandbox'] as const){
        if(!enabled(e))continue;
        try{notice=await (await verifier(e)).verifyAndDecodeNotification(body.signedPayload);which=e;break}catch{/* rejected */}
      }
      if(!which||!notice)return reply({},401);
      if(notice.notificationType==='TEST')return reply({received:true});
      const signed=notice.data?.signedTransactionInfo;
      if(!validJws(signed))return reply({received:true});
      const tx=await (await verifier(which)).verifyAndDecodeTransaction(signed), reference=tx.originalTransactionId;
      if(!reference||!/^\d{1,40}$/.test(reference))return reply({},400);
      const uid=await rpc('ravn_native_store_owner',{p_provider:'apple',p_environment:which,p_original:reference});
      if(!uid)return reply({received:true}); // First claim must originate from the authenticated purchaser.
      await reconcile(uid,reference,which); // Authoritative latest state makes event replay safe.
      return reply({received:true});
    }
    const uid=await memberFrom(req);if(!uid)return reply({},401);
    const e=body.environment==='sandbox'?'sandbox':'production';
    if(body.action==='preflight'){
      if(!enabled(e))return reply({ready:false});
      if(typeof body.productId!=='string'||!Object.hasOwn(products,body.productId))return reply({},400);
      const current=await existing(uid,e);
      if(current.managed)return reply({ready:false,issue:'already_subscribed'});
      if(e==='production'){
        // Until cross-platform switching is verified, prevent duplicate provider billing
        // for any existing Stripe customer or active native subscriber.
        const stripeMember=await rpc('ravn_billing_member',{uid});
        const native=await rpc('ravn_native_store_access',{p_member:uid});
        if(stripeMember.customer||stripeMember.test_until>Date.now()/1000||native.provider)return reply({ready:false,issue:'existing_membership'});
      }
      return reply({ready:true,member:uid});
    }
    if(body.action==='status'){
      if(!enabled(e))return reply({ready:false,managed:false});
      return reply(await existing(uid,e));
    }
    if(body.action!=='verify'||!enabled(e)||!validJws(body.transactionJWS))return reply({issue:'unavailable'},403);
    const tx=await (await verifier(e)).verifyAndDecodeTransaction(body.transactionJWS);
    if(!tx.originalTransactionId||tx.appAccountToken?.toLowerCase()!==uid.toLowerCase())return reply({issue:'account_mismatch'},403);
    const result=await reconcile(uid,tx.originalTransactionId,e);
    return reply({verified:true,...result,claimedTransactionId:tx.transactionId,environment:e});
  }catch{return reply({issue:'unavailable'},503)}
});
