const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs');
let handler, record={}, refs=[], refreshOk=true, reservations=0, aiCalls=0;
const uid='12345678-1234-1234-1234-123456789abc';
global.Deno={env:{get:n=>n==='RAVN_NATIVE_MEMBER_ACCESS_READY'?'true':n==='STRIPE_LIVE_SECRET_KEY'?'rk_live_mock':'mock'},serve:f=>handler=f};
global.fetch=async(url,options)=>{
 const ok=data=>Response.json(data);
 if(url.includes('/auth/v1/user'))return ok({id:uid,email_confirmed_at:'today',email:'mock@example.invalid'});
 if(url.includes('ravn_billing_member'))return ok({customer:null,enabled:true});
 if(url.includes('ravn_member_webhook_secret'))return ok('mock');
 if(url.includes('ravn_native_store_access'))return ok(record);
 if(url.includes('ravn_native_store_refs'))return ok(refs);
 if(url.includes('/functions/v1/apple-member-billing'))return refreshOk?ok({ready:true}):new Response('',{status:503});
 if(url.includes('ravn_native_paid_coach')){reservations++;return ok('ok')}
 if(url.includes('moderations'))return ok({results:[{flagged:false}]});
 if(url.endsWith('responses')){aiCalls++;return ok({status:'completed',output:[{type:'message',content:[{type:'output_text',text:'mock reply'}]}]})}
 throw Error('Unexpected mock request');
};
new Function(require('node:module').stripTypeScriptTypes(fs.readFileSync('native-billing/backend/member-billing-candidate.ts','utf8')))();
async function run(action,coach='jack'){
 const r=await handler(new Request('https://example.invalid',{method:'POST',headers:{authorization:'Bearer mock'},body:JSON.stringify({action,coach,plan:'premium',message:'hello'})}));
 return [r.status,await r.json()];
}
test('native verified status and AI access; no Stripe checkout for existing Apple member',async()=>{
 record={provider:'apple',tier:'premium',fresh:true,ends:Math.round(Date.now()/1000)+3600};refs=[{original_ref:'101'}];
 assert.equal((await run('status'))[1].tier,'premium');
 assert.equal((await run('status'))[1].provider,'apple');
 assert.equal((await run('checkout'))[0],409);
 assert.equal((await run('ask'))[1].answer,'mock reply');
 assert.equal(reservations,1);assert.equal(aiCalls,1);
 record={...record,tier:'programmes'};
 assert.equal((await run('ask'))[1].answer,undefined);assert.equal(reservations,1);
});
test('stale records fail closed if Apple status cannot refresh',async()=>{
 record={provider:'apple',tier:'premium',fresh:false,ends:Math.round(Date.now()/1000)+3600};refreshOk=false;
 assert.equal((await run('status'))[1].tier,'');assert.equal((await run('checkout'))[0],409);
 assert.equal((await run('ask'))[1].answer,undefined);assert.equal(reservations,1);
});
test('no verified receipt means no paid membership or AI reservation',async()=>{
 record={};refs=[];refreshOk=true;assert.equal((await run('status'))[1].managed,false);
 assert.equal((await run('ask'))[1].answer,undefined);assert.equal(reservations,1);
});
