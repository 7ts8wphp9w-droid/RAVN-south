import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {stripTypeScriptTypes} from 'node:module';
let handler,gate='ok',calls=0,enabled='',auth=true,flag=false;
const env={SUPABASE_URL:'https://test.local',RAVN_COACH_API_KEY:'fake'};
const request=async(url,opts)=>{
 if(url.includes('/auth/'))return Response.json({id:'abc',email_confirmed_at:'ok'},{status:auth?200:401});
 if(url.includes('ravn_coach_gate')){
 const b=JSON.parse(opts.body);assert.equal(b.p_member,'abc');assert(!('plan'in b));return Response.json(gate)}
 calls++;
 if(url.endsWith('/moderations'))return Response.json({results:[{flagged:flag}]});
 assert(url.endsWith('/responses'));
 const b=JSON.parse(opts.body);assert.equal(b.store,false);assert.equal(b.max_output_tokens,500);
 return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:'ok'}]}]});
};
vm.runInNewContext(stripTypeScriptTypes(fs.readFileSync('supabase/functions/coach-access/index.ts','utf8')),{Response,TextEncoder,AbortSignal,fetch:request,Deno:{env:{get:k=>k==='RAVN_COACH_ENABLED'?enabled:env[k]},serve:f=>handler=f}});
const ask=async (extra={},origin='capacitor://localhost')=>handler(new Request('https://test.local',{method:'POST',headers:{origin,authorization:'Bearer test'},body:JSON.stringify({message:'Hello',coach:'jack',action:'ask',plan:'premium',...extra})}));
assert.equal((await (await ask()).json()).issue,'disabled');enabled='yes';
auth=false;assert.equal((await ask()).status,401);auth=true;
assert.equal((await ask({},'https://other.example')).status,403);
for(gate of ['denied','day','month','slow','capacity'])assert.equal((await (await ask()).json()).issue,gate);
gate='ok';
assert.equal((await (await ask({action:'status'})).json()).active,true);
assert.equal((await (await ask({message:'x'.repeat(351)})).json()).issue,'invalid');
assert.equal(calls,0);
for(const origin of ['https://ravnsouth.com','https://localhost','capacitor://localhost'])assert.equal((await (await ask({coach:'jill'},origin)).json()).answer,'ok');
assert.equal(calls,9);flag=true;await ask();assert.equal(calls,10);
console.log('Passed: disabled, authentication, origins, verified limits, moderation, web and native requests');
