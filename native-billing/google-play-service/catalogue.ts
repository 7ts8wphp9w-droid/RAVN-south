import {packageName,products} from './verification.ts';
const ukPrices:Record<string,number>={jack:499,jill:499,both:799,programmes:999,premium:1999};
type Price={currencyCode?:string,units?:string,nanos?:number};
type BasePlan={basePlanId?:string,state?:string,autoRenewingBasePlanType?:{billingPeriodDuration?:string},regionalConfigs?:{regionCode?:string,newSubscriberAvailability?:boolean,price?:Price}[],prepaidBasePlanType?:object,installmentsBasePlanType?:object};
export function validCatalogue(item:{packageName?:string,productId?:string,basePlans?:BasePlan[]},productId:string){
  const tier=products[productId];
  if(!tier||item.packageName!==packageName||item.productId!==productId||!Array.isArray(item.basePlans))return false;
  const plans=item.basePlans.filter(x=>x.basePlanId==='monthly'&&x.state==='ACTIVE'&&x.autoRenewingBasePlanType?.billingPeriodDuration==='P1M'&&!x.prepaidBasePlanType&&!x.installmentsBasePlanType);
  if(plans.length!==1)return false;
  const gb=plans[0].regionalConfigs?.filter(x=>x.regionCode==='GB'&&x.newSubscriberAvailability===true);
  if(gb?.length!==1)return false;
  const price=gb[0].price;
  return price?.currencyCode==='GBP'&&typeof price.units==='string'&&/^\d+$/.test(price.units)&&Number.isInteger(price.nanos||0)&&Number(price.units)*100+(price.nanos||0)/10000000===ukPrices[tier];
}
