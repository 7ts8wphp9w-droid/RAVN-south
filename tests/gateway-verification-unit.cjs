const vm=require('node:vm');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const source=fs.readFileSync('member-entrance.js','utf8');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function setup(initial='/signup'){
 let now=0, id=0, timers=new Map(), route=initial, active=null, markup='';
 const listeners={},calls={signup:[],login:[],resend:[]};
 const answers={signup:{data:{session:null},error:null},login:{data:{},error:null},resend:{error:null}};
 let finishSignup=null;
 const app={};
 function makeForm(formId){
  const button={disabled:false,textContent:''},status={textContent:''};
  const form={id:formId,button,status,elements:{
   email:{value:'qa@example.test'},password:{value:'MockPassword123!'},
   ...(formId==='gateway-form'&&route==='/signup'?{displayName:{value:'QA Member'},ageConfirmation:{checked:true},membershipAgreement:{checked:true}}:{})
  },reportValidity:()=>true,querySelector:sel=>sel.includes('status')?status:button};
  return form;
 }
 Object.defineProperty(app,'innerHTML',{get(){return markup},set(html){
  markup=html;const formId=html.match(/id="(gateway-form|verify-email-form)"/)?.[1];
  active=formId?makeForm(formId):null;
  if(active){
   active.status.textContent=html.match(/<p role="status"[^>]*>([^<]*)<\/p>/)?.[1]||'';
   if(formId==='verify-email-form')active.elements.email.value=html.match(/name="email"[^>]*value="([^"]*)"/)?.[1]||'';
  }
 }});
 const document={body:{classList:{remove(){},add(){}}},getElementById:()=>app,
  querySelector(sel){
   if(sel==='#verify-email-heading')return active?.id==='verify-email-form'?{focus(){}}:null;
   if(sel.startsWith('#verify-email-form')&&active?.id==='verify-email-form')return sel.includes('status')?active.status:active.button;
   if(sel.startsWith('#gateway-form')&&active?.id==='gateway-form')return active.button;
   return null;
  },addEventListener(type,cb){listeners[type]=cb}};
 const location={get hash(){return '#'+route},origin:'https://ravnsouth.com'};
 const ctx=vm.createContext({
  document,location,render(){},path:()=>route,pageBack:()=>'',onJournal:()=>false,
  navto(next){route=next;ctx.render()},recoveryRedirect:false,defaults:{},s:{},save(){},
  esc:s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
  setTimeout(fn,ms=0){timers.set(++id,{fn,at:now+ms});return id},clearTimeout(timer){timers.delete(timer)},
  Date:class extends Date{static now(){return now}},
  structuredClone,console,
  community:{clear(){},recordReferralOpen(){return Promise.resolve()},client:{auth:{
   onAuthStateChange(cb){cb('INITIAL_SESSION',null)},
   async signUp(args){calls.signup.push(args);if(answers.signup==='delay')return new Promise(resolve=>finishSignup=resolve);return answers.signup},
   async signInWithPassword(args){calls.login.push(args);return answers.login},
   async resend(args){calls.resend.push(args);return answers.resend}
  }}},premiumSandbox:{reset(){}},memberBilling:{reset(){}}
 });
 vm.runInContext(source,ctx);
 const advance=async(ms)=>{
  const target=now+ms;
  while(true){
   const next=[...timers.entries()].filter(([,t])=>t.at<=target).sort((a,b)=>a[1].at-b[1].at)[0];
   if(!next)break;now=next[1].at;timers.delete(next[0]);next[1].fn();await flush();
  }
  now=target;await flush();
 };
 const submit=()=>listeners.submit({target:active,preventDefault(){}});
 return {advance,submit,answers,calls,get route(){return route},get form(){return active},get html(){return markup},finishSignup(data){finishSignup(data)},nav(next){route=next;ctx.render()}};
}
(async()=>{
 const x=setup();await x.advance(0);
 assert.match(x.html,/minlength="8"/);assert.match(x.html,/I confirm that I am 16 or older/);
 assert.match(x.html,/I have read and agree to the Terms and Conditions/);
 x.answers.signup='delay';
 const pending=x.submit();
 assert.equal(x.form.button.disabled,true);
 await x.submit();
 assert.equal(x.calls.signup.length,1);
 assert.equal(x.calls.signup[0].options.data.age_16_plus_declared,true);
 assert.equal(x.calls.signup[0].options.data.membership_agreement_version,'2026-12-20');
 x.finishSignup({data:{session:null},error:null});await pending;
 assert.equal(x.route,'/verify-email');assert.match(x.html,/Verify your email/);assert.match(x.html,/Registration submitted/);
 assert.doesNotMatch(x.html,/name="password"/);assert.equal(x.form.elements.email.value,'qa@example.test');
 assert.equal(x.form.button.disabled,true);assert.equal(x.form.button.textContent,'Resend in 60s');
 await x.submit();assert.equal(x.calls.resend.length,0);
 await x.advance(61000);assert.equal(x.form.button.disabled,false);
 await x.submit();assert.equal(x.calls.resend.length,1);assert.equal(x.calls.resend[0].type,'signup');assert.equal(x.calls.resend[0].email,'qa@example.test');
 assert.match(x.form.status.textContent,/new link has been requested/);assert.equal(x.form.button.disabled,true);
 await x.advance(61000);
 x.answers.resend={error:{code:'over_email_send_rate_limit',status:429,message:'email rate limit exceeded'}};
 await x.submit();assert.match(x.form.status.textContent,/temporarily limited/);assert.equal(x.form.button.disabled,true);
 x.nav('/login');assert.match(x.html,/value="qa@example.test"/);
 const limited=setup();await limited.advance(0);
 limited.answers.signup={error:{code:'over_email_send_rate_limit',status:429,message:'For security purposes, you can only request this after 90 seconds.'}};
 await limited.submit();assert.equal(limited.route,'/verify-email');assert.match(limited.html,/If registration did not complete/);
 await limited.advance(61000);assert.equal(limited.form.button.disabled,true);
 await limited.advance(30000);assert.equal(limited.form.button.disabled,false);
 const login=setup('/login');await login.advance(0);
 login.answers.login={error:{code:'email_not_confirmed',message:'Email not confirmed'}};
 await login.submit();assert.equal(login.route,'/verify-email');assert.match(login.html,/still needs to be verified/);assert.equal(login.form.button.disabled,false);
 const weak=setup();await weak.advance(0);
 weak.answers.signup={error:{code:'weak_password',message:'Password is too weak'}};
 await weak.submit();assert.equal(weak.route,'/signup');assert.match(weak.form.status.textContent,/too weak/);assert.equal(weak.form.button.disabled,false);
 const age=setup();await age.advance(0);age.form.elements.ageConfirmation.checked=false;await age.submit();assert.equal(age.calls.signup.length,0);
 const terms=setup();await terms.advance(0);terms.form.elements.membershipAgreement.checked=false;await terms.submit();assert.equal(terms.calls.signup.length,0);
 const direct=setup('/verify-email');await direct.advance(0);assert.equal(direct.form.button.disabled,false);
 console.log('PASS: signup, duplicate prevention, age, terms, email verification, resend countdown, server rate limit, unconfirmed login, password errors, direct verification page.');
})().catch(e=>{console.error(e);process.exit(1)});
