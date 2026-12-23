// A Google Play receipt is accepted only after a server-to-server Publisher API read.
// Nothing from a device except its authenticated user and opaque purchase token is trusted.
export const packageName='com.ravnsouth.repbook';
export const products=Object.freeze(Object.fromEntries(['jack','jill','both','programmes','premium'].map(t=>[`com.ravnsouth.${t}.monthly`,t])));
export const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function hash(value:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),x=>x.toString(16).padStart(2,'0')).join('')}
export function purchaseToken(value:unknown):value is string{return typeof value==='string'&&value.length>=1&&value.length<=4096&&!/[\s\x00-\x1f\x7f]/.test(value)}
type Line={productId?:string,expiryTime?:string,latestSuccessfulOrderId?:string,autoRenewingPlan?:object,offerDetails?:{basePlanId?:string,offerId?:string},prepaidPlan?:object};
export type VerifiedGoogle={kind?:string,startTime?:string,subscriptionState?:string,acknowledgementState?:string,externalAccountIdentifiers?:{obfuscatedExternalAccountId?:string},testPurchase?:object,lineItems?:Line[],linkedPurchaseToken?:string};
const supported=new Set(['SUBSCRIPTION_STATE_ACTIVE','SUBSCRIPTION_STATE_CANCELED','SUBSCRIPTION_STATE_IN_GRACE_PERIOD','SUBSCRIPTION_STATE_ON_HOLD','SUBSCRIPTION_STATE_PAUSED','SUBSCRIPTION_STATE_EXPIRED','SUBSCRIPTION_STATE_PENDING','SUBSCRIPTION_STATE_PENDING_PURCHASE_CANCELED']);
export async function verifyGoogle(receipt:VerifiedGoogle,expected:{member:string,token:string,environment:'production'|'sandbox',observed:number}){
  const {member,token,environment,observed}=expected;
  if(!uuid.test(member)||!purchaseToken(token)||!Number.isSafeInteger(observed)||receipt.externalAccountIdentifiers?.obfuscatedExternalAccountId!==await hash(member.toLowerCase()))throw Error('Account binding mismatch');
  const remoteEnvironment=Object.hasOwn(receipt,'testPurchase')?'sandbox':'production';
  if(remoteEnvironment!==environment)throw Error('Environment mismatch');
  if(!Array.isArray(receipt.lineItems)||receipt.lineItems.length!==1)throw Error('Ambiguous subscription line items');
  const line=receipt.lineItems[0],product=line.productId,tier=product&&products[product],state=receipt.subscriptionState;
  if(!tier||!state||!supported.has(state)||!line.autoRenewingPlan||line.prepaidPlan||line.offerDetails?.basePlanId!=='monthly'||line.offerDetails.offerId||receipt.linkedPurchaseToken)throw Error('Unsupported subscription plan or replacement');
  const expiry=Date.parse(line.expiryTime||''),originalStart=Date.parse(receipt.startTime||''),order=line.latestSuccessfulOrderId;
  if(!Number.isFinite(expiry)||!Number.isFinite(originalStart)||!order||!/^GPA\.[0-9A-Za-z.-]{4,100}$/.test(order)||expiry<=originalStart||originalStart>observed+300000)throw Error('Invalid paid period');
  // The Publisher API reports the original start and current expiry. Bound the
  // current monthly entitlement to at most a month without inventing a new renewal.
  const starts=Math.max(originalStart,expiry-31*86400000);
  if(starts>observed+300000)throw Error('Unsupported future entitlement');
  const paid=(state==='SUBSCRIPTION_STATE_ACTIVE'||state==='SUBSCRIPTION_STATE_CANCELED')&&starts<=observed&&expiry>observed;
  const acknowledged=receipt.acknowledgementState==='ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED';
  const needsAcknowledgement=paid&&receipt.acknowledgementState==='ACKNOWLEDGEMENT_STATE_PENDING';
  if(!acknowledged&&!needsAcknowledgement&&paid)throw Error('Unknown acknowledgement state');
  return {product,needsAcknowledgement,records:{p_provider:'google',p_environment:environment,p_member:member,p_original:await hash(token),p_transaction:order,p_tier:tier,p_starts:new Date(starts).toISOString(),p_ends:new Date(expiry).toISOString(),p_active:paid&&acknowledged,p_observed:new Date(observed).toISOString()}};
}
