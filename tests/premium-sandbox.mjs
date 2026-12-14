// Run with Node 24. Network calls are simulated.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import vm from 'node:vm';
const read=p=>readFileSync(p,'utf8');
let amount=999,price='price_1UmRrUHzXMPHpkxjwd72Ot3Q';
let handle, owner=true, secret='sk_test_fixture', checkout=false;
const sub={customer:'cus_fixture',livemode:false,status:'active',items:{data:[{price:{id:price}}]},
 current_period_end:Date.now()/1000+3600,latest_invoice:{paid:true,currency:'gbp',amount_paid:999}};
let subscriptions=[sub];
const api=async (url,opts)=>{
 if(url.endsWith('/user'))return Response.json({id:'member',email_confirmed_at:'yes'});
 if(url.endsWith('_binding'))return Response.json(owner?'cus_fixture':null);
 if(url.endsWith('/prices/'+price))return Response.json({active:true,livemode:false,currency:'gbp',unit_amount:amount,recurring:{interval:'month',interval_count:1}});
 if(url.includes('subscriptions?'))return Response.json({data:subscriptions});
 if(url.includes('sessions?'))return Response.json({data:[]});
 if(url.endsWith('checkout/sessions')){
   assert.equal(opts.body.get('line_items[0][price]'),price);
   assert.equal(opts.body.get('customer'),'cus_fixture');
   checkout=true;
   return Response.json({livemode:false,url:'https://checkout.stripe.com/test'});
 }
 throw Error('Unexpected request');
};
function boot(){
 vm.runInNewContext(stripTypeScriptTypes(read('supabase/functions/premium-sandbox/index.ts')),{
   Deno:{env:{get:n=>n==='STRIPE_SANDBOX_SECRET_KEY'?secret:'mock'},serve:f=>handle=f},
   Response,AbortSignal,URLSearchParams,fetch:api
 });
}
boot();
const call=(action='status',plan='programmes')=>handle(new Request('https://test.invalid',{method:'POST',headers:{authorization:'Bearer fixture'},body:JSON.stringify({action,plan,price:'forged'})}));
assert.equal((await handle(new Request('https://test.invalid',{method:'POST'}))).status,401);
owner=false;assert.equal((await call()).status,403);owner=true;
assert.equal((await (await call()).json()).active,true);
assert.equal((await call('checkout')).status,409);
for(const change of [{status:'canceled'},{status:'past_due'},{latest_invoice:{paid:false}},{current_period_end:0},{customer:'different'},{livemode:true},{items:{data:[]}}]){
 subscriptions=[{...sub,...change}];
 assert.equal((await (await call()).json()).active,false);
}
subscriptions=[];
assert.equal((await call('checkout','forged')).status,400);
const catalogue={"jack":["price_1UmRr9HzXMPHpkxjZ4b9uNUk",499],"jill":["price_1UmRrJHzXMPHpkxjrNtp0MpR",499],"both":["price_1UmRrPHzXMPHpkxjQUWlhkhV",799],"programmes":["price_1UmRrUHzXMPHpkxjwd72Ot3Q",999],"premium":["price_1UmRrFHzXMPHpkxj0pLi7ViF",1499]};
const app=read('app.js');
const preview={premiumSandbox:{enabled:()=>false}};
vm.runInNewContext(app.slice(app.indexOf('const monthlyPlans'),app.indexOf('function login()'))+';this.html=membership();this.plans=monthlyPlans',preview);
assert.ok(!preview.html.includes('data-billing'));
assert.equal(preview.plans.length,5);
for(const [plan,,pence] of preview.plans){
 [price,amount]=catalogue[plan];
 assert.equal(pence,amount);
 subscriptions=[];
 checkout=false;
 assert.equal((await call('checkout',plan)).status,200);
 assert.ok(checkout);
 subscriptions=[{...sub,items:{data:[{price:{id:price}}]}}];
 const state=await (await call()).json();
 assert.equal(state.active,['programmes','premium'].includes(plan));
 assert.equal(state.paid,true);
 assert.equal((await call('checkout',plan)).status,409);
}
subscriptions=[];
secret='sk_live_fixture';boot();assert.equal((await call('checkout')).status,503);
for(const requested of [true,false]){
 let paid=false,isOwner=true;
 const context={location:{search:requested?'?billing=sandbox':''},URLSearchParams,
 community:{ownerOverview:()=>isOwner,client:{functions:{invoke:async()=>({data:{active:paid,catalogue:2}})}}},
 document:{addEventListener(){}},window:{addEventListener(){}},setInterval(){},render(){},path:()=>'/membership'};
 vm.runInNewContext(read('premium-sandbox.js')+'\n'+read('programme-access-coming-soon.js')+'\nthis.billing=premiumSandbox',context);
 assert.equal(context.programmeAllowed(),!requested);
 paid=true;await context.billing.refresh();assert.equal(context.programmeAllowed(),true);
 context.billing.reset();isOwner=false;assert.equal(context.programmeAllowed(),false);
}
console.log('Sandbox handler and programme access checks passed');
