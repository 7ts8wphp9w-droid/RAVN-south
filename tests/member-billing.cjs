const assert=require('node:assert/strict');
let handler,enabled=true,customer='cus_A',refund=0,plan='premium',calls=0,auth=true,portal=true;
global.Deno={env:{get:n=>n==='STRIPE_LIVE_SECRET_KEY'?'sk_live_mock':'mock'},serve:f=>handler=f};
global.fetch=async (url,options)=>{
 const ok=data=>Response.json(data)
 if(url.includes('auth/v1'))return auth?ok({id:'u',email_confirmed_at:'today',email:'mock@example.invalid'}):new Response('',{status:401});
 if(url.includes('ravn_billing_member'))return ok({customer,enabled});
 if(url.includes('ravn_paid_coach'))return ok('ok');
 if(url.includes('billing_portal/configurations'))return ok({data:[{features:{subscription_cancel:{enabled:portal}}}]});
 if(url.includes('subscriptions?'))return ok({has_more:false,data:plan?[{customer,status:'active',livemode:true,metadata:{ravn_plan:plan},items:{data:[{price:{unit_amount:plan==='premium'?1999:499,currency:'gbp',recurring:{interval:'month',interval_count:1}},quantity:1}]},latest_invoice:{status:'paid',customer,amount_paid:plan==='premium'?1999:499,charge:{customer,paid:true,amount_refunded:refund}},current_period_start:Date.now()/1000-100,current_period_end:Date.now()/1000+500}]:[]});
 if(url.includes('checkout/sessions?'))return ok({data:[]});
 if(url.endsWith('checkout/sessions'))return ok({url:'https://checkout.stripe.com/'+options.body.get('line_items[0][price_data][unit_amount]'),livemode:true});
 if(url.includes('moderations'))return ok({results:[{flagged:false}]});
 if(url.endsWith('responses')){calls++;return ok({status:'completed',output:[{type:'message',content:[{type:'output_text',text:'mock'}]}]})}
 throw Error(url)
};
new Function(require('node:module').stripTypeScriptTypes(require('fs').readFileSync('supabase/functions/member-billing/index.ts','utf8')))();
async function run(action,coach='jack',item='premium'){
 const r=await handler(new Request('https://example.invalid',{method:'POST',headers:{authorization:'Bearer mock'},body:JSON.stringify({action,coach,plan:item,message:'hello'})}));
 return [r.status,await r.json()]
}
(async()=>{
 auth=false;assert.equal((await run('ask'))[0],401);auth=true;
 assert.equal((await run('ask'))[1].answer,'mock');refund=1;assert.equal((await run('ask'))[1].issue,'denied');refund=0;
 plan='jack';assert.equal((await run('ask','jill'))[1].issue,'denied');assert.equal((await run('checkout'))[0],409);
 plan=null;assert.equal((await run('ask'))[1].issue,'denied');assert.equal(calls,1);
 for(const [id,cost] of Object.entries({jack:499,jill:499,both:799,programmes:999,premium:1999}))assert.equal((await run('checkout','jack',id))[1].url,'https://checkout.stripe.com/'+cost)
 enabled=false;assert.equal((await run('checkout'))[0],403);console.log('pass')
})()