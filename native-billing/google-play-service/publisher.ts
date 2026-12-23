// Candidate server-side Publisher adapter only. Requires a Play Console service-account grant.
// Never package this module or its credentials into the Android app.
import {packageName,purchaseToken,products,verifyGoogle,type VerifiedGoogle} from './verification.ts';
import {repbookProduct,type RepbookPublisher} from './repbook-access.ts';
type Env='production'|'sandbox';
type Receipt=Awaited<ReturnType<typeof verifyGoogle>>['records'];
const scope='https://www.googleapis.com/auth/androidpublisher';
const oauthEndpoint='https://oauth2.googleapis.com/token';
const publisher='https://androidpublisher.googleapis.com/androidpublisher/v3/applications/'+packageName+'/';
function b64(bytes:Uint8Array){return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')}
const utf8=new TextEncoder();
export interface Publisher {
  get(token:string):Promise<VerifiedGoogle>;
  acknowledge(token:string,product:string):Promise<void>;
}
export function createPublisher(email:string,privateKey:string,request:typeof fetch=fetch):Publisher&RepbookPublisher&{product(id:string):Promise<any>;repbookCatalogue():Promise<any>}{
  if(!/^[a-z0-9._-]+@[a-z0-9._-]+\.iam\.gserviceaccount\.com$/i.test(email)||!privateKey.includes('-----BEGIN PRIVATE KEY-----'))throw Error('Play service account not configured');
  let access='',expires=0;
  async function authorise(){
    if(access&&Date.now()<expires-60000)return access;
    const now=Math.floor(Date.now()/1000);
    const keyData=privateKey.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,'');
    const key=await crypto.subtle.importKey('pkcs8',Uint8Array.from(atob(keyData),x=>x.charCodeAt(0)),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
    const message=b64(utf8.encode(JSON.stringify({alg:'RS256',typ:'JWT'})))+'.'+b64(utf8.encode(JSON.stringify({iss:email,scope,aud:oauthEndpoint,iat:now,exp:now+3600})));
    const signature=b64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,utf8.encode(message))));
    const r=await request(oauthEndpoint,{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:message+'.'+signature}),redirect:'error',signal:AbortSignal.timeout(10000)});
    if(!r.ok)throw Error('Play authorization unavailable');
    const result=await r.json();
    if(typeof result.access_token!=='string'||!Number.isFinite(result.expires_in)||result.expires_in<=0)throw Error('Invalid Play authorization');
    access=result.access_token;expires=Date.now()+Math.min(result.expires_in,3600)*1000;return access;
  }
  async function call(path:string,method:'GET'|'POST'){
    const auth=await authorise();
    const r=await request(publisher+path,{method,headers:{Authorization:'Bearer '+auth,...(method==='POST'?{'Content-Type':'application/json'}:{})},body:method==='POST'?'{}':undefined,redirect:'error',signal:AbortSignal.timeout(15000)});
    if(!r.ok)throw Error('Play subscription verification unavailable');
    return r;
  }
  return {
    async repbookCatalogue(){return (await call('oneTimeProducts/'+encodeURIComponent(repbookProduct),'GET')).json()},
    async getRepbook(token){if(!purchaseToken(token))throw Error('Invalid purchase token');return (await call('purchases/productsv2/tokens/'+encodeURIComponent(token),'GET')).json()},
    async acknowledgeRepbook(token){if(!purchaseToken(token))throw Error('Invalid purchase token');await call('purchases/products/'+encodeURIComponent(repbookProduct)+'/tokens/'+encodeURIComponent(token)+':acknowledge','POST')},
    async product(id){if(!Object.hasOwn(products,id))throw Error('Invalid plan');return (await call('subscriptions/'+encodeURIComponent(id),'GET')).json()},
    async get(token){if(!purchaseToken(token))throw Error('Invalid purchase token');return (await call('purchases/subscriptionsv2/tokens/'+encodeURIComponent(token),'GET')).json()},
    async acknowledge(token,product){if(!purchaseToken(token)||!Object.hasOwn(products,product))throw Error('Invalid purchase acknowledgement');await call('purchases/subscriptions/'+encodeURIComponent(product)+'/tokens/'+encodeURIComponent(token)+':acknowledge','POST')}
  }
}
// persist MUST use the service-only receipt RPC and a private encrypted token vault,
// check unique account ownership, and atomically protect original/transaction replays.
// A failed receipt write can never cause acknowledgement or activation.
export async function reconcile(publisher:Publisher,input:{member:string,token:string,environment:Env},persist:(record:Receipt,token:string)=>Promise<boolean>){
  const check=async()=>{const observed=Date.now();const receipt=await publisher.get(input.token);const verified=await verifyGoogle(receipt,{...input,observed});return {...verified,managed:!['SUBSCRIPTION_STATE_EXPIRED','SUBSCRIPTION_STATE_PENDING_PURCHASE_CANCELED'].includes(receipt.subscriptionState||'')};};
  let verified=await check();
  if(!await persist(verified.records,input.token))throw Error('Purchase not linked');
  if(verified.needsAcknowledgement){
    const product=verified.product!;
    await publisher.acknowledge(input.token,product);
    const fresh=await check();
    if(fresh.product!==product||fresh.needsAcknowledgement||!fresh.records.p_active)throw Error('Purchase acknowledgement not confirmed');
    verified=fresh;
    if(!await persist(verified.records,input.token))throw Error('Purchase activation unavailable');
  }
  return {verified:true,managed:verified.managed,active:verified.records.p_active,tier:verified.records.p_tier,ends:Date.parse(verified.records.p_ends)/1000,environment:input.environment};
}
