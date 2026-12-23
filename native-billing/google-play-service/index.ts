// Separate Google Play server verifier. No activation until Play catalogue,
// license testing, RTDN and unified entitlement checks are configured.
import { createRemoteJWKSet,jwtVerify } from 'npm:jose@6.1.0';
import { createPublisher,reconcile } from './publisher.ts';
import { hash,products,purchaseToken,uuid,packageName } from './verification.ts';
import { keyFromSecret,encryptToken,decryptToken } from './token-crypto.ts';
import { validCatalogue } from './catalogue.ts';
type Environment='production'|'sandbox';
const env=(name:string)=>Deno.env.get(name)?.trim()||'';
const base=env('SUPABASE_URL'),service=env('SUPABASE_SERVICE_ROLE_KEY'),anon=env('SUPABASE_ANON_KEY');
const email=env('GOOGLE_PLAY_SERVICE_ACCOUNT_EMAIL'),key=env('GOOGLE_PLAY_SERVICE_ACCOUNT_PRIVATE_KEY'),cipherSecret=env('GOOGLE_PLAY_TOKEN_ENCRYPTION_KEY');
const audience=env('GOOGLE_PLAY_RTDN_AUDIENCE'),pushAccount=env('GOOGLE_PLAY_RTDN_SERVICE_ACCOUNT');
const configured=!!(email&&key.includes('-----BEGIN PRIVATE KEY-----')&&cipherSecret&&audience&&pushAccount);
const testMembers=new Set(env('GOOGLE_PLAY_TEST_MEMBER_IDS').split(',').filter(x=>uuid.test(x.trim())).map(x=>x.trim().toLowerCase()));
const enabled=(e:Environment)=>configured&&(e==='production'?env('GOOGLE_PLAY_BILLING_ENABLED')==='true'&&env('RAVN_NATIVE_MEMBER_ACCESS_READY')==='true':env('GOOGLE_PLAY_SANDBOX_ENABLED')==='true'&&testMembers.size>0);
const origins=new Set(['https://ravnsouth.com','https://www.ravnsouth.com','https://localhost','capacitor://localhost']);
const jwks=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'),{timeoutDuration:7000});
let client:ReturnType<typeof createPublisher>|undefined;
async function rpc(name:string,body:object){
  const r=await fetch(base+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Error('Membership storage unavailable');
  return r.json();
}
async function memberFrom(req:Request){
  const bearer=req.headers.get('authorization');
  if(!bearer?.startsWith('Bearer '))return '';
  const r=await fetch(base+'/auth/v1/user',{headers:{apikey:anon,Authorization:bearer},signal:AbortSignal.timeout(6000)});
  if(!r.ok)return '';
  const data=await r.json();
  return data.email_confirmed_at&&typeof data.id==='string'&&uuid.test(data.id)?data.id:'';
}
async function verifypush(req:Request){
  const auth=req.headers.get('authorization');
  if(!configured||!auth?.startsWith('Bearer '))return false;
  try{
    const {payload}=await jwtVerify(auth.slice(7),jwks,{issuer:['https://accounts.google.com','accounts.google.com'],audience,algorithms:['RS256'],requiredClaims:['exp','iat','email','email_verified'],maxTokenAge:'1h',clockTolerance:'30s'});
    return payload.email===pushAccount&&payload.email_verified===true;
  }catch{return false}
}
async function sync(member:string,token:string,e:Environment){
  if(!enabled(e))throw Error('Google verification disabled');
  client??=createPublisher(email,key);
  const encryptionKey=await keyFromSecret(cipherSecret);
  let receipt: {p_original:string,p_transaction:string}|undefined;
  const result=await reconcile(client,{member,token,environment:e},async (record,opaque)=>{
    const {p_provider,...fields}=record;receipt=record;
    if(p_provider!=='google')return false;
    const encrypted=await encryptToken(encryptionKey,opaque,{member,environment:e,reference:record.p_original});
    const stored=await rpc('ravn_google_receipt_sync',{...fields,p_encrypted:encrypted})===true;
    const voided=await rpc('ravn_google_order_voided',{p_environment:e,p_original:record.p_original,p_transaction:record.p_transaction});
    return stored&&(!voided||record.p_active);
  });
  if(receipt&&await rpc('ravn_google_order_voided',{p_environment:e,p_original:receipt.p_original,p_transaction:receipt.p_transaction}))return {...result,active:false};
  return result;
}
async function current(member:string,e:Environment){
  if(!enabled(e))return {ready:false,managed:false,tier:'',ends:0};
  const rows=await rpc('ravn_google_token_refs',{p_member:member,p_environment:e});
  if(!Array.isArray(rows)||rows.length>20)throw Error('Invalid purchase history');
  const encryptionKey=await keyFromSecret(cipherSecret);
  const all=[];
  for(let i=0;i<rows.length;i+=4){
    const batch=await Promise.all(rows.slice(i,i+4).map(async row=>{
      const token=await decryptToken(encryptionKey,row.encrypted_token,{member,environment:e,reference:row.original_ref});
      return sync(member,token,e);
    }));
    all.push(...batch);
  }
  const rank:Record<string,number>={premium:4,both:3,programmes:2,jack:1,jill:1};
  const active=all.filter(x=>x.active).sort((a,b)=>(rank[b.tier]||0)-(rank[a.tier]||0)||b.ends-a.ends)[0];
  return {ready:true,managed:all.some(x=>x.managed),tier:active?.tier||'',ends:active?.ends||0};
}
Deno.serve(async req=>{
  const origin=req.headers.get('origin');
  const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin',...(origin&&origins.has(origin)?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type','Access-Control-Allow-Methods':'POST, GET, OPTIONS'}:{})};
  const reply=(data:object,status=200)=>Response.json(data,{status,headers});
  if(origin&&!origins.has(origin))return reply({},403);
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method==='GET')return reply({service:'ravnsouth-google-play-subscriptions',configured,productionEnabled:enabled('production'),sandboxEnabled:enabled('sandbox')});
  if(req.method!=='POST')return reply({},405);
  if(Number(req.headers.get('content-length'))>100000)return reply({},413);
  try{
    const raw=await req.text();if(raw.length>100000)return reply({},413);
    const body=JSON.parse(raw);
    if(!body||typeof body!=='object')return reply({},400);
    // Pub/Sub RTDN envelopes are never trusted without a Google-signed OIDC
    // assertion for the exact configured audience and push service account.
    if(Object.hasOwn(body,'message')){
      if(origin||!await verifypush(req))return reply({},401);
      const encoded=body.message?.data;
      if(typeof encoded!=='string'||encoded.length>64000)return reply({},400);
      const notice=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))));
      if(notice.packageName!==packageName)return reply({},400);
      if(notice.testNotification)return reply({received:true});
      const token=notice.subscriptionNotification?.purchaseToken||notice.voidedPurchaseNotification?.purchaseToken;
      if(!purchaseToken(token))return reply({received:true});
      const reference=await hash(token);
      const voided=notice.voidedPurchaseNotification;
      if(voided){
        if(voided.productType!==1||voided.refundType!==1||typeof voided.orderId!=='string'||!/^GPA[.][0-9A-Za-z.-]{4,100}$/.test(voided.orderId))return reply({},400);
        client??=createPublisher(email,key);
        const latest=await client.get(token),e:Environment=Object.hasOwn(latest,'testPurchase')?'sandbox':'production';
        if(!enabled(e))return reply({},503);
        if(await rpc('ravn_google_void_order',{p_environment:e,p_original:reference,p_transaction:voided.orderId})!==true)throw Error('Unable to record refund');
        return reply({received:true});
      }
      // A new token is linked only by an authenticated app purchaser with
      // a matching obfuscated external-account ID. Push cannot create a claim.
      for(const e of ['production','sandbox'] as const){
        if(!enabled(e))continue;
        const owner=await rpc('ravn_native_store_owner',{p_provider:'google',p_environment:e,p_original:reference});
        if(owner){await sync(owner,token,e);return reply({received:true})}
      }
      return reply({received:true});
    }
    const member=await memberFrom(req);
    if(!member)return reply({},401);
    const e:Environment=body.environment==='sandbox'?'sandbox':'production';
    if(e==='sandbox'&&!testMembers.has(member.toLowerCase()))return reply({ready:false,issue:'not_test_member'},403);
    if(body.action==='preflight'){
      if(!enabled(e))return reply({ready:false});
      if(typeof body.productId!=='string'||!Object.hasOwn(products,body.productId))return reply({},400);
      await keyFromSecret(cipherSecret);
      client??=createPublisher(email,key);
      if(!validCatalogue(await client.product(body.productId),body.productId))return reply({ready:false,issue:'catalogue_not_verified'});
      if((await current(member,e)).managed)return reply({ready:false,issue:'already_subscribed'});
      if(e==='production'){
        const stripe=await rpc('ravn_billing_member',{uid:member}),native=await rpc('ravn_native_store_access',{p_member:member});
        if(stripe.customer||stripe.test_until>Date.now()/1000||native.provider)return reply({ready:false,issue:'existing_membership'});
      }
      return reply({ready:true,member,obfuscatedAccountId:await hash(member.toLowerCase())});
    }
    if(body.action==='status')return reply(await current(member,e));
    if(body.action!=='verify'||!enabled(e)||!purchaseToken(body.purchaseToken))return reply({issue:'unavailable'},403);
    // The actual product comes exclusively from Google, not the client.
    return reply(await sync(member,body.purchaseToken,e));
  }catch{return reply({issue:'unavailable'},503)}
});
