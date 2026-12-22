const assert=require('node:assert/strict');
let handler,enabled=true,customer='cus_A',refund=0,plan='premium',calls=0,auth=true,portal=true;
const priceIds={"jack":"price_1UpXswHqdH1WX4uvxY6c4xnk","jill":"price_1UpXsyHqdH1WX4uv98pwG6tM","both":"price_1UpXt0HqdH1WX4uvXPkdm4KJ","programmes":"price_1UpXt3HqdH1WX4uvSuaHJypc","premium":"price_1UpXr7HqdH1WX4uvhGDafw6N"};
let held=false,syncs=0;
global.Deno={env:{get:n=>n==='STRIPE_LIVE_SECRET_KEY'?'sk_live_mock':'mock'},serve:f=>handler=f};
global.fetch=async (url,options)=>{
 const ok=data=>Response.json(data)
 if(url.includes('auth/v1'))return auth?ok({id:'u',email_confirmed_at:'today',email:'mock@example.invalid'}):new Response('',{status:401});
 if(url.includes('ravn_billing_member'))return ok({customer,enabled});
 if(url.includes('ravn_member_webhook_secret'))return ok('whsec_mock');
 if(url.includes('ravn_stripe_charge_on_hold'))return ok(held);
 if(url.includes('ravn_stripe_member_sync')){syncs++;return ok('synced')}
 if(url.includes('ravn_paid_coach'))return ok('ok');
 if(url.includes('billing_portal/configurations'))return ok({data:[{features:{subscription_cancel:{enabled:portal}}}]});
 if(url.includes('subscriptions?'))return ok({has_more:false,data:plan?[{customer,status:'active',livemode:true,metadata:{ravn_plan:plan},items:{data:[{price:{id:priceIds[plan],unit_amount:plan==='premium'?1999:499,currency:'gbp',recurring:{interval:'month',interval_count:1}},quantity:1}]},latest_invoice:{status:'paid',customer,amount_paid:plan==='premium'?1999:499,charge:{id:'ch_A',customer,paid:true,amount_refunded:refund}},current_period_start:Date.now()/1000-100,current_period_end:Date.now()/1000+500}]:[]});
 if(url.includes('checkout/sessions?'))return ok({data:[]});
 if(url.endsWith('checkout/sessions')){assert.equal(options.body.get('managed_payments[enabled]'),'false');assert.equal(options.body.get('automatic_tax[enabled]'),'false');assert.equal(options.body.get('adaptive_pricing[enabled]'),'false');return ok({url:'https://checkout.stripe.com/'+options.body.get('line_items[0][price]'),livemode:true})}
 if(url.includes('moderations'))return ok({results:[{flagged:false}]});
 if(url.endsWith('responses')){calls++;return ok({status:'completed',output:[{type:'message',content:[{type:'output_text',text:'mock'}]}]})}
 throw Error(url)
};
new Function(require('node:module').stripTypeScriptTypes(require('fs').readFileSync('native-billing/backend/member-billing-candidate.ts','utf8')))();
async function run(action,coach='jack',item='premium'){
 const r=await handler(new Request('https://example.invalid',{method:'POST',headers:{authorization:'Bearer mock'},body:JSON.stringify({action,coach,plan:item,message:'hello'})}));
 return [r.status,await r.json()]
}
(async()=>{
 auth=false;assert.equal((await run('ask'))[0],401);auth=true;
 assert.equal((await run('ask'))[1].answer,'mock');refund=1;assert.equal((await run('ask'))[1].issue,'denied');refund=0;held=true;assert.equal((await run('ask'))[1].issue,'denied');held=false;assert.ok(syncs>0);
 plan='jack';assert.equal((await run('ask','jill'))[1].issue,'denied');assert.equal((await run('checkout'))[0],409);
 plan=null;assert.equal((await run('ask'))[1].issue,'denied');assert.equal(calls,1);
 for(const [id,price] of Object.entries(priceIds))assert.equal((await run('checkout','jack',id))[1].url,'https://checkout.stripe.com/'+price)
 enabled=false;assert.equal((await run('checkout'))[0],403);console.log('pass')
})()
