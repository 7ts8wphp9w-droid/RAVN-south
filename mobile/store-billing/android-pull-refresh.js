/* Android staged app only. Deliberate downward pull at the top refreshes data,
   never reloads the WebView, restarts auth or repeats a transaction. */
(()=>{
 'use strict';
 const threshold=72;
 const controls='input,textarea,select,[contenteditable]:not([contenteditable="false"])';
 const protectedTarget='label,input,textarea,select,[contenteditable],video,canvas,dialog,[role="slider"]';
 let gesture=null,running=false,timer=0,revision=0;
 const indicator=document.createElement('div');
 indicator.className='android-pull-indicator';indicator.hidden=true;
 indicator.setAttribute('role','status');indicator.setAttribute('aria-live','polite');
 indicator.innerHTML='<span aria-hidden="true"></span><b></b>';
 document.body.append(indicator);
 const say=(message,kind='idle',hide=0)=>{
   clearTimeout(timer);indicator.hidden=false;indicator.dataset.state=kind;
   indicator.querySelector('b').textContent=message;
   if(hide)timer=setTimeout(()=>{indicator.hidden=true},hide);
 };
 const hide=()=>{clearTimeout(timer);indicator.hidden=true};
 const visible=el=>el.getClientRects().length>0&&!el.closest('[hidden]');
 function editing(){
   if(document.querySelector('dialog[open]')||(onJournal()&&journalState().pending))return true;
   if(document.activeElement?.matches(controls))return true;
   return [...document.querySelectorAll(controls)].some(el=>{
     if(!visible(el))return false;
     if(el.matches('input[type=file]'))return !!el.files?.length;
     if(el.matches('input[type=checkbox],input[type=radio]'))return el.checked!==el.defaultChecked;
     if(el.matches('select'))return [...el.options].some((o,i)=>o.selected!==o.defaultSelected)&&
       !(el.selectedIndex===0&&![...el.options].some(o=>o.defaultSelected));
     if(el.isContentEditable)return !!el.textContent?.trim();
     return typeof el.value==='string'&&el.value!==el.defaultValue;
   });
 }
 const signedIn=()=>{try{return s.joined&&community.identity()}catch{return null}};
 const atTop=target=>{
   if(window.scrollY>2||document.scrollingElement?.scrollTop>2)return false;
   for(let el=target;el&&el!==document.body;el=el.parentElement){
     if(/auto|scroll|overlay/.test(getComputedStyle(el).overflowY)&&el.scrollTop>2)return false;
   }
   return true;
 };
 function changed(){revision++}
 for(const event of ['input','change','pointerdown','keydown'])document.addEventListener(event,changed,true);
 window.addEventListener('ravn:route',()=>{changed();gesture=null;if(!running)hide()});
 async function refresh(){
   if(running)return false;
   const account=signedIn();
   if(!account||document.body.classList.contains('gateway-active')){
     say('Finish signing in before refreshing.','idle',1700);return false;
   }
   if(editing()){
     say('Finish editing before refreshing.','idle',1700);return false;
   }
   if(!navigator.onLine){say('No connection. Try again when online.','idle',1900);return false}
   const route=path(),hash=location.hash,startRevision=revision,state=s;
   const app=document.getElementById('app');
   const safe=()=>location.hash===hash&&signedIn()===account&&state===s&&revision===startRevision&&!editing()&&document.getElementById('app')===app;
   running=true;say('Refreshing…','loading');
   try{
     if(window.repbookMessenger.isRoute()){
       if(!await window.repbookMessenger.refreshForPull(safe))throw Error('Busy or unavailable');
     }else{
       if(route==='/'||/^\/(?:home|repbook(?:\/|$)|profile(?:\/|$)|journal|hall-of-fame|achievements|challenges|results|goals)/.test(route)){
         // Snapshot read only: no claims, login awards, sends or writes.
         if(!await window.loadCommunity({readOnly:true}))throw Error('Feed unavailable');
         if(!safe()){say('Page kept as it is.','idle',1300);return false}
         if(onJournal()||route==='/'||route==='/home'||route==='/profile')await syncJournalProgress();
         if(onJournal()&&safe()){
           const j=journalState();
           if(j.pending){say('Finish your Journal entry first.','idle',1600);return false}
           await loadJournalEntries(j,{refresh:true});
           if(j.issue)throw Error('Journal unavailable');
         }
       }
       if(!safe()){say('Page kept as it is.','idle',1300);return false}
       // Only the existing status reads: never purchase, restore, sign in/out or reload.
       if(!await memberBilling.refresh({manual:true}))throw Error('Membership temporarily busy or unavailable');
       if(route==='/settings')await androidNotifications.refresh();
       if(!safe()){say('Page kept as it is.','idle',1300);return false}
       // Never replace a coach chat, even if its text box is empty.
       if(!/^\/coach\/(?:jack|jill)$/.test(route))render();
     }
     say('Refreshed','done',1200);return true;
   }catch{
     say('Could not refresh. Try again shortly.','idle',1900);return false;
   }finally{running=false}
 }
 document.addEventListener('touchstart',e=>{
   if(running||e.touches.length!==1||!(e.target instanceof Element)||e.target.closest(protectedTarget)||!atTop(e.target)){gesture=null;return}
   const t=e.touches[0];gesture={id:t.identifier,x:t.clientX,y:t.clientY,pull:0};
 },{passive:true,capture:true});
 document.addEventListener('touchmove',e=>{
   if(!gesture||running||e.touches.length!==1){gesture=null;if(!running)hide();return}
   const t=e.touches[0];if(t.identifier!==gesture.id){gesture=null;hide();return}
   const dy=t.clientY-gesture.y,dx=Math.abs(t.clientX-gesture.x);
   if(dy< -4||dx>Math.max(8,dy*.8)){gesture=null;hide();return}
   if(dy<5)return;
   if(!gesture.pull&&!atTop(e.target)){gesture=null;hide();return}
   if(e.cancelable)e.preventDefault();
   gesture.pull=dy;
   say(dy>=threshold?'Release to refresh':'Pull to refresh',dy>=threshold?'armed':'pull');
 },{passive:false,capture:true});
 document.addEventListener('touchend',e=>{
   if(!gesture)return;
   const pull=gesture.pull;gesture=null;
   if(pull>=threshold&&!e.touches.length){if(e.cancelable)e.preventDefault();void refresh()}else hide();
 },{passive:false,capture:true});
 document.addEventListener('touchcancel',()=>{gesture=null;if(!running)hide()},{passive:true,capture:true});
 window.ravnPullToRefresh={refresh,isRefreshing:()=>running};
})();
