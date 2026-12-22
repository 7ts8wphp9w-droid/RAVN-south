const assert=require('node:assert/strict'), crypto=require('node:crypto'), fs=require('node:fs');
let handler,mutations=[],known=true,refund=0,held=false;
global.Deno={env:{get:n=>n==='STRIPE_LIVE_SECRET_KEY'?'sk_live_mock':n==='STRIPE_MEMBER_WEBHOOK_SECRET'?'':'mock'},serve:f=>handler=f};
global.fetch=async(url,opts)=>{
 const ok=d=>Response.json(d), payload=opts?.body?JSON.parse(opts.body):{};
 if(url.endsWith('/ravn_member_webhook_secret'))return ok('whsec_mock');
 if(url.endsWith('/ravn_stripe_member_known'))return ok(known);
 if(url.endsWith('/ravn_stripe_charge_on_hold'))return ok(held);
 if(url.endsWith('/ravn_stripe_risk_hold')){held=true;return ok(null)}
 if(url.endsWith('/ravn_stripe_member_sync')){mutations.push(payload);return ok('synced')}
 if(url.includes('/charges/'))return ok({customer:'cus_A',livemode:true});
 if(url.includes('/subscriptions?'))return ok({data:[{id:'sub_A',customer:'cus_A',status:'active',livemode:true,metadata:{ravn_plan:'premium'},items:{data:[{quantity:1,price:{id:'price_1UpXr7HqdH1WX4uvhGDafw6N',unit_amount:1999,currency:'gbp',recurring:{interval:'month',interval_count:1}}}]},latest_invoice:{status:'paid',customer:'cus_A',amount_paid:1999,charge:{id:'ch_A',paid:true,customer:'cus_A',amount_refunded:refund}},current_period_start:Date.now()/1000-100,current_period_end:Date.now()/1000+500}],has_more:false});
 throw Error(url);
};
new Function(require('node:module').stripTypeScriptTypes(fs.readFileSync('supabase/functions/stripe-member-webhook/index.ts','utf8')))();
async function send(type,object,valid=true,live=true,ts=Math.floor(Date.now()/1000)){
 const raw=JSON.stringify({id:'evt_A',type,livemode:live,data:{object}}),signature=crypto.createHmac('sha256',valid?'whsec_mock':'wrong').update(ts+'.'+raw).digest('hex');
 return handler(new Request('https://example.invalid',{method:'POST',headers:{'stripe-signature':'t='+ts+',v1='+signature},body:raw}));
}
(async()=>{
 assert.equal((await send('invoice.paid',{customer:'cus_A'},false)).status,400);
 assert.equal((await send('invoice.paid',{customer:'cus_A'},true,true,0)).status,400);
 assert.equal((await send('invoice.paid',{customer:'cus_A'},true,false)).status,200);
 assert.equal(mutations.length,0);
 known=false;await send('invoice.paid',{customer:'cus_A'});assert.equal(mutations.length,0);known=true;
 assert.equal((await send('invoice.paid',{customer:'cus_A'})).status,200);assert.equal(mutations.at(-1).plan,'premium');
 refund=1999;await send('charge.refunded',{customer:'cus_A'});assert.equal(mutations.at(-1).plan,null);refund=0;
 await send('radar.early_fraud_warning.created',{charge:'ch_A'});assert.equal(mutations.at(-1).plan,null);assert.equal(held,true);
 console.log('webhook checks pass');
})();