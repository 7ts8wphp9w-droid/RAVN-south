/* Repbook Messenger — authenticated, server-authorised private messaging. */
(() => {
'use strict';
const route='/repbook/messenger';
const uid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const H=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const glyph={newmessage:'M20 12a8 8 0 0 1-8 8H4l2-4a8 8 0 0 1 6-12h2m5-2v8m-4-4h8m-11 5v6m-3-3h6',plus:'M12 4v16M4 12h16',search:'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',bell:'M18 8a6 6 0 0 0-12 0c0 8-3 8-3 10h18c0-2-3-2-3-10M10 21h4',people:'M16 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a5 5 0 0 0-4-5M16 3a4 4 0 0 1 0 8',send:'M22 2 9 15M22 2l-7 20-6-7-7-6z',back:'M15 4 7 12l8 8',more:'M4 12h1m6 0h1m6 0h1',check:'m3 12 5 5L17 7m-5 10 9-10',flag:'M5 21V3m0 1c5-4 9 4 15 0v10c-6 4-10-4-15 0',smile:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M8 9h.01M16 9h.01M8 15q4 4 8 0',close:'M5 5l14 14M19 5 5 19'};
const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+glyph[n]+'"/></svg>';
const wing='<img class="dm-wing" src="./assets/messenger-wing.png?v=wingedbubble5" alt="">';
const btn=(action,text,g,extra='')=>'<button type="button" class="dm-glass '+extra+'" data-dm="'+action+'" aria-label="'+H(text)+'" title="'+H(text)+'">'+icon(g)+'</button>';
let refreshWait=null;
let me=null, epoch=0, channel=null, inbox={chats:[],invites:[]}, selected=null, messages=[], filter='all', mobileThread=false, loading=false, queued=false, initialized=false, activeLoad=0, more=true, busy=false, searchText='', openedMember=null, pendingNonce=null, alertsReady=false, readInFlight=false;
const avatars=new Map();const avatarPromises=new Map();
const root=()=>document.querySelector('[data-dm-root]');
const inRoute=()=>path()===route||path().startsWith(route+'/')||path()==='/messages';
const active=()=>inbox.chats.find(c=>c.id===selected);
const total=()=>inbox.chats.reduce((sum,c)=>sum+Number(c.unread||0),0)+inbox.invites.length;
const rpc=async(op,args={})=>{const {data,error}=await community.client.rpc('repbook_messenger',{op,args});if(error)throw new Error(error.message);return data;};
const time=at=>at?new Date(at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}):'';
const date=at=>new Date(at).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
const label=c=>c.title||c.members.filter(m=>m.id!==me).map(m=>m.name).join(', ')||'Conversation';
const others=c=>c.members.filter(m=>m.id!==me);
function profile(p,group=false){if(group)return '<span class="dm-avatar dm-group">'+icon('people')+'</span>';const name=H(p?.name||'Member');const key=p?.avatar;const url=key&&avatars.get(key);if(key&&!url&&!avatarPromises.has(key)){const generation=epoch;const promise=community.signed(key).then(url=>{if(generation===epoch){avatars.set(key,url);document.querySelectorAll('[data-dm-avatar]').forEach(el=>{if(el.dataset.dmAvatar===key){const img=document.createElement('img');img.src=url;img.alt='';el.replaceChildren(img);}});}}).catch(()=>{}).finally(()=>avatarPromises.delete(key));avatarPromises.set(key,promise);}
return '<span class="dm-avatar" '+(key?'data-dm-avatar="'+H(key)+'"':'')+'>'+ (url?'<img src="'+H(url)+'" alt="">':name.slice(0,1))+'</span>';}
function status(text,err=false){const el=root()?.querySelector('[data-dm-status]');if(el){el.textContent=text;el.classList.toggle('dm-error',err);}else if(text&&err)toast(text);}
function badge(){document.querySelectorAll('[data-dm-badge]').forEach(el=>{el.textContent=total()>99?'99+':String(total());el.hidden=!total();});}
function navLink(){return '<a class="rep-glass dm-navlink" href="#'+route+'" aria-label="Messenger">'+wing+'<span class="dm-badge" data-dm-badge '+(total()?'':'hidden')+'>'+ (total()>99?'99+':total())+'</span></a>';}
function reset(){epoch++;if(channel)community.client.removeChannel(channel);channel=null;me=null;inbox={chats:[],invites:[]};selected=null;messages=[];avatars.clear();avatarPromises.clear();initialized=false;loading=false;queued=false;refreshWait=null;alertsReady=false;searchText='';mobileThread=false;openedMember=null;pendingNonce=null;readInFlight=false;busy=false;document.querySelector('[data-dm-dialog]')?.remove();document.body.classList.remove('dm-active');badge();}
function connect(){let id;try{id=community.identity();}catch{return false;}if(id!==me){reset();document.body.classList.toggle('dm-active',inRoute()&&!!root());me=id;
const generation=epoch;
channel=community.client.channel('repbook-messenger-'+id).on('postgres_changes',{event:'INSERT',schema:'public',table:'repbook_messenger_signal',filter:'user_id=eq.'+id},()=>{if(generation===epoch)void refresh();}).on('postgres_changes',{event:'UPDATE',schema:'public',table:'repbook_messenger_signal',filter:'user_id=eq.'+id},()=>{if(generation===epoch)void refresh();}).subscribe(state=>{if(state==='SUBSCRIBED'&&generation===epoch)void refresh();});
}return true;}
async function refresh(){if(!connect())return;if(loading){queued=true;return refreshWait;}const generation=epoch;loading=true;let done;refreshWait=new Promise(resolve=>done=resolve);try{const before=total();const d=await rpc('list');if(generation!==epoch)return;inbox=d||{chats:[],invites:[]};initialized=true;badge();if(alertsReady&&total()>before&&!inRoute()&&!document.hidden)toast('New Repbook Messenger activity');alertsReady=true;if(root()){paintList();if(selected&&!active()){selected=null;messages=[];activeLoad++;pendingNonce=null;mobileThread=false;paintThread();}else if(selected){paintHeader();await fetchMessages(false);}else paintThread();} }catch(e){if(generation===epoch)status('Messenger could not refresh. Try again shortly.',true);}finally{if(generation===epoch){loading=false;const again=queued;queued=false;refreshWait=null;if(again){await refresh();}}done();}}
function layout(dock){return '<section class="dm-shell" data-dm-root><header class="dm-header"><a href="#/home" class="dm-brand"><img src="./assets/ravn-angular-logo.png" alt="ravnsouth — DO IT. PROVE IT."></a><div class="dm-heading">'+wing+'<h1>Wings</h1></div><div class="dm-head-actions"><button class="dm-glass dm-alert" data-dm="invites" aria-label="Messenger notifications">'+icon('bell')+'<span class="dm-badge" data-dm-badge hidden></span></button>'+btn('new','Search members','search')+btn('settings','Messenger settings','more')+'</div></header><div class="dm-columns"><aside class="dm-sidebar"><button class="dm-new dm-glass" data-dm="new">'+icon('newmessage')+' New Message</button><label class="dm-search">'+icon('search')+'<input type="search" placeholder="Search members…" data-dm-search aria-label="Search conversations"></label><div class="dm-tabs">'+['all','direct','groups'].map(x=>'<button class="dm-glass" data-dm="filter" data-filter="'+x+'">'+x[0].toUpperCase()+x.slice(1)+'</button>').join('')+'</div><div data-dm-invitations></div><div class="dm-list" data-dm-list aria-label="Conversations"></div></aside><section class="dm-thread"><div data-dm-thread-head></div><div class="dm-history" data-dm-history role="log" aria-label="Messages" tabindex="0"></div><form class="dm-compose" data-dm-form hidden><textarea rows="1" maxlength="4000" name="body" placeholder="Type a message…" aria-label="Message" required></textarea><button type="button" data-dm="emoji" class="dm-glass" aria-label="Choose emoji">'+icon('smile')+'</button><button class="dm-glass dm-send" type="submit" aria-label="Send message">'+icon('send')+'</button></form><div class="dm-emoji-list" data-dm-emojis hidden>'+window.ravnEmoji.entries.map(x=>'<button type="button" data-dm="insert-emoji" data-emoji="'+H(x.emoji)+'" aria-label="'+H(x.name)+'" title="'+H(x.name)+'">'+window.ravnEmoji.art(x,false)+'</button>').join('')+'</div><p data-dm-status class="dm-status" role="status"></p></section></div>'+dock+'</section>';}
function paintList(){const el=root();if(!el)return;const q=searchText.trim().toLowerCase();el.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));el.querySelector('[data-dm-invitations]').innerHTML=inbox.invites.length?'<button class="dm-invite-banner" data-dm="invites">'+inbox.invites.length+' group invitation'+(inbox.invites.length===1?'':'s')+'</button>':'';const chats=inbox.chats.filter(c=>(filter==='all'||filter==='groups'&&c.group||filter==='direct'&&!c.group)&&label(c).toLowerCase().includes(q));el.querySelector('[data-dm-list]').innerHTML=chats.length?chats.map(c=>'<button class="dm-chat '+(c.id===selected?'dm-selected':'')+'" type="button" data-dm="open" data-id="'+c.id+'" aria-pressed="'+(selected===c.id)+'">'+profile(others(c)[0],c.group)+'<span class="dm-chat-text"><strong>'+H(label(c))+'</strong><small>'+window.ravnEmoji.render(c.last?.body|| (c.group?c.members.length+' members':'Start a conversation'),H)+'</small></span><span class="dm-chat-meta"><small>'+time(c.last?.at)+'</small>'+(c.unread?'<span class="dm-count">'+Math.min(c.unread,99)+(c.unread>99?'+':'')+'</span>':'')+'</span></button>').join(''):'<p class="dm-empty">'+(initialized?'No conversations found.':'Loading conversations…')+'</p>';}
function paintHeader(){const el=root();if(!el)return;const c=active();const form=el.querySelector('[data-dm-form]');if(!c){el.querySelector('[data-dm-thread-head]').innerHTML='';form.hidden=true;el.querySelector('[data-dm-emojis]').hidden=true;return;}el.querySelector('[data-dm-thread-head]').innerHTML='<header class="dm-chat-head">'+profile(others(c)[0],c.group)+'<div class="dm-chat-title"><strong>'+H(label(c))+'</strong><small>'+ (c.group?c.members.length+' members':c.blocked?'Messaging unavailable':'Private chat')+'</small></div><button class="dm-glass dm-add" data-dm="invite" '+(c.blocked?'disabled':'')+'>'+icon('people')+'<span>Add members</span></button>'+btn('chat-menu','Conversation options','more')+'</header>';form.hidden=!!c.blocked;if(c.blocked)el.querySelector('[data-dm-emojis]').hidden=true;form.querySelector('textarea').disabled=!!c.blocked;}
function paintThread({older=false}={}){const el=root();if(!el)return;paintHeader();const c=active(), history=el.querySelector('[data-dm-history]');if(!c){history.innerHTML='<div class="dm-placeholder">'+wing+'<h2>Your private conversations</h2><p>Choose a chat or start a new message.</p><button class="dm-glass" data-dm="new">New message</button></div>';return;}
const oldHeight=history.scrollHeight,oldTop=history.scrollTop,nearBottom=oldHeight-oldTop-history.clientHeight<100;
let day='';history.innerHTML=(more&&messages.length?'<button class="dm-older" data-dm="older">Load earlier messages</button>':'')+(messages.length?messages.map(m=>{const own=m.sender_id===me;const p=c.members.find(mb=>mb.id===m.sender_id)||{name:'Former member'};const dateText=date(m.created_at);let separator='';if(dateText!==day){day=dateText;separator='<div class="dm-date"><span>'+H(dateText)+'</span></div>';}const recipients=others(c).filter(mb=>Number(mb.joined)<m.id);const seen=own&&recipients.length&&recipients.every(mb=>Number(mb.read)>=m.id);return separator+'<article class="dm-message '+(own?'dm-own':'')+'">'+profile(p)+'<div class="dm-bubble">'+(!own&&c.group?'<strong>'+H(p.name)+'</strong>':'')+'<p>'+window.ravnEmoji.renderMessage(m.body,H)+'</p><footer>'+time(m.created_at)+(own?'<span title="'+(seen?'Read by all recipients':'Sent')+'" aria-label="'+(seen?'Read by all recipients':'Sent')+'">'+(seen?icon('check'):'✓')+'</span>':m.sender_id?'<button class="dm-report" data-dm="report-message" data-id="'+m.id+'" aria-label="Report message">'+icon('flag')+'</button>':'')+'</footer></div></article>';}).join(''):'<div class="dm-placeholder"><p>'+ (c.blocked?'Messaging is unavailable.':'No messages yet. Say hello!')+'</p></div>');
if(older)history.scrollTop=oldTop+history.scrollHeight-oldHeight;else if(nearBottom||oldHeight===0)history.scrollTop=history.scrollHeight;else history.scrollTop=oldTop;}
async function fetchMessages(older){const c=active();if(!c||!root())return;const generation=epoch,id=c.id,ticket=++activeLoad;const args={chat:id};if(older&&messages.length)args.before=messages[0].id;try{const rows=await rpc('history',args);if(generation!==epoch||ticket!==activeLoad||selected!==id||!root())return;messages=older?[...rows,...messages]:rows;more=rows.length===50;paintThread({older});if(!older&&!document.hidden&&messages.length&&!readInFlight&&Number(c.unread)>0&&root().querySelector('.dm-thread').getClientRects().length){readInFlight=true;try{await rpc('read',{chat:id,through:messages.at(-1).id});if(generation===epoch){c.unread=0;badge();paintList();}}finally{if(generation===epoch)readInFlight=false;}}}catch(e){if(generation===epoch&&selected===id)status(e.message,true);}}
async function open(id){if(!uid.test(id)||busy)return;selected=id;messages=[];more=true;mobileThread=true;pendingNonce=null;const f=root()?.querySelector('[data-dm-form]');if(f){f.reset();f.elements.body.ravnEmojiDraft?.();}const emojis=root()?.querySelector('[data-dm-emojis]');if(emojis)emojis.hidden=true;paintList();paintThread();await fetchMessages(false);const h=root()?.querySelector('[data-dm-history]');if(h)h.scrollTop=h.scrollHeight;}
function mount(){if(!root()||!connect())return;window.ravnEmoji.bindDraft(root().querySelector('[data-dm-form] textarea'),H);root().querySelector('[data-dm-search]').value=searchText;paintList();paintThread();const member=path().startsWith(route+'/')?path().slice(route.length+1):null;if(member&&uid.test(member)&&openedMember!==member){openedMember=member;void (async()=>{try{const d=await rpc('direct',{member});history.replaceState(history.state,'','#'+route);await refresh();await open(d.id);}catch(e){status(e.message,true);}})();}else void refresh();}
function dialog(title,body){document.querySelector('[data-dm-dialog]')?.remove();const d=document.createElement('dialog');d.className='dm-dialog';d.dataset.dmDialog='';d.innerHTML='<header><h2>'+H(title)+'</h2>'+btn('close','Close','close')+'</header>'+body+'<p class="dm-dialog-status" role="status"></p>';document.body.append(d);d.addEventListener('close',()=>d.remove());d.showModal();return d;}
function dlgStatus(e){const s=document.querySelector('.dm-dialog-status');if(s)s.textContent=e.message;else status(e.message,true);}
function groupPicker(chat=null){
 const generation=epoch, existing=chat?.group, chosen=new Map();
 if(chat&&!existing)for(const p of others(chat))chosen.set(p.id,p);
 const d=dialog(existing?'Add members':'New group',
   '<div style="min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:2px 2px 10px">'+
   (existing?'':'<label>Group name<input name="title" data-title maxlength="70" placeholder="e.g. Saturday runners"></label>')+
   '<p>Members join after accepting. They only see messages sent after joining.</p>'+
   '<div data-selected style="display:flex;flex-wrap:wrap;gap:5px;max-height:15vh;overflow:auto"></div>'+
   '<label class="dm-search">'+icon('search')+'<input type="search" aria-label="Search members" placeholder="Search members"></label>'+
   '<div data-dm-results></div></div>'+
   '<div data-group-footer style="flex:none;border-top:1px solid #976cad;padding-top:12px">'+
   '<button type="button" class="dm-glass" data-confirm style="width:100%;min-height:50px;font-size:16px;font-weight:700;border-color:#ecbcff;background:linear-gradient(175deg,#bd72ee,#8738bd 44%,#602290);box-shadow:inset 0 2px 5px #ffffff70,0 0 14px #bd50ff66"></button></div>');
 d.style.cssText='display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;max-height:85dvh';
 d.querySelector('header').style.flex='none';
 d.addEventListener('close',()=>d.style.removeProperty('display'));
 const title=d.querySelector('[data-title]'),query=d.querySelector('[type=search]'),results=d.querySelector('[data-dm-results]'),
   confirm=d.querySelector('[data-confirm]'),notice=d.querySelector('.dm-dialog-status'),chips=d.querySelector('[data-selected]');
 d.querySelector('[data-group-footer]').prepend(notice);
 notice.style.cssText='margin:0;max-height:12dvh;overflow:auto';
 const limit=30-(existing?chat.members.length:1);
 let members=[],ticket=0,timer,saving=false;
 function update(){
   confirm.textContent=(existing?'Invite members':'Create group')+' ('+chosen.size+')';
   confirm.disabled=saving||!chosen.size||(!existing&&!title.value.trim());
   confirm.style.opacity=confirm.disabled?'0.6':'1';
 }
 function draw(){
   chips.replaceChildren();
   for(const p of chosen.values()){
     const chip=document.createElement('button');
     chip.className='dm-glass';chip.textContent=p.name+' ×';
     chip.setAttribute('aria-label','Remove '+p.name);
     chip.onclick=()=>{chosen.delete(p.id);draw();};
     chips.append(chip);
   }
   results.innerHTML=members.length?members.map(p=>'<button class="dm-picker-member" aria-pressed="'+chosen.has(p.id)+'" data-person="'+p.id+'" '+(!chosen.has(p.id)&&chosen.size>=limit?'disabled':'')+'>'+profile(p)+'<span>'+H(p.name)+'</span>'+(chosen.has(p.id)?'✓':icon('plus'))+'</button>').join(''):'<p>No available members found.</p>';
   update();
 }
 results.onclick=e=>{
   const id=e.target.closest('[data-person]')?.dataset.person;
   const person=members.find(p=>p.id===id);
   if(!person)return;
   if(chosen.has(id))chosen.delete(id);else if(chosen.size<limit)chosen.set(id,person);
   draw();
 };
 function search(){
   const current=++ticket;
   clearTimeout(timer);members=[];results.textContent='Searching…';
   timer=setTimeout(async()=>{
     if(!d.isConnected||epoch!==generation)return;
     try{
       const rows=await rpc('search',{query:query.value});
       if(current!==ticket||epoch!==generation||!d.isConnected)return;
       members=rows.filter(p=>p.id!==me&&(!existing||!chat.members.some(m=>m.id===p.id)));
       draw();
     }catch(e){if(current===ticket)results.textContent=e.message;}
   },180);
 }
 title?.addEventListener('input',update);
 query.oninput=search;
 confirm.onclick=async()=>{
   if(saving||generation!==epoch)return;
   saving=true;update();d.inert=true;
   let result;
   try{
     result=await rpc(existing?'invite_many':'create_group',{members:[...chosen.keys()],...(existing?{chat:chat.id}:{title:title.value.trim()})});
   }catch(e){saving=false;d.inert=false;notice.textContent=e.message;notice.scrollIntoView({block:'nearest'});update();return;}
   d.close();
   if(generation!==epoch)return;
   filter='groups';searchText='';
   const field=root()?.querySelector('.dm-search input');if(field)field.value='';
   await refresh();
   if(generation!==epoch)return;
   if(!active()||active().id!==result.id)await open(result.id);
   status('Invited members must accept before joining.');
 };
 draw();search();
}
function picker(){const d=dialog('New message','<button class="dm-glass" data-dm="new-group">New group</button><label class="dm-search">'+icon('search')+'<input data-dm-member-search type="search" placeholder="Search members by name" aria-label="Search members"></label><div data-dm-results>Loading members…</div>');let counter=0;const search=async()=>{const token=++counter;const val=d.querySelector('input').value;try{const rs=await rpc('search',{query:val});if(!d.isConnected||token!==counter)return;const members=rs;d.querySelector('[data-dm-results]').innerHTML=members.length?members.map(p=>'<button class="dm-picker-member" data-dm="choose-member" data-id="'+p.id+'">'+profile(p)+'<span>'+H(p.name)+'</span>'+icon('plus')+'</button>').join(''):'<p>No available members found.</p>';}catch(e){dlgStatus(e);}};let timer;d.querySelector('input').addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(search,220);});void search();}
function invites(){const unread=inbox.chats.filter(c=>c.unread);dialog('Messenger notifications',(unread.length?'<h3>Unread conversations</h3>'+unread.map(c=>'<button class="dm-picker-member" data-dm="notification-chat" data-id="'+c.id+'">'+profile(others(c)[0],c.group)+'<span>'+H(label(c))+'</span><span class="dm-count">'+Math.min(c.unread,99)+'</span></button>').join(''):'')+'<h3>Group invitations</h3>'+(inbox.invites.length?inbox.invites.map(i=>'<div class="dm-invite">'+profile(i.inviter)+'<div><strong>'+H(i.inviter?.name||'Member')+'</strong><p>Invited you to '+H(i.title||'a group chat')+'. You will only see messages sent after joining.</p><button class="dm-glass" data-dm="accept" data-id="'+i.id+'">Accept</button> <button class="dm-glass" data-dm="decline" data-id="'+i.id+'">Decline</button></div></div>').join(''):'<p>No pending invitations.</p>'));}
function report(member,message=null){const d=dialog('Report privately','<p>Your reason and the selected message, if any, will be sent to the ravnsouth moderation team.</p><form data-dm-report><textarea name="reason" required maxlength="1000" placeholder="Describe the issue" aria-label="Reason"></textarea><button class="dm-glass" type="submit">Submit report</button></form>');d.dataset.member=member;if(message)d.dataset.message=message;}
async function settings(){const d=dialog('Messenger settings','<h3>Blocked members</h3><div data-dm-blocked>Loading…</div>'+(community.ownerOverview()?'<button class="dm-glass" data-dm="reports">Review reports</button>':''));try{const rows=await rpc('blocked');if(d.isConnected)d.querySelector('[data-dm-blocked]').innerHTML=rows.length?rows.map(p=>'<div class="dm-picker-member">'+profile(p)+'<span>'+H(p.name)+'</span><button class="dm-glass" data-dm="unblock" data-id="'+p.id+'">Unblock</button></div>').join(''):'<p>No blocked members.</p>';}catch(e){dlgStatus(e);}}
function options(){const c=active();if(!c)return;const remove=c.group?'Delete group for everyone':'Delete conversation for me';
const button=!c.group||c.canDeleteGroup?'<button class="dm-glass" data-dm="remove-chat" data-id="'+c.id+'" data-kind="'+(c.group?'delete_group':'clear_direct')+'">'+remove+'</button>':'';
dialog('Conversation options',button+(c.group?'<form data-dm-rename><label>Group name<input name="title" maxlength="70" required value="'+H(c.title)+'"></label><button class="dm-glass" type="submit">Save name</button></form><button class="dm-glass" data-dm="leave">Leave group</button>':'')+'<h3>Members</h3>'+others(c).map(p=>'<div class="dm-picker-member">'+profile(p)+'<div>'+H(p.name)+'<div><button data-dm="block" data-id="'+p.id+'">Block</button> <button data-dm="report-member" data-id="'+p.id+'">Report</button></div></div></div>').join('')+'<p>Blocking stops direct messages and hides messages from that member in groups.</p>');}
async function reviewReports(){const d=dialog('Private moderation reports','<div data-dm-reports>Loading…</div>');try{const rs=await rpc('reports');if(d.isConnected)d.querySelector('[data-dm-reports]').innerHTML=rs.length?rs.map(r=>'<article class="dm-moderation"><strong>'+H(date(r.created_at))+'</strong><p>'+H(r.reason)+'</p>'+(r.evidence?'<blockquote>'+H(r.evidence)+'</blockquote>':'')+'<small>Reported member: '+H(r.reported_id||'Deleted member')+'</small><button class="dm-glass" data-dm="review" data-id="'+r.id+'">Mark reviewed</button></article>').join(''):'<p>No unreviewed reports.</p>';}catch(e){dlgStatus(e);}}
document.addEventListener('input',e=>{if(e.target.matches('[data-dm-search]')){searchText=e.target.value;paintList();}if(e.target.matches('[data-dm-form] textarea'))pendingNonce=null;});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-dm]');if(!b)return;const action=b.dataset.dm,id=b.dataset.id,d=b.closest('dialog');if(!root()&&!d)return;e.preventDefault();if(b.disabled)return;const generation=epoch;try{
if(action==='new')picker();else if(action==='invite')groupPicker(active());else if(action==='new-group')groupPicker();else if(action==='invites')invites();else if(action==='settings')await settings();else if(action==='chat-menu')options();else if(action==='close')d?.close();else if(action==='filter'){filter=b.dataset.filter;paintList();}else if(action==='open')await open(id);else if(action==='notification-chat'){d.close();await open(id);}else if(action==='back'){mobileThread=false;paintHeader();}else if(action==='older')await fetchMessages(true);else if(action==='emoji'){const list=root().querySelector('[data-dm-emojis]');list.hidden=!list.hidden;}else if(action==='insert-emoji'){const area=root().querySelector('textarea');if(area.disabled)return;const emoji=b.dataset.emoji,start=area.selectionStart,end=area.selectionEnd;if(area.value.length-(end-start)+emoji.length>area.maxLength){status('Your message can be up to 4,000 characters.',true);return;}area.setRangeText(emoji,start,end,'end');area.ravnEmojiDraft?.();pendingNonce=null;area.focus();root().querySelector('[data-dm-emojis]').hidden=true;}
else if(action==='choose-member'){b.disabled=true;{const result=await rpc('direct',{member:id});d.close();await refresh();if(generation===epoch){if(!inbox.chats.some(c=>c.id===result.id))await refresh();await open(result.id);}}}
else if(action==='accept'||action==='decline'){b.disabled=true;const result=await rpc('invite_response',{invite:id,accept:action==='accept'});d.close();await refresh();if(result.id&&generation===epoch)await open(result.id);}
else if(action==='block'||action==='unblock'){if(action==='block'&&!confirm('Block this member?'))return;b.disabled=true;await rpc(action,{member:id});d?.close();messages=[];await refresh();status(action==='block'?'Member blocked.':'Member unblocked.');}
else if(action==='report-message'){const m=messages.find(x=>String(x.id)===id);if(m?.sender_id)report(m.sender_id,m.id);}
else if(action==='report-member')report(id);
else if(action==='remove-chat'){
 const c=active(),op=b.dataset.kind;
 if(!c||c.id!==id||busy||op!==(c.group?'delete_group':'clear_direct'))return;
 const warning=c.group?'This permanently removes the group, its messages and pending invitations for everyone.':'This clears the conversation only for you. The other person keeps their copy. New messages will start a fresh conversation.';
 const box=dialog('Delete '+label(c)+'?', '<p>'+warning+' This cannot be undone.</p><button class="dm-glass" data-dm="close">Cancel</button> <button class="dm-glass" data-confirm-delete>'+(c.group?'Delete group for everyone':'Delete for me')+'</button>');
 const confirmButton=box.querySelector('[data-confirm-delete]');
 confirmButton.onclick=async()=>{
   if(generation!==epoch||selected!==id||busy||confirmButton.disabled)return;
   confirmButton.disabled=true;
   try{
     await rpc(op,{chat:id});
     if(generation!==epoch)return;
     box.close();
     inbox.chats=inbox.chats.filter(x=>x.id!==id);
     if(selected===id){selected=null;messages=[];activeLoad++;pendingNonce=null;mobileThread=false;}
     badge();paintList();paintThread();await refresh();
   }catch(error){confirmButton.disabled=false;if(generation===epoch)dlgStatus(error);}
 };
}
else if(action==='leave'){if(!confirm('Leave this group chat?'))return;await rpc('leave',{chat:selected});d.close();selected=null;messages=[];mobileThread=false;await refresh();}
else if(action==='reports')await reviewReports();else if(action==='review'){await rpc('review_report',{report:id});await reviewReports();}
}catch(err){b.disabled=false;dlgStatus(err);}});
document.addEventListener('submit',async e=>{const f=e.target;if(!f.matches('[data-dm-form],[data-dm-report],[data-dm-rename]'))return;e.preventDefault();if(busy)return;const generation=epoch;busy=true;const submit=f.querySelector('[type=submit]');submit.disabled=true;try{
if(f.matches('[data-dm-form]')){const area=f.elements.body,body=area.value.trim(),chat=selected;if(!body)return;const nonce=pendingNonce||crypto.randomUUID();pendingNonce=nonce;const sent=repbookSounds.sent();area.disabled=true;try{await rpc('send',{chat,body,nonce});}finally{area.disabled=false;}if(generation!==epoch)return;sent?.();if(selected===chat&&area.value.trim()===body){area.value='';area.ravnEmojiDraft?.();pendingNonce=null;}status('');await refresh();}
else if(f.matches('[data-dm-report]')){const d=f.closest('dialog');await rpc('report',{chat:selected,member:d.dataset.member,message:d.dataset.message||null,reason:f.elements.reason.value});d.close();status('Report sent privately for review.');}
else{await rpc('rename',{chat:selected,title:f.elements.title.value});f.closest('dialog').close();await refresh();}
}catch(err){dlgStatus(err);}finally{if(generation===epoch){busy=false;submit.disabled=false;}}});
community.client.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'||(me&&session?.user?.id!==me))reset();});
window.addEventListener('focus',()=>{if(me)void refresh();});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&me)void refresh();});
setInterval(()=>{if(me&&!document.hidden)void refresh();},20000);
window.repbookMessenger={layout,mount,navLink,sync(){if(connect()&&!initialized)void refresh();else badge();},isRoute:inRoute};
})();
