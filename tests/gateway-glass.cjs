const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const dir=process.cwd();
const read=f=>fs.readFileSync(dir+'/'+f,'utf8');
const gateway=read('index.html').match(/<style>\s*\/\* Entrance only:[\s\S]*?<\/style>/)?.[0].replace(/^<style>|<\/style>$/g,'');
assert.ok(gateway,'Missing entrance theme');
(async()=>{
 const b=await chromium.launch({headless:true,args:['--no-sandbox']});
 for(const width of [320,375,390,430,800]){
  // Use actual gateway code with a test-only auth stub, no live signup or backend.
  for(const route of ['/','/signup','/login']){
   const page=await b.newPage({viewport:{width,height:844}});
   const html='<html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+['styles.css','repbook.1809c2f0.css','member-safety.css'].map(read).concat(gateway).join('\n')+'</style></head><body><div id="app"></div><script>let render=()=>{};let recoveryRedirect=false;let s={};let defaults={};let path=()=>'+JSON.stringify(route)+';let pageBack=()=>"";let onJournal=()=>false;let navto=()=>{};let save=()=>{};let community={clear(){},recordReferralOpen(){return Promise.resolve()},client:{auth:{onAuthStateChange(cb){cb("INITIAL_SESSION",null)}}}};let premiumSandbox={reset(){}};let memberBilling={reset(){}};</script><script>'+read('member-entrance.js')+'</script></body></html>';
   await page.setContent(html);
   await page.waitForSelector('.gate-primary');
   const results=await page.evaluate(()=>Array.from(document.querySelectorAll('.gate .gate-primary,.gate .gate-secondary,.gate-brand > .mini > a[href="#/contact"],.gate-welcome .gate-book strong')).map(el=>{const cs=getComputedStyle(el),r=el.getBoundingClientRect();return {text:el.textContent.trim(),bg:cs.backgroundImage,color:cs.color,shadow:cs.boxShadow,blur:cs.backdropFilter,height:r.height,left:r.left,right:r.right,opacity:cs.opacity};}));
   for(const r of results){
    assert(r.bg.includes('linear-gradient'),JSON.stringify(r));
    assert(r.color==='rgb(247, 239, 250)',JSON.stringify(r));
    assert(r.blur.includes('blur(16px)'),JSON.stringify(r));
    assert(r.height>=44 && r.left>=0 && r.right<=width+1,JSON.stringify(r));
    assert(r.opacity==='1',JSON.stringify(r));
   }
   if(route==='/signup'){
    assert(results.some(r=>r.text==='Create free account'));
    const form=page.locator('#gateway-form');
    assert.equal(await form.locator('input[required]').count(),5);
    assert.equal(await form.locator('button').isDisabled(),false);
   }
   if(route==='/')assert(results.length===5,'welcome count '+results.length);
   console.log(width,route,results.map(r=>r.text).join(' | '));
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   await page.close();
  }
 }
 await b.close();
})().catch(e=>{console.error(e);process.exit(1)})
