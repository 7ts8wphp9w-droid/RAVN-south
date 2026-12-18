const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
(async()=>{let b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
let p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];
p.setDefaultTimeout(4000);p.on('pageerror',e=>errors.push(e.message));
await p.route('**/*',async r=>{let url=new URL(r.request().url());if(url.origin!=='https://ravnsouth.com')return r.abort();let file=path.join(process.cwd(),url.pathname==='/'?'index.html':url.pathname);if(fs.existsSync(file)&&fs.statSync(file).isFile())return r.fulfill({path:file});return r.fulfill({status:404})});
await p.goto('https://ravnsouth.com/#/advertise',{waitUntil:'domcontentloaded'});await p.waitForTimeout(400);
console.log(errors,await p.evaluate(()=>[document.body.innerText.slice(0,120),document.documentElement.scrollWidth,innerWidth]));
assert.equal(await p.locator('[data-plan-id]').count(),6);
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await p.locator('[data-plan-id="reel"]').click();
await p.goto('about:blank');await p.setContent('<main></main>');
await p.addStyleTag({path:'advertise.css'});
await p.evaluate(()=>{window.esc=x=>String(x).replaceAll('<','&lt;');window.calls=[];window.community={identity:()=>1,client:{rpc:async(n,{op,args})=>{calls.push([op,args]);return {data:op==='dashboard'?{submissions:true,campaigns:[],test:true}:op==='serve'?{ads:[{id:'a',brand:'Example',headline:'<img onerror=bad>',copy:'Trial',package:'gym',destination:'https://example.org',ends:'2090-01-01'}]}:{}}}}}});
await p.addScriptTag({path:'advertising.js'});
await p.evaluate(async()=>{document.querySelector('main').innerHTML=ravnAds.page();await ravnAds.load()});
await p.locator('[data-plan-id="gym"]').click();
for(const [name,value] of Object.entries({brand:'Example',headline:'Free trial',copy:'Come along',destination:'https://gym.example'}))await p.fill('[name="'+name+'"]',value);
await p.check('[name="terms"]');await p.click('button[type=submit]');await p.getByText(/Submitted for review/).waitFor();
await p.evaluate(async()=>{document.querySelector('main').innerHTML=ravnAds.slots(Array(18).fill('item'),x=>'<div>'+x+'</div>','feed');await ravnAds.load()});
assert.equal(await p.locator('.rs-ad-slot').count(),2);assert.equal(await p.locator('.rs-sponsor img').count(),0);
await p.waitForTimeout(1200);await p.getByText('Report ad').click();
assert.deepEqual(await p.evaluate(()=>calls.map(x=>x[0])),['dashboard','submit','dashboard','serve','view','report']);
assert.deepEqual(errors,[]);console.log('PASS: mobile page, campaign form, spacing, safe rendering, visible views and report')
}finally{await b.close()}})()
