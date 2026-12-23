// Android-only preparation. No live checkout until authenticated, atomic reservation,
// server Publisher access, verified catalogue, and refund notifications are deployed.
// https://developers.google.com/android-publisher/api-ref/rest/v3/purchases.productsv2
import {hash,packageName,purchaseToken,uuid} from './verification.ts';
export const repbookProduct='com.ravnsouth.repbook.access';
export const accessOption='permanent-access';
export type Environment='production'|'sandbox';
type AccessStatus={required?:boolean,grandfathered?:boolean,paid?:boolean,access?:boolean,fee_pence?:number,recurring?:boolean};
export function eligibleForNewAccess(status:AccessStatus|undefined,openCheckout:boolean){
  // Deny on incomplete status, a prior entitlement from ANY platform, or in-flight checkout.
  return status?.required===true&&status.grandfathered===false&&status.paid===false&&status.access===false&&status.fee_pence===499&&status.recurring===false&&openCheckout===false;
}
type Price={currencyCode?:string,units?:string,nanos?:number};
type Option={purchaseOptionId?:string,state?:string,buyOption?:{multiQuantityEnabled?:boolean},rentOption?:object,regionalPricingAndAvailabilityConfigs?:{regionCode?:string,availability?:string,price?:Price}[]};
export function validRepbookCatalogue(item:{packageName?:string,productId?:string,purchaseOptions?:Option[]}){
  if(item.packageName!==packageName||item.productId!==repbookProduct||!Array.isArray(item.purchaseOptions))return false;
  const options=item.purchaseOptions.filter(o=>o.state==='ACTIVE');
  if(options.length!==1)return false;
  const option=options[0];
  if(option.purchaseOptionId!==accessOption||!option.buyOption||option.rentOption||option.buyOption.multiQuantityEnabled===true)return false;
  const gb=option.regionalPricingAndAvailabilityConfigs?.filter(c=>c.regionCode==='GB'&&c.availability==='AVAILABLE');
  if(gb?.length!==1)return false;
  const p=gb[0].price;
  return p?.currencyCode==='GBP'&&p.units==='4'&&p.nanos===990000000;
}
type ProductLine={productId?:string,productOfferDetails?:{purchaseOptionId?:string,offerId?:string,rentOfferDetails?:object,preorderOfferDetails?:object,quantity?:number,refundableQuantity?:number,consumptionState?:string}};
export type ProductReceipt={productLineItem?:ProductLine[],purchaseStateContext?:{purchaseState?:string},testPurchaseContext?:{fopType?:string},orderId?:string,obfuscatedExternalAccountId?:string,obfuscatedExternalProfileId?:string,purchaseCompletionTime?:string,acknowledgementState?:string};
export type Expected={member:string,token:string,environment:Environment,observed:number,attempt:string};
export async function verifyRepbookPurchase(receipt:ProductReceipt,expected:Expected){
  const {member,token,environment,observed,attempt}=expected;
  if(!uuid.test(member)||!purchaseToken(token)||!Number.isSafeInteger(observed)||!uuid.test(attempt)||receipt.obfuscatedExternalAccountId!==await hash(member.toLowerCase())||receipt.obfuscatedExternalProfileId!==await hash(attempt.toLowerCase()))throw Error('Purchase/account/checkout binding mismatch');
  const actualEnv=Object.hasOwn(receipt,'testPurchaseContext')?'sandbox':'production';
  if(actualEnv!==environment||(actualEnv==='sandbox'&&receipt.testPurchaseContext?.fopType!=='TEST'))throw Error('Purchase environment mismatch');
  if(!Array.isArray(receipt.productLineItem)||receipt.productLineItem.length!==1)throw Error('Unexpected item quantity');
  const line=receipt.productLineItem[0],offer=line.productOfferDetails,state=receipt.purchaseStateContext?.purchaseState;
  if(line.productId!==repbookProduct||!offer||offer.purchaseOptionId!==accessOption||offer.offerId||offer.rentOfferDetails||offer.preorderOfferDetails||offer.quantity!==1||!['PURCHASED','PENDING','CANCELLED'].includes(state||''))throw Error('Not the permanent Repbook access product');
  if(!['CONSUMPTION_STATE_YET_TO_BE_CONSUMED','CONSUMPTION_STATE_CONSUMED'].includes(offer.consumptionState||'')||![0,1].includes(offer.refundableQuantity??-1))throw Error('Unverified item state');
  if(state==='PURCHASED'){const time=Date.parse(receipt.purchaseCompletionTime||'');if(!Number.isFinite(time)||time>observed+300000||!receipt.orderId||!/^GPA\.[0-9A-Za-z.-]{4,100}$/.test(receipt.orderId))throw Error('Unverified paid order');}
  const paid=state==='PURCHASED'&&offer.refundableQuantity===1&&offer.consumptionState==='CONSUMPTION_STATE_YET_TO_BE_CONSUMED';
  const acknowledged=receipt.acknowledgementState==='ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED',needsAcknowledgement=paid&&receipt.acknowledgementState==='ACKNOWLEDGEMENT_STATE_PENDING';
  if(paid&&!acknowledged&&!needsAcknowledgement)throw Error('Invalid acknowledgement state');
  return {paid,needsAcknowledgement,order:receipt.orderId??'',records:{p_provider:'google',p_environment:environment,p_reference:await hash(token),p_member:member,p_active:paid&&acknowledged,p_observed:new Date(observed).toISOString()}};
}
type Verified=Awaited<ReturnType<typeof verifyRepbookPurchase>>;
export interface RepbookPublisher{getRepbook(token:string):Promise<ProductReceipt>;acknowledgeRepbook(token:string):Promise<void>}
// persist must atomically bind a server-created reservation and receipt to the member
// in a private token vault; a successful write is required BEFORE acknowledgement.
// Never consume the product. Refunded/consumed/cancelled receipts remain inactive.
export async function reconcileRepbook(publisher:RepbookPublisher,input:Omit<Expected,'observed'>,persist:(proof:Verified)=>Promise<boolean>){
  const check=async()=>verifyRepbookPurchase(await publisher.getRepbook(input.token),{...input,observed:Date.now()});
  let verified=await check();
  if(!await persist(verified))throw Error('Receipt link rejected');
  if(verified.needsAcknowledgement){
    const order=verified.order;
    await publisher.acknowledgeRepbook(input.token);
    verified=await check();
    if(verified.order!==order||verified.needsAcknowledgement||!verified.records.p_active)throw Error('Acknowledgement not confirmed');
    if(!await persist(verified))throw Error('Verified receipt write rejected');
  }
  return {verified:true,active:verified.records.p_active,environment:input.environment};
}
