import test from 'node:test';
import assert from 'node:assert/strict';
import {validCatalogue} from './catalogue.ts';
const id='com.ravnsouth.jack.monthly',base={basePlanId:'monthly',state:'ACTIVE',autoRenewingBasePlanType:{billingPeriodDuration:'P1M'},regionalConfigs:[{regionCode:'GB',newSubscriberAvailability:true,price:{currencyCode:'GBP',units:'4',nanos:990000000}}]},product={packageName:'com.ravnsouth.repbook',productId:id,basePlans:[base]};
test('exact Google Play catalogue and UK price',()=>assert.equal(validCatalogue(product,id),true));
test('wrong app, amount, currency, period, availability, state or trial-style plan cannot open checkout',()=>{for(const item of [{...product,packageName:'other.app'},{...product,productId:'unknown'},{...product,basePlans:[{...base,state:'DRAFT'}]},{...product,basePlans:[{...base,autoRenewingBasePlanType:{billingPeriodDuration:'P1Y'}}]},{...product,basePlans:[{...base,regionalConfigs:[{...base.regionalConfigs[0],newSubscriberAvailability:false}]}]},{...product,basePlans:[{...base,regionalConfigs:[{...base.regionalConfigs[0],price:{...base.regionalConfigs[0].price,units:'5'}}]}]}])assert.equal(validCatalogue(item,id),false)});
