const ravnAds=(()=>{
 const plans={
  gym:['Local gym',4999,'Introduce your gym and location in the feed.'],
  trainer:['Personal trainer',2999,'Show members how you coach in the feed.'],
  post:['Sponsored post',9999,'Promote a product or event in Repbook.'],
  reel:['Sponsored Reel',14999,'Share an MP4 in the Reels list.'],
  challenge:['Arena challenge',24999,'Invite members to a sponsored challenge in Arena.'],
  exclusive:['Exclusive Arena',49999,'Reserve the Arena sponsor space for your brand alone.']
 };
 const native=()=>!!window.Capacitor?.isNativePlatform?.()||['capacitor:','ionic:'].includes(location.protocol)||location.hostname==='localhost';
 const user=()=>{try{return community.identity()}catch{return null}};
 const price=n=>'£'+(n/100).toFixed(2);
 const date=d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
 const action=(name,text)=>`<button class="btn-outline" type="button" data-ad-action="${name}">${text}</button>`;
 const api=async(op,args={})=>{
  const {data,error}=await community.client.rpc('advertising',{op,args});
  if(error)throw Error(error.message);return data
 };
 const upload=()=>community.client.storage.from('ad-reels');
 const safe=url=>{try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password?esc(u.href):''}catch{return ''}};
 function page(){
  if(native())return '<section class="section wrap"><h2>Advertising preferences</h2>'+preferences()+'</section>';
  return `<section class="wrap rs-ads" id="ad-centre"><div class="eyebrow">RAVNSOUTH • BUSINESS</div>
  <h1>Advertise with ravnsouth</h1><p>Reach the Repbook community or sponsor an Arena challenge. Choose a placement to see the price. Every campaign is reviewed before payment.</p>
  <p><strong>30 days from payment</strong> · No automatic renewal · Prices in GBP</p>
  <div class="rs-ad-grid">${Object.entries(plans).map(([key,[name,n,copy]])=>`<button class="rs-ad-plan" data-plan-id="${key}" aria-pressed="false"><small>${key==='reel'?'REELS':key==='challenge'||key==='exclusive'?'ARENA':'REPBOOK'}</small><strong>${name}</strong><b>${price(n)}</b><span>${copy}</span></button>`).join('')}</div>
  <p class="mini">Placements rotate across eligible members. Views, clicks and sales are not guaranteed. Local gym ads are shown across the community without location tracking.</p>
  ${user()?`<form hidden class="rs-ad-card rs-ad-form" id="campaign-form"><h2>Create a campaign</h2>
  <label>Placement<select name="package">${Object.entries(plans).map(([key,[name,n]])=>`<option value="${key}">${name} · ${price(n)}</option>`).join('')}</select></label>
  <label>Business name<input name="brand" required minlength="2" maxlength="55"></label>
  <label>Headline<input name="headline" required minlength="3" maxlength="80"></label>
  <label>Advert text<textarea name="copy" rows="3" required minlength="8" maxlength="320"></textarea></label>
  <label>Destination website<input type="url" placeholder="https://example.co.uk/offer" name="destination" required maxlength="300"></label>
  <small>Use a public HTTPS link without tracking parameters.</small>
  <label hidden data-upload>Reel video · MP4 up to 15 MB<input type="file" accept="video/mp4" name="video"></label>
  <label><input name="terms" type="checkbox" required> I am 18 or older and authorised to advertise this business. I have rights to this content and it is suitable for ages 16+. No adult, gambling, misleading or unsafe health promotions.</label>
  <button class="btn" type="submit">Submit for review</button><p role="status"></p></form>
  <div id="campaigns" class="rs-ad-card" tabindex="-1">Loading campaigns…</div>`:
  '<p id="ad-signin"><a class="btn-outline" href="#/login">Sign in to manage campaigns</a></p>'}
  <p>Questions or cancellations? <a href="mailto:info@ravnsouth.com">info@ravnsouth.com</a></p></section>`
 }
 function card(c,owner,sales,test){
  const ctr=c.views?(100*c.clicks/c.views).toFixed(1)+'%':'—';
  return `<article class="rs-ad-card" data-cid="${c.id}"><small>${esc(c.status.toUpperCase())} · ${plans[c.package][0]} · ${price(c.amount)}</small>
  <h3>${esc(c.brand)}</h3><strong>${esc(c.headline)}</strong><p>${esc(c.copy)}</p>
  <a href="${safe(c.destination)}" target="_blank" rel="noopener noreferrer">${esc(c.destination)}</a>
  ${c.media?'<video playsinline controls preload="metadata"></video>':''}
  <p>${c.starts?date(c.starts)+' – '+date(c.ends):'Submitted '+date(c.created)}${c.reason?' · '+esc(c.reason):''}</p>
  <p>${c.views} views · ${c.clicks} clicks · ${ctr} CTR${owner?' · '+c.reports+' reports':''}</p>
  <div class="rs-ad-actions">
  ${c.status==='pending'?(owner?action('approve','Approve')+action('reject','Reject'):action('cancel','Withdraw')):''}
  ${owner&&c.status==='active'?action('pause','Pause'):owner&&c.status==='paused'?action('resume','Resume'):''}
  ${c.status==='approved'?(sales&&c.mine&&c.sandbox===test?action('pay',(test?'Test checkout ':'Pay ')+price(c.amount)):c.mine?'Checkout is closed.':'Awaiting payment'):''}
  ${['expired','lapsed','rejected','cancelled'].includes(c.status)&&c.mine?action('copy','Create another'):''}</div>
  <p role="status"></p></article>`
 }
 async function video(el,c){
  if(!el||!c.media)return;
  try{const {data,error}=await upload().createSignedUrl(c.media,300);
  if(error||!data?.signedUrl)throw Error();
  if(el.isConnected)el.src=data.signedUrl;
  }catch{el.replaceWith('Video unavailable.')}
 }
 async function dashboard(root){
  const list=root.querySelector('#campaigns');if(!list)return;
  try{
   const {owner,sales,delivery,campaigns,test,submissions}=await api('dashboard');
   if(!list.isConnected)return;
   root.querySelector('form').hidden=!submissions;
   list.innerHTML=`<h2>${owner?'Campaign review':'Your campaigns'}</h2>
   <p>${!submissions?'Campaign applications are currently closed. ':''}${test?'Test mode. No live charges or public placements.':!sales?'Checkout is closed.':'Complete payment within 47 hours of approval.'} ${delivery?'':'Delivery is off.'}</p>
   <p><strong>${price(campaigns.filter(c=>!c.sandbox&&c.starts&&c.status!=='refunded').reduce((n,c)=>n+c.amount,0))}</strong> · Gross paid bookings before fees and taxes</p>
   <p class="mini">Views count after one second with at least half the advert visible. Each account counts once per day per campaign for each metric.</p>
   ${action('refresh','Refresh')}${campaigns.map(c=>card(c,owner,sales,test)).join('')||'<p>No campaigns yet.</p>'}`;
   for(const c of campaigns)if(c.media)video(list.querySelector('[data-cid="'+c.id+'"] video'),c);
   list.onclick=async e=>{
    const b=e.target.closest('[data-ad-action]');if(!b)return;
    const op=b.dataset.adAction;if(op==='refresh')return dashboard(root);
    const row=b.closest('[data-cid]'),id=row.dataset.cid,msg=row.querySelector('[role=status]');
    b.disabled=true;
    try{
     if(op==='copy'){
      const c=campaigns.find(x=>x.id===id),form=root.querySelector('form');
      for(const k of ['package','brand','headline','copy','destination'])form.elements[k].value=c[k];
      form.elements.package.onchange();form.scrollIntoView();return
     }
     if(op==='pay'){
      const {data,error}=await community.client.functions.invoke('advert-checkout',{body:{id}});
      if(data?.processing){msg.textContent='Payment is being verified. Refresh shortly.';return}
      if(error||!data?.url||new URL(data.url).origin!=='https://checkout.stripe.com')throw Error();
      location.assign(data.url);return;
     }
     if(op==='approve'&&!confirm('Have you checked the entire advert, destination, rights, age suitability and claims? Approval reserves the placement for payment.'))return;
     const reason=op==='reject'?prompt('Reason for rejection'):null;
     if(op==='reject'&&!reason)return;
     await api(op,{id,reason});await dashboard(root);
    }catch(err){msg.textContent=err.message?.includes('Arena already')?'Arena dates overlap an exclusive booking.':'Unable to complete this action. Refresh and try again.'}finally{b.disabled=false}
   };
  }catch{list.textContent='Campaigns unavailable. Please refresh.'}
 }
 function mount(root){
  if(root.dataset.ready)return;root.dataset.ready='1';
  const form=root.querySelector('#campaign-form');
  function choose(key){
   for(const button of root.querySelectorAll('[data-plan-id]'))button.setAttribute('aria-pressed',String(button.dataset.planId===key));
   if(!form)return;
   form.elements.package.value=key;form.querySelector('[data-upload]').hidden=key!=='reel';form.elements.video.required=key==='reel';
  }
  for(const button of root.querySelectorAll('[data-plan-id]'))button.onclick=()=>{choose(button.dataset.planId);(form&&!form.hidden?form:root.querySelector('#campaigns')||root.querySelector('#ad-signin')).scrollIntoView({block:'center'})};
  if(!form)return;
  choose('gym');form.elements.package.onchange=()=>choose(form.elements.package.value);
  form.onsubmit=async e=>{
   e.preventDefault();const btn=form.querySelector('button'),msg=form.querySelector('[role=status]');
   if(btn.disabled)return;btn.disabled=true;
   const values=Object.fromEntries(new FormData(form)),file=values.video;delete values.video;values.terms=true;
   try{
    if(!/^https:\/\/[a-zA-Z0-9.-]+[.][a-zA-Z]{2,}(\/[a-zA-Z0-9._~%/-]*)?$/.test(values.destination))return void(msg.textContent='Enter an HTTPS address without tracking parameters.');
    if(values.package==='reel'){
     if(file.type!=='video/mp4'||file.size>15728640)return void(msg.textContent='Choose an MP4 up to 15 MB.');
     values.media=user()+'/'+crypto.randomUUID()+'.mp4';
     msg.textContent='Uploading video…';const {error}=await upload().upload(values.media,file,{upsert:false});if(error)throw error;
    }
    await api('submit',values);form.reset();choose('gym');msg.textContent='Submitted for review. No payment taken.';await dashboard(root);
   }catch(err){msg.textContent=err.message?.includes('Daily submission')?'Daily submission limit reached.':'Could not submit. Check the fields or contact support.'}finally{btn.disabled=false}
  };dashboard(root)
 }
 // Network placements need provisioned IDs and a verified adult audience.
 const network={client:'',unit:'',android:'',ios:''};
 const preference=()=>user()?'ravn-network-'+user():null;
 const optIn=()=>{try{return !!preference()&&localStorage.getItem(preference())==='yes'}catch{return false}};
 function preferences(){
  if(!(native()?network.android||network.ios:network.client))return '';
  return `<details class="card"><summary>Advertising choices</summary><p>Optional Google adverts are off by default. Direct sponsors never receive your profile, messages or journal. Premium has no adverts.</p><button class="btn-outline" data-network-toggle>${optIn()?'Turn off':'Allow'} optional Google ads</button><button class="btn-outline" data-network-privacy>Privacy options</button></details>`
 }
 const plugin=()=>window.ravnNetwork?.AdMob;
 let nativeFeed=null,version=0,watcher,expiry,queue=Promise.resolve();
 function clear(){
  version++;watcher?.disconnect();clearTimeout(expiry);
  if(nativeFeed){const old=nativeFeed;nativeFeed=null;queue=queue.then(()=>old.destroy()).catch(()=>{})}
 }
 addEventListener('hashchange',clear);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();else if(document.querySelector('.rs-ad-slot'))void load().catch(()=>{})});
 new MutationObserver(()=>{if(nativeFeed&&document.querySelector('dialog[open]'))clear()}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-logout]'))clear();
  if(e.target.closest('[data-network-toggle]')&&preference()){
   localStorage.setItem(preference(),optIn()?'no':'yes');clear();location.reload();
  }
  if(e.target.closest('[data-network-privacy]')){
   if(native())plugin()?.showPrivacyOptionsForm().catch(()=>{});
   else window.googlefc?.showRevocationMessage?.()
  }
 });
 function google(slot,v){
  if(!optIn()||!slot.isConnected||v!==version||document.hidden)return;
  if(native()){
   const sdk=plugin(),adId=network[window.Capacitor.getPlatform()];
   if(!sdk||!/^ca-app-pub-\d+\/\d+$/.test(adId))return;
   queue=queue.then(async()=>{
    let info=await sdk.requestConsentInfo();
    if(info.isConsentFormAvailable&&info.status==='REQUIRED')info=await sdk.showConsentForm();
    if(!info.canRequestAds||version!==v||!slot.isConnected)return;
    await sdk.initialize({initializeForTesting:false});
    if(version!==v||!slot.isConnected||document.querySelector('dialog[open]'))return;
    const feed=await window.ravnNetwork.NativeAdFeed.create({feedId:'repbook-'+v,adId,npa:true,template:'small',
      visibleArea:()=>({x:0,y:0,width:innerWidth,height:Math.max(0,innerHeight-110)})});
    if(version!==v||!slot.isConnected||document.querySelector('dialog[open]')){await feed.destroy();return}
    nativeFeed=feed;
    slot.style.minHeight='132px';feed.attach('sponsor-'+v,slot);
   }).catch(()=>{if(version===v)clear()});
  }else if(/^ca-pub-\d+$/.test(network.client)&&/^\d+$/.test(network.unit)&&window.__tcfapi){
   // No tag until the configured certified CMP reports an affirmative choice.
   window.__tcfapi('addEventListener',2,(tc,ok)=>{
    if(!ok||!tc||!['tcloaded','useractioncomplete'].includes(tc.eventStatus))return;
    if(!tc.vendor?.consents?.[755]||!tc.purpose?.consents?.[1]){slot.replaceChildren();return}
    if(v!==version||!slot.isConnected||slot.childElementCount||!optIn())return;
    if(!document.querySelector('script[data-ravn-google]')){
     const tag=document.createElement('script');tag.async=true;tag.crossOrigin='anonymous';tag.dataset.ravnGoogle='1';
     tag.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+network.client;document.head.append(tag)
    }
    slot.innerHTML='<small>Advertisement</small><ins class="adsbygoogle" style="display:block" data-ad-client="'+network.client+'" data-ad-slot="'+network.unit+'" data-ad-format="auto" data-full-width-responsive="true"></ins>';
    (window.adsbygoogle=window.adsbygoogle||[]).push({});
   });
  }
 }
 function slots(items,post,kind){
  return items.map((x,i)=>post(x)+((i+1)%9===0?`<div class="rs-ad-slot" data-placement="${kind}"></div>`:'')).join('')
 }
 function tile(c){
  return `<article class="rs-sponsor" data-cid="${c.id}"><small>AD · ${esc(c.brand)} · ${plans[c.package][0]}</small><h3>${esc(c.headline)}</h3>
   ${c.media?'<video muted controls playsinline preload="metadata"></video>':''}<p>${esc(c.copy)}</p>
   <div class="rs-ad-actions"><a class="btn-outline" href="${safe(c.destination)}" target="_blank" rel="sponsored noopener noreferrer">Visit sponsor</a><button type="button">Report ad</button></div></article>`
 }
 async function load(){
  clear();const v=version;
  const root=document.querySelector('#ad-centre');if(root){mount(root);return}
  const nodes=[...document.querySelectorAll('.rs-ad-slot[data-placement]')];
  if(!nodes.length||!user()||document.hidden)return;
  nodes.forEach(n=>{n.replaceChildren();n.style.minHeight=''});
  const slot=nodes[0].dataset.placement;
  const {ads=[],google:networkOK}=await api('serve',{slot});
  if(v!==version||!nodes[0].isConnected)return;
  watcher=new IntersectionObserver(entries=>{
   for(const e of entries){
    const item=e.target;clearTimeout(item.viewTimer);
    if(e.intersectionRatio>=.5)item.viewTimer=setTimeout(()=>{
     if(item.isConnected&&!document.hidden&&v===version&&!document.querySelector('dialog[open]')){
      api('view',{id:item.dataset.cid}).catch(()=>{});watcher.unobserve(item)
     }
    },1000)
   }
  },{threshold:[.5]});
  let usedGoogle=false;
  nodes.forEach((node,i)=>{
   const c=ads[i];
   if(!c){if(networkOK&&!usedGoogle){usedGoogle=true;google(node,v)}return}
   if(Date.parse(c.ends)<=Date.now())return;
   node.innerHTML=tile(c);
   const item=node.firstElementChild;watcher.observe(item);video(item.querySelector('video'),c);
   item.querySelector('a').onclick=()=>{api('click',{id:c.id}).catch(()=>{})};
   item.querySelector('button').onclick=async()=>{
    item.querySelector('button').disabled=true;
    try{await api('report',{id:c.id});item.textContent='Thanks. This advert was reported for review.'}
    catch{item.textContent='Please report this advert to info@ravnsouth.com.'}
   };
  });
  if(ads.length)expiry=setTimeout(()=>{if(v===version)nodes.forEach((n,i)=>{if(ads[i]&&Date.parse(ads[i].ends)<=Date.now())n.replaceChildren()})},Math.min(2147483647,Math.max(0,Math.min(...ads.map(c=>Date.parse(c.ends)-Date.now()))+50)))
 }
 return {page,slots,native,preferences,load,clear}
})();
