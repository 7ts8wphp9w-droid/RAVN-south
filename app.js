/* RAVN South interactive site prototype. Data remains in the visitor's browser. */
const A='./assets/';
const $=(s)=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const journeyImages={training:'training-seated-hood.webp',nutrition:'nutrition-hd.webp',mentality:'mentality.webp'};
const nav=[['/home','Home'],['/fitness-programmes','Fitness Programmes'],['/nutrition','Nutrition'],['/mentality','Mentality'],['/repbook','Repbook'],['/journal','Journal'],['/coaches','Coaches'],['/profile','Profile']];
const defaults={name:'RAVN Member',joined:false,tier:'Free',points:0,logs:[],program:'Foundation Strength',posts:[],likes:[],groups:[],messages:[],nutrition:[],stories:[],gifts:[],buddies:[],searchTerm:'',goals:[],visibility:'members',email:'',notices:true};
let s=structuredClone(defaults);
function save(){}
function path(){return decodeURI(location.hash.slice(1)||'/').split('?')[0].replace(/\/$/,'')||'/'}
function navto(p){location.hash='#'+p}
function toast(msg){let old=$('.toast');if(old)old.remove();let d=document.createElement('div');d.className='toast';d.textContent=msg;document.body.appendChild(d);setTimeout(()=>d.remove(),2900)}
const today=()=>new Date().toISOString().slice(0,10);
const month=()=>new Date().toISOString().slice(0,7);
function journalProgressLog({action,activity_day,period,points}){
 return {key:action,date:activity_day,period,points,label:journalSections[action]?.title||action};
}
function updateLevelPoints(){
 const awardPoints=(s.regularAwardPoints||0)+(s.tagWinPoints||0);
 s.points=s.logs.reduce((total,log)=>total+log.points,awardPoints);
}
async function syncJournalProgress(){
 const state=s;
 const actions=await community.journalProgress();
 if(s!==state)return;
 s.logs=actions.map(journalProgressLog);
 updateLevelPoints();
}
const logged=key=>s.logs.some(log=>log.key===key&&log.period===journalDay());
const pointsPerRank=50;
const rankProgress=()=>s.points%pointsPerRank;
const level=()=>Math.floor(s.points/pointsPerRank)+1;
const pct=()=>Math.min(100,Math.round(rankProgress()*100/pointsPerRank));
const avatar=n=>`<span class="avatar">${esc(n).split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase()}</span>`;
function profilePhotoWithLevel(photo,memberLevel=level()){
 if(!Number.isSafeInteger(memberLevel)||memberLevel<1)return photo;
 return `<div class="profile-photo-with-level">${photo}<span class="profile-level" aria-label="Level ${memberLevel}">LVL ${memberLevel}</span></div>`;
}
function pageBack(fallback='/'){
 return `<div class="wrap page-return"><button type="button" class="site-back" aria-label="Back" data-site-back="${fallback}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg></button></div>`;
}
function backFallback(route){
 if(route.startsWith('/repbook/'))return '/repbook';
 if(route.startsWith('/nutrition/'))return '/nutrition';
 if(route==='/journal')return '/home';
 if(route==='/hall-of-fame')return '/repbook/challenges';
 return '/';
}
const btn=(href,label,outline=false)=>`<a class="${outline?'btn-outline':'btn'}" href="#${href}">${label}</a>`;
const pageHero=(title,sub,desc)=>`<section class="hero-custom"><div class="wrap"><div class="eyebrow"><span style="text-transform:none">ravnsouth</span> · DO IT. PROVE IT.</div><h1>${title}</h1><div class="eyebrow" style="color:var(--accent)">${sub}</div><p class="lead">${desc}</p></div></section>`;
const section=(title,body,after='')=>`<section class="section"><div class="wrap"><div class="sectionhead"><h2>${title}</h2>${after}</div>${body}</div></section>`;
const card=(html,cls='')=>`<article class="card ${cls}">${html}</article>`;
const footlinks=[['/about','Our Story'],['/media','Media'],['/coaches','Meet the Coaches'],['/membership','Subscriptions'],['/contact','Contact'],['/faq','FAQs'],['/privacy','Privacy'],['/terms','Terms'],['/disclaimer','Disclaimer']];
function header(){let p=path();return `<header class="topbar"><div class="topinner"><a class="brand" href="#/"><img class="brand-logo" src="./assets/ravn-angular-logo.png" alt="RAVN SOUTH"></a><nav class="nav" id="mainnav">${nav.map(([u,n])=>`<a class="${u===p||(u!=='/'&&p.startsWith(u+'/'))?'active':''}" href="#${u}">${n}</a>`).join('')}</nav><div class="topactions"><a class="btn-soft small account-link" href="#${s.joined?'/profile':'/login'}">${s.joined?'MY PROFILE':'MEMBER LOGIN'}</a><button type="button" class="btn-soft small menu-btn" data-action="menu" aria-label="Open navigation">☰</button></div></div></header>`}
function footer(){return `<footer class="footer"><div class="wrap"><div class="footer-cols"><div><div class="brand"><img class="brand-logo" src="./assets/ravn-angular-logo.png" alt="RAVN SOUTH — DO IT. PROVE IT."></div></div><div><h4>Explore</h4>${nav.slice(1,5).map(([p,n])=>`<a href="#${p}">${n}</a>`).join('')}</div><div><h4>Members</h4>${[['/profile','Profile'],['/journal','Journal'],['/settings','Settings'],['/goals','Goals']].map(([p,n])=>`<a href="#${p}">${n}</a>`).join('')}</div><div><h4>Information</h4>${footlinks.map(([p,n])=>`<a href="#${p}">${n}</a>`).join('')}</div></div><div class="foot-bottom">© ${new Date().getFullYear()} ravnsouth · Free membership includes Repbook and Arena. Paid coaching, training and nutrition access is coming soon. <a href="#/disclaimer">Site disclaimer</a>.</div></div></footer>`}
function memberNotice(){return !s.joined?`<div class="notice">This is a working prototype. <a href="#/login" style="text-decoration:underline">Enter the member demo</a> to try progress tracking. Your changes are saved on this device only.</div>`:''}

function ravenHeader(){return '<img src="./assets/ai-choose.webp" alt="Ravnsouth AI — Choose your coach. Jack · Training, Jill · Mentality" style="width:100%;height:auto;display:block;max-width:850px;margin:auto" />'}
function gymChooser(){return `<div class="gym-choice">${ravenHeader()}<div class="gym-buttons"><a href="#/coach/jack">Jack · Training</a><a href="#/coach/jill">Jill · Mentality</a></div></div>`}
function coachingHub(){return '<section class="gym-hub"><a href="#/repbook" class="btn-soft">← Repbook</a>'+gymChooser()+'<p class="mini">'+(premiumSandbox.enabled()?'Owner AI preview':(memberBilling.coach('jack')||memberBilling.coach('jill')?'Ask a question on any topic. Jack specialises in training and nutrition. Jill specialises in mindset and habits.':'Choose a coach to check access or try a scripted demo.'))+'</p></section>'}
function home(){return `<section class="hero-crop hero-short clickable-hero"><img src="./assets/home-hero-angular.webp" alt="RAVN South original website hero with Jack and Jill against a mountain landscape"></section><div class="home-hero-actions"><a class="btn home-start-button" href="#/signup" aria-label="Start your RAVN South journey">START YOUR JOURNEY →</a></div><div class="wrap" style="padding-top:14px"><div class="eyebrow center">STRENGTH · ENDURANCE · VITALITY · MENTALITY · LONGEVITY</div></div>${section('BUILD YOUR JOURNEY',`<div class="grid cols3">${[['training','TRAINING','Build strength. Build endurance. Build you.','/fitness-programmes'],['nutrition','NUTRITION','Real food. Real energy. Real results.','/nutrition'],['mentality','MENTALITY','A strong mind builds a stronger life.','/mentality']].map(([im,t,sub,p])=>im==="mentality"?`${gymChooser()}`:`<a class="image-tile journey-tile ${im==='nutrition'?'nutrition-hd-tile':''}" href="#${p}" aria-label="Explore ${t.toLowerCase()}"><img src="${A+(im==='training'?'training-seated-hood':im==='nutrition'?'nutrition-hd':im)}.webp" alt="${t}: ${sub}">${im==='nutrition'?`<div class="nutrition-tile-copy"><svg viewBox="0 0 48 56" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M8 3v14c0 8 12 8 12 0V3M14 3v48M35 3c-10 0-10 25 0 25s10-25 0-25Zm0 25v23"/></g></svg><h3>NUTRITION</h3><p>REAL FOOD. REAL ENERGY.<br>REAL RESULTS.</p><span>VIEW PLANS →</span></div>`:''}</a>`).join('')}</div>`)}${section('YOUR COMMUNITY. YOUR PROGRESS.',`<div class="grid cols3 restored-community-grid">${[['repbook','REPBOOK','Share your journey. Challenge friends. Celebrate progress.','Open Repbook', 'repbook-angular.webp','Friends at a lakeside picnic wearing RAVN SOUTH kit'],['repbook/challenges','RAVN ARENA','Compete in reel challenges or tag a friend.','Enter Arena','arena-angular-awards.webp','Arena trophy and medals with the angular RAVN SOUTH logo'],['journal','YOUR JOURNAL','Write about your day and earn points as you go.','Open Journal','dashboard-angular.webp','Ravnsouth notebook overlooking a mountain lake at sunrise']].map(([route,title,copy,cta,image,alt])=>`<a class="restored-community-card" href="#/${route}"><div class="restored-community-photo"><img src="./assets/${image}" alt="${alt}" loading="lazy" style="inset:0;width:100%;height:100%;object-fit:cover"></div><div class="restored-community-copy"><h3>${title}</h3><p>${copy}</p><span class="btn-outline">${cta}</span></div></a>`).join('')}</div>`)}<section class="section"><div class="wrap"><div class="callout"><div><div class="eyebrow">THE FIRST STEP COUNTS</div><h2>DO IT. PROVE IT.</h2><p>Progress starts with turning up, not being perfect.</p></div>${btn('/signup','Start your journey →')}</div></div></section>`}
const programData=[{id:'form-control',title:'Form & Control',tag:'Week 1 · Begin with confidence',desc:'Controlled movements, technique and a manageable routine.'},{id:'foundation',title:'Foundation',tag:'Week 2 · Build your base',desc:'Build dependable habits and develop strength safely.'},{id:'muscle-building',title:'Muscle Building',tag:'Week 3 · Progressive effort',desc:'Introduce manageable progressive overload while protecting technique.'},{id:'lactic-capacity',title:'Lactic Capacity',tag:'Week 6 · Keep moving forward',desc:'A more demanding phase unlocked as your consistency grows.'}];
function training(){return pageHero('TRAINING','BUILD STRENGTH. BUILD ENDURANCE. BUILD YOU.','Structured training that meets you where you are. Earn points for following through, not chasing someone else’s numbers.')+section('YOUR TRAINING PATH',`<div class="grid cols4">${programData.map((x,i)=>card(`<div class="eyebrow">${x.tag}</div><h3>${x.title}</h3><div class="eyebrow">${legacyTrainingLevel(x.id)}</div>${accessLabel(legacyTrainingLevel(x.id))}<p>${x.desc}</p>${btn('/training/'+x.id,'View programme',true)}`)).join('')}</div>`)+section('STRETCHING',card('<h3>MOVE FREELY. BUILD YOUR ROUTINE.</h3><p>Explore stretching routines at all three levels. A subscription is required to open a programme.</p>'+btn('/fitness-programmes/category/stretching','Explore stretching',true)))+section('RECORD YOUR TRAINING',card(btn(journalRoute('training'),'Write in your Journal',true)))}
function trainingDetail(slug){const pr=programData.find(x=>x.id===slug);if(!pr)return notFound();if(!programmeAllowed(legacyTrainingLevel(slug)))return pageHero(pr.title.toUpperCase(),legacyTrainingLevel(slug),pr.desc)+section('PROGRAMME ACCESS',programmeLock(legacyTrainingLevel(slug)));return pageHero(pr.title.toUpperCase(),'YOUR TRAINING PROGRAMME',pr.desc)+section('WORKOUT PLAN',`<div class="f-detail-content f-path-workout">${fWorkoutPlan(pr)}<div class="line"></div><button class="btn" data-action="choose-program" data-program="${esc(pr.title)}">Use this programme</button></div>`)+section('YOUR PROGRESS',card(`<p>Selected programme: <strong>${esc(s.program)}</strong></p><p>Training recorded today: <strong>${logged('training')?'Yes':'Not yet'}</strong></p>${btn(journalRoute('training'),'Open Training in your Journal',true)}`))+section('GET GUIDANCE',card(`<h3>Questions about technique?</h3><p>Talk through training concepts with Coach Jack in the interactive demo.</p>${btn('/coach/jack','Ask Coach Jack')}`))}
function nutrition(){return RavnNutrition.hub()}
function rotation(){return RavnNutrition.rotation()}
function nutritionDetail(diet,goal,variation){return RavnNutrition.plan(diet,goal,variation)}
function nutritionSnacks(){return RavnNutrition.snacks()}
function nutritionShopping(){return RavnNutrition.shopping()}
const pillars=[['MOTIVATION','The spark that starts it.','Find the reason that matters to you. It might be feeling more confident, having energy for your family, improving your health or enjoying movement again. Understanding your own reason gives you something to return to when enthusiasm drops. Start with one small action that brings you closer to it.','pillar-motivation'],['DETERMINATION','The grit that keeps you.','Turn your reason into regular action. Determination means keeping manageable promises to yourself, even when the initial excitement fades. Plan what you can realistically do, check in with your progress and learn from difficult days. A missed session is a chance to reset and carry on, rather than give up.','pillar-determination'],['GRATIFICATION','The reward that drives you.','Notice and celebrate what you have achieved, from your first consistent week to feeling stronger or more confident. Enjoy those wins, but watch for the temptation to stop once you see early results. Use each achievement as encouragement to keep going, and choose your next small step.','pillar-gratification'],['SUSTAINABILITY','The balance that lasts.','Build a routine that fits your real life. Training, food choices and personal goals should support your health without overwhelming your family, work or relationships. Choose habits you can afford in time, energy and money. Adjust the plan when life changes so progress remains manageable over the long term.','pillar-sustainability'],['MAINTENANCE','The habits that protect you.','Protect the progress you have worked for. Once you reach a goal, keep the everyday habits that helped you get there: regular movement, balanced meals, rest and honest check-ins. Notice when old patterns return and make small adjustments early. Maintenance means continuing to care for yourself as your needs change.','pillar-maintenance']];
const mentalityBadges=new Map(trophySteps.map(([element,name])=>[name.toUpperCase(),{element,name}]));
const stepJourneyCopy=['Every journey begins with a spark. Find the reason that makes you want to move.','Keep going when the path gets difficult. Build trust in the promises you make to yourself.','Pause in the light of what you have achieved. Enjoy the view, then keep your journey moving.','Find your flow. Let your routine adapt around family, work and the life you want to live.','Put down roots. Keep caring for the habits that protect how far you have come.'];
function elementStepLinks(){
 return `<div class="element-emblems">${pillars.map(([title,tagline],i)=>{
  const {element}=mentalityBadges.get(title);
  return `<a class="element-emblem" href="#/mentality/${title.toLowerCase()}">
   <span class="element-orb">${arenaElementArt(element)}</span>
   <span class="eyebrow">STEP 0${i+1} · ${element.toUpperCase()}</span>
   <h3>${title}</h3><p>${tagline}</p><span class="step-explore">Explore this step →</span>
  </a>`;
 }).join('')}</div>`;
}
function mentality(){return pageHero('FIVE-STEP PROGRAM TO MENTALITY','ONE JOURNEY. FIVE STEPS.','From finding your reason to protecting your progress. Take the journey with Jack and Jill, one step at a time.')+`<section class="mentality-journey-intro"><div class="wrap mentality-journey-pair"><div class="mentality-journey-copy"><div class="eyebrow">FACE THE JOURNEY TOGETHER</div><h2>YOUR NEXT STEP STARTS HERE.</h2><p>Motivation starts the journey. Determination keeps you moving. Gratification celebrates how far you have come. Sustainability makes it part of your life. Maintenance keeps it alive.</p><p>Choose a step below to explore Jack and Jill’s journey through the mountains, picnic, boat trip and coastal bike ride.</p></div></div></section>`+section('EXPLORE THE FIVE STEPS',elementStepLinks())+section('YOUR MENTALITY JOURNEY',`<div class="grid cols2"><a class="approved-coach-card approved-coach-jill" href="#/coach/jill" aria-label="Talk to Coach Jill — mentality and mindset"><img src="${A}coaches-sunrise-approved.webp" alt="Coach Jill with the agreed sunrise, mountains and lake background"><span class="visually-hidden">Talk to Coach Jill</span></a>${card(`<h3>Understand your own reasons</h3><p>Coach Jill can help you reflect on motivation, obstacles, consistency and your five-step program to mentality.</p>${btn('/coach/jill','Talk with Coach Jill')}`)}</div>`)}

function pillarDetail(slug){
 const i=pillars.findIndex(([title])=>title.toLowerCase()===slug);
 if(i===-1)return notFound();
 const p=pillars[i];
 const {element,name}=mentalityBadges.get(p[0]);
 return pageHero('STEP 0'+(i+1)+' · '+p[0],p[1].toUpperCase(),'')+`<section class="step-story-scene">
  <div class="step-story-badge" role="img" aria-label="${name} badge">${arenaElementArt(element)}</div>
  <div class="step-story-caption"><div class="eyebrow">JACK & JILL’S JOURNEY · STEP 0${i+1}</div><p>${stepJourneyCopy[i]}</p></div></section>`+section('PUT IT INTO PRACTICE',`<div class="grid cols2">${card(`<h3>${p[0]} IN ACTION</h3><p>${p[2]}</p><p>What would one small action in this area look like today?</p><a class="btn-outline" href="#/mentality">All five steps</a>`)}${card('<h3>YOUR REFLECTION</h3>'+btn(journalRoute('reflection'),'Write a reflection',true))}</div><nav class="step-story-navigation" aria-label="Move through the five-step journey">${i>0?btn('/mentality/'+pillars[i-1][0].toLowerCase(),'← '+pillars[i-1][0],true):btn('/mentality','← All five steps',true)}${i<4?btn('/mentality/'+pillars[i+1][0].toLowerCase(),pillars[i+1][0]+' →'):btn('/coach/jill','Continue with Jill →')}</nav>`)
}

function vault(){return `<section class="hero-crop clickable-hero"><img src="${A}repbook-angular.webp" alt="Repbook original hero design"><a class="hero-hotspot vault-hotspot" href="#/repbook/feed" aria-label="Join Repbook community"></a></section>${section('CONNECT · SHARE · GROW',`<div class="grid cols5">${[['','Profiles','/profile'],['','Messaging','/messages'],['','Groups','/groups'],['','Stories & Posts','/repbook/feed'],['','Gifting','/repbook/gifting']].map(([ic,n,p])=>card(`<h3>${n}</h3>${btn(p,'Explore',true)}`)).join('')}</div>`)}${section('LATEST FROM REPBOOK',feedInner(),btn('/repbook/feed','See full community feed',true))}${section('MORE WAYS TO CONNECT',`<div class="grid cols3">${[['','MEMBER STORIES','/repbook/stories','Short updates from everyday journeys.'],['','GIFTING','/repbook/gifting','Recognise and encourage another member.'],['','TRAINING BUDDIES','/repbook/buddies','Connect around shared training goals.']].map(([ic,t,href,sub])=>card(`<h3>${t}</h3><p>${sub}</p>${btn(href,'Explore',true)}`)).join('')}</div>`)}`}
const samplePosts=[{id:'s1',name:'Hannah P.',text:'Small win: showed up for the gym even when I nearly turned around. That counts.',likes:24,age:'2 hours ago'},{id:'s2',name:'Mark D.',text:'Meal prep finished for the week. Keeping things simple and sustainable.',likes:18,age:'4 hours ago'},{id:'s3',name:'Emma L.',text:'Feeling more confident with my training form this month.',likes:38,age:'Yesterday'}];
function repDumbbell(){
 return '<svg class="rep-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true" focusable="false"><g transform="rotate(-30 12 12)"><path d="M7 12h10M2 10v4m20-4v4" stroke-linecap="round"/><rect x="3.5" y="6.5" width="3.5" height="11" rx="1"/><rect x="17" y="6.5" width="3.5" height="11" rx="1"/></g></svg>';
}
function feedInner(full=false){const postlist=[...s.posts,...samplePosts].slice(0,full?99:3);return `<div class="grid cols2"><div>${memberNotice()}${card(`<h3>SHARE YOUR JOURNEY</h3><label class="field"><span>Your update</span><textarea id="posttext" maxlength="800" rows="3" placeholder="Share a small win, question or update..."></textarea></label><button class="btn" data-action="post">Share post</button><p class="mini">Demo posts are visible only in your own browser.</p>`)}<div style="height:18px"></div>${postlist.map(p=>card(`<div class="post-header">${avatar(p.name)}<div><strong>${esc(p.name)}</strong><div class="mini">${p.age||'Just now'}</div></div></div><div class="post-body">${esc(p.text)}</div><div class="post-tools"><button data-action="like" data-id="${p.id}" aria-pressed="${s.likes.includes(p.id)}">${repDumbbell()} Rep · ${p.likes+(s.likes.includes(p.id)?1:0)}</button></div>`,'post')).join('')}</div><div>${card(`<h3>POPULAR TOPICS</h3><div class="list">${['Training & Workouts','Nutrition & Recipes','Mindset & Motivation','Progress & Achievements','General Chat','Challenges'].map(x=>`<div class="list-row"><a href="#/groups">${x}</a></div>`).join('')}</div>`)}<div style="height:18px"></div>${card(`<h3>IT’S NOT A RACE.</h3><div class="quote">IT’S YOUR JOURNEY.</div><p>Consistency. Effort. Real progress.</p>${btn('/groups','Find your tribe',true)}`)}</div></div>`}
function feed(){return pageHero('VAULT COMMUNITY','REAL PEOPLE. REAL PROGRESS. TOGETHER.','Celebrate wins, ask questions and support each other.')+section('COMMUNITY FEED',feedInner(true))}
function journalLeaderboard(){return '<p>No badges earned yet this month.</p>'}
function arena(){return pageHero('ARENA','','')+section('ARENA',btn(journalRoute('leaderboard',true),'View leaderboard'))}
function hall(){const honours=[['','CONSISTENCY','Recognised for sustained effort'],['','ACHIEVEMENT','Recognised for major milestones'],['','COMMUNITY','Recognised for encouraging others']];const inner='<div class="grid cols3">'+honours.map(h=>card('<h3>'+h[1]+'</h3><p>'+h[2]+'</p><span class="tag">Future member honours</span>')).join('')+'</div><div class="line"></div><p>No genuine Hall of Fame winners have been recorded in this prototype. Members will be featured once verifiable competition history exists.</p>';return pageHero('HALL OF FAME','CONSISTENCY BUILDS A LEGACY.','The Arena starts afresh every month. The Hall of Fame celebrates long-term achievement.')+section('FOUNDING HONOURS',s.joined?inner:card('<h3>Members-only recognition</h3><p>Enter the member area to view the Hall of Fame.</p>'+btn('/signup','Join RAVN South')),btn('/repbook/challenges','Arena',true))}

function challenges(){
 return pageHero('CHALLENGES','SHOW UP. KEEP GOING.','Recognise consistency, not strength or appearance.')+
 section('MONTHLY CONSISTENCY CHALLENGE',card(btn(journalRoute('challenge'),'Record in your Journal')));
}
function achievements(){return arenaAchievements()}

function profileProgress(){
 return `<section class="profile-progress card" aria-labelledby="profile-progress-title">
 <h2 id="profile-progress-title">Your progress</h2>
 ${journalProgressMeter()}
 ${awardGallery({linkToAchievements:true})}
 <a class="dash-membership" href="#/membership"><b>Subscription plans</b><small>Compare prices</small></a></section>`;
}

const monthlyPlans = [
 ['jack','Coach Jack',499,30,'Training','Plan your next session, ask about technique and adapt your routine when your week changes.'],
 ['jill','Coach Jill',499,30,'Mentality','Use the Five Steps to understand what gets in the way, recover from setbacks and build habits that last.'],
 ['both','Both coaches',799,50,'Training + mentality','Switch between Jack and Jill as you need them. Save £1.99 a month compared with two individual plans.'],
 ['programmes','Training &amp; Nutrition',999,0,'Self-guided','Follow structured workouts and nutrition plans at your own pace. Tick off exercises and track each session.'],
 ['premium','Premium',1999,100,'All included','Get the highest AI allowance for Jack and Jill, plus all nutrition plans and training programmes as you progress.']
];
const monthlyPrice = pence => '£'+(pence/100).toFixed(2);
function membership(){
 const sandbox=premiumSandbox.enabled();
 return `<section class="rs-plans" aria-labelledby="plans-title">
 <header><strong>RAVNSOUTH &nbsp; / &nbsp; MEMBERSHIP</strong>
 <h1 id="plans-title">Subscription plans</h1>
 <p>${sandbox?'Owner preview · Stripe test cards only.':'Choose the training, nutrition and coaching support you need.'}</p></header>
 ${sandbox?premiumSandbox.panel():memberBilling.panel()}
 <div class="rs-free"><div><h2>Free membership</h2><p>Share on Repbook, compete in Arena and keep your Journal. Earn levels, badges and trophies along the way.</p></div><a href="#/repbook">Open Repbook →</a></div>
 <div class="rs-options">${monthlyPlans.map(([id,title,amount,limit,tag,copy])=>`
 <article class="rs-${id}">
 <strong>${tag}</strong><h2>${title}</h2>
 <div><b>${monthlyPrice(amount)}</b> / month</div>
 <p>${copy}</p>
 <span>${limit===100?'Highest AI usage':limit===50?'More AI usage':limit?'Standard AI usage':'AI coaching not included'}</span>
 ${sandbox?"":memberBilling.buy(id,title,amount)} ${limit===30?`<a href="#/coach/${id}">Open ${title} →</a>`:''}
 </article>`).join('')}</div>
 <div class="rs-notes"><h2>How the plans work</h2>
 <p>The two-coach plan gives you more AI usage than a single coach plan. Premium gives you the most. On both plans, usage is shared between Jack and Jill.</p>
 <p>Only Training &amp; Nutrition and Premium include structured programmes. Advanced training still requires earned progress.</p>
 <p>Prices are monthly in GBP. You won’t be charged for using the demos.</p></div></section>`;
}
function login(){return pageHero('MEMBER ACCESS','WELCOME BACK.','Explore the connected member experience in demo mode.')+section('ENTER THE DEMO',`<div style="max-width:550px;margin:auto">${card(`<div class="notice">Demo access only: this is not a secure account login and should not be used with real passwords.</div><label class="field"><span>Your display name</span><input id="demoName" maxlength="45" value="${esc(s.name==='RAVN Member'?'':s.name)}" placeholder="e.g. Alex R."></label><button class="btn" data-action="demo-login">Enter Journal →</button><div class="line"></div><p>New here? <a href="#/signup" style="color:var(--green)">Create a demo profile</a></p>`)}</div>`) }
function signup(){return pageHero('START YOUR JOURNEY','EVERY STEP SHOULD FEEL LIKE AN ACHIEVEMENT.','Create a local demo profile, choose your goals and explore RAVN South.')+section('YOUR FIRST STEP',`<div style="max-width:600px;margin:auto">${card(`<label class="field"><span>Your display name</span><input id="signupName" maxlength="45" placeholder="How should members see your name?"></label><label class="field"><span>Your focus</span><select id="signupGoal"><option>Build consistency</option><option>Build strength</option><option>Improve nutrition</option><option>Build confidence</option><option>Support my general wellbeing</option></select></label><button class="btn" data-action="signup">Create demo profile</button><p class="mini">This local demo doesn't collect a password or register you on a live service.</p>`)}</div>`) }
function profile(){return pageHero('YOUR PROFILE','YOUR STORY. YOUR CHOICE.','Show the progress you choose to share.')+section('PERSONAL PROFILE',`<div class="grid cols2">${card(`<div class="profilehero">${profilePhotoWithLevel(avatar(s.name))}<div><h3>${esc(s.name)}</h3><span class="pill">Community member</span><p>${s.points} points</p></div></div><div class="line"></div><label class="field"><span>Display name</span><input id="profileName" maxlength="45" value="${esc(s.name)}"></label><label class="field"><span>Profile visibility</span><select id="visibility"><option value="members" ${s.visibility==='members'?'selected':''}>Members can see my profile</option><option value="private" ${s.visibility==='private'?'selected':''}>Private profile (demo preference)</option></select></label><button class="btn" data-action="save-profile">Save profile</button>`)}${card(`<h3>YOUR PROGRESS</h3><div class="stat"><strong>${s.points}</strong><span>Points earned</span></div><div class="line"></div><p>Current training path: ${esc(s.program)}</p>${btn('/repbook/achievements','Badges & trophies',true)}<div class="line"></div>${btn('/settings','Account settings',true)}<div class="profile-share-actions"><button class="btn-outline" data-share-profile ${s.visibility==='private'?'disabled':''}>Share profile</button><p class="mini">${s.visibility==='private'?'Your profile is private. Change visibility to share.':'Shares your display name, level and a snapshot of your award totals.'}</p></div>${awardGallery()}`,'profile-progress-card')}</div>`) }
function groups(){let gs=['Strength & Training','Nutrition Together','Mindset & Motivation','New Members','Walkers & Runners','The Accountability Circle'];return pageHero('COMMUNITY GROUPS','FIND YOUR PEOPLE.','Connect with members who share your interests and goals.')+section('DISCOVER GROUPS',`<div class="grid cols3">${gs.map((g,i)=>card(`<h3>${g}</h3><p>Share ideas, encouragement and small victories with like-minded people.</p><button class="btn-outline" data-action="group" data-name="${esc(g)}">${s.groups.includes(g)?'✓ Joined':'Join group'}</button>`)).join('')}</div><p class="mini" style="margin-top:20px">Group memberships are saved locally. Member-to-member rooms require a shared backend.</p>`) }
function messages(){return pageHero('MESSAGING','CONNECTION STARTS WITH A CONVERSATION.','Preview how your member messaging space will look.')+section('YOUR MESSAGES',`<div class="grid cols2">${card(`<h3>DEMO CONVERSATION</h3><div id="messageChat" class="chat">${[{from:'Jack',text:'Welcome to your RAVN South inbox. Real member messaging will become available when secure accounts are connected.'},...s.messages].map(m=>`<div class="bubble ${m.from==='You'?'me':''}">${esc(m.text)}</div>`).join('')}</div><div class="chatinput"><input id="messageText" placeholder="Write a demo message..." maxlength="400"><button class="btn" data-action="message">Send</button></div>`)}${card(`<h3>PRIVACY FIRST</h3><p>In the finished Repbook, members will control who can contact them and what profile information is visible.</p><p class="mini">This messaging panel is local-only: no real message will be sent to another person.</p>${btn('/settings','Privacy settings',true)}`)}</div>`) }
function coaches(){return pageHero('MEET YOUR COACHES','TWO SPECIALITIES. ONE JOURNEY.','Jack supports training and nutrition questions. Jill supports mentality and the five-step program to mentality.')+section('COACH JACK & COACH JILL',btn('/membership','Compare subscriptions',true)+`<div class="approved-coach-grid">${['jack','jill'].map((who,i)=>`<a class="approved-coach-card approved-coach-${who}" href="#/coach/${who}" aria-label="Talk to Coach ${who==='jack'?'Jack — training and nutrition':'Jill — mentality and mindset'}"><img src="${A}${who==='jack'?'coaches-snow-approved.webp':'coaches-sunrise-approved.webp'}" alt="" aria-hidden="true"><span class="visually-hidden">COACH ${who.toUpperCase()} · ${i===0?'Training & nutrition':'Mentality & mindset'} · Talk to ${who==='jack'?'Jack':'Jill'}</span></a>`).join('')}</div>`)}
const coachOpeners={jack:'I’m Jack. What would you like to know?',jill:'I’m Jill. What’s on your mind?'};
function coachPage(who){if(!['jack','jill'].includes(who))return notFound();let isJ=who==='jill';let prompts=isJ?['I struggle with motivation','I feel disappointed after a setback','How do the Five Steps work?']:['Help me start training','How can I progress safely?','How do I stay consistent?'];return '<a href="#/ai-coaching" aria-label="Choose your coach">'+ravenHeader()+'</a>'+section('YOUR COACHING SPACE',btn('/membership','Compare subscriptions',true)+`<div class="grid cols2">${card(`<img src="./assets/ai-${who}.webp" style="display:block;width:100%;height:auto;margin-bottom:16px" alt="${isJ?'Coach Jill — Mentality and Human Behaviour. Understand your habits and work through setbacks with Motivation, Determination, Gratification, Sustainability and Maintenance.':'Coach Jack — Training and Nutrition. Choose exercises for your level, build a weekly training plan and fuel your workouts and recovery.'}"><div class="coach-head"><img class="gym-face" style="object-position:${isJ?'78%':'23%'} center" src="${A}jack-jill-gym.webp" alt=""><div><h3>COACH ${who.toUpperCase()}</h3><p class="mini">${premiumSandbox.enabled()?'Owner AI preview · Sending a question uses the OpenAI API and may incur charges. Your question and recent chat are sent to OpenAI. Leave out personal and medical details.':memberBilling.coach(who)?'AI coaching · Your question and up to four recent messages go to OpenAI. Leave out personal and medical details.':'Send a question to check AI access.'}</p></div></div><div class="line"></div><div class="chat" id="coachChat" role="log" aria-live="polite"><div class="bubble">${coachOpeners[who]}</div></div><div class="chatinput"><input id="coachInput" maxlength="350" placeholder="Ask a question..."><button type="button" class="dm-glass" style="border-radius:50%;width:48px;height:48px;flex:0 0 48px;padding:0;align-self:center" aria-label="Send message" data-action="coach" data-who="${who}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 9 15M22 2l-7 20-6-7-7-6z"/></svg></button></div><div class="tabs" style="margin-top:15px">${prompts.map(t=>`<button class="btn-soft small" data-action="coach-quick" data-who="${who}" data-question="${esc(t)}">${t}</button>`).join('')}</div>`)}${card(`<h3>YOUR COACH'S FOCUS</h3>${isJ?`<p>Jill works through the five-step program to mentality with open questions, helping you understand the motivation behind your actions.</p>${pillars.map(p=>`<div class="list-row">${p[0]} <span class="muted"></span></div>`).join('')}`:`<p>Jack focuses on practical training choices and reinforcing safe, sustainable routines.</p>${programData.map(p=>`<div class="list-row">${p.title} <a href="#/training/${p.id}">View</a></div>`).join('')}`}<p class="mini">${premiumSandbox.enabled()||memberBilling.coach(who)?'AI can make mistakes. For general coaching only. This is not medical care or crisis support.':'A scripted demo is available separately if you don’t have access.'}</p>`)} </div>`)}
function cleanCoachText(value){
 return value.replace(/\[([^\]\n]+)\]\((https?:\/\/[^)]+)\)/g,'$1 ($2)')
 .replace(/^\s{0,3}(?:#{1,6}|>|[-*+•])\s+/gm,'')
 .replace(/^ *(?:[-*_]{3,}|```\w*) *$/gm,'')
 .replace(/(\*\*|__|~~|`)([^\n]+?)\1/g,'$2')
 .replace(/(^|[\s(])([*_])([^\s*_](?:[^*_\n]*?[^\s*_])?)\2(?=[\s.,!?:;)]|$)/g,'$1$3')
 .replace(/\n{3,}/g,'\n\n').trim()
}
function showCoachWords(box,reply,answer,who){
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){reply.textContent=answer;return}
 return new Promise(resolve=>{
   const skip=document.createElement('button'), words=answer.match(/\S+\s*|\s+/g)||[];
   skip.type='button';skip.className='btn-soft small';skip.textContent='Show full reply';
   box.after(skip);
   reply.setAttribute('aria-busy','true');
   const text=document.createTextNode(''),cursor=document.createElement('span');
   cursor.textContent='';cursor.setAttribute('aria-hidden','true');
   let timer,index=0,finished=false;
   function finish(){
     if(finished)return;
     finished=true;clearTimeout(timer);skip.remove();
     reply.textContent=answer;reply.removeAttribute('aria-busy');resolve();
   }
   function tick(){
     if(!box.isConnected||document.hidden||index>=words.length)return finish();
     if(!index)reply.replaceChildren(text,cursor);
     const word=words[index++];
     text.appendData(word);
     box.scrollTop=box.scrollHeight;
     timer=setTimeout(tick,/[.!?]\s*$/.test(word)?450:/[,;:]\s*$/.test(word)?240:Math.min(155,65+word.length*9));
   }
   skip.onclick=finish;
   timer=setTimeout(tick,360);
 });
}

async function sendCoachMessage(who,q){
 const box=$('#coachChat'),input=$('#coachInput');
 if(!box||box.dataset.busy==='yes')return;
 const preview=premiumSandbox.enabled();
 let ai=preview||memberBilling.coach(who);
 if(!ai&&!box.dataset.demo){
   box.dataset.busy='yes';
   try{
     let member;
     try{member=community.identity()}catch{}
     if(member){
       const {data,error}=await community.client.functions.invoke('member-billing',{body:{action:'status'}});
       if(!box.isConnected||community.identity()!==member)return;
       if(error||!data||!data.ready)return toast('Couldn’t verify AI access. Please refresh your membership and try again.');
       ai=data.ends*1000>Date.now()&&[who,'both','premium'].includes(data.tier);
     }
     if(!ai){
       if(!confirm('Live AI needs a signed-in membership for this coach. Try the scripted demo instead? Your question will stay on this device.'))return;
       box.dataset.demo='yes';
     }
   }catch{return toast('Couldn’t verify AI access. Please try again.')}
   finally{box.dataset.busy='no'}
 }
 const label=box.parentElement.querySelector('.coach-head .mini');
 if(label&&!preview)label.textContent=ai?'Live AI coaching':'Scripted demo';
 if(ai&&!preview&&!box.dataset.consent){
   if(!confirm('Send your question and up to four recent messages to OpenAI for AI coaching? Leave out personal and medical details.'))return;
   box.dataset.consent='yes';
 }
 const history=Array.from(box.querySelectorAll('[data-turn]')).slice(-4)
   .map(el=>(el.classList.contains('me')?'Member: ':'Coach: ')+el.textContent.slice(0,400));
 const bubble=(text,mine=false)=>{
   const item=document.createElement('div');
   item.className=mine?'bubble me':'bubble';
   item.textContent=text;
   box.append(item);
   box.scrollTop=box.scrollHeight;
   return item;
 };
 const mine=bubble(q,true);
 if(input&&input.value.trim()===q)input.value='';

 box.dataset.busy='yes';
 const controls=document.querySelectorAll('[data-action="coach"],[data-action="coach-quick"]');
 controls.forEach(el=>el.disabled=true);
 const reply=bubble((who==='jack'?'Jack':'Jill')+' is typing…');
 const issues={
   denied:'Check your membership for access to this coach.',
   setup:'Add OPENAI_API_KEY to Supabase Edge Function secrets to start testing.',
   key:'OpenAI rejected the API key. Check the project key in Supabase.',
   capacity:'OpenAI is busy or the project has reached its spending limit. Check API billing and try later.',
   plan:'Your active test subscription does not include this coach. Check your subscription plans.',
   day:'You’ve used today’s coaching allowance. Try again after midnight UK time.',
   month:'The monthly coaching allowance has been used.',
   slow:'Please wait a few seconds before sending another message.',
   invalid:'Please send a short question of up to 350 characters.',
   unavailable:'AI coaching is unavailable. Please try again later.'
 };
 try{
   if(!ai){await showCoachWords(box,reply,coachReply(who,q),who);return}
   const {data,error}=await community.client.functions.invoke(preview?'premium-sandbox':'member-billing',{body:{action:preview?'coach':'ask',coach:who,message:q,history}});
   if(error||!box.isConnected)throw Error();
   if(typeof data?.answer==='string'&&data.answer){
     await showCoachWords(box,reply,cleanCoachText(data.answer),who);
     reply.style.whiteSpace='pre-wrap';
     mine.dataset.turn=reply.dataset.turn='yes';
   }else reply.textContent=issues[data?.issue]||issues.unavailable;
 }catch{reply.textContent=issues.unavailable}
 finally{
   box.dataset.busy='no';
   controls.forEach(el=>el.disabled=false);
   box.scrollTop=box.scrollHeight;
 }
}

function coachReply(who,q){let t=q.toLowerCase();if(who==='jill'){if(/motivat|why|start/.test(t))return 'What matters most to you about making this change? Is it how you feel, what you enjoy, your health, or something else? There is no one right reason.';if(/setback|fail|disappoint|miss/.test(t))return 'What did you still manage to try? That effort counts. What could make the next attempt a little easier without putting pressure on the rest of your life?';if(/pillar|five.step|mentality program/.test(t))return 'Our five steps are Motivation, Determination, Gratification, Sustainability and Maintenance. Which one feels most relevant to you today?';return 'That sounds important. What would a small, achievable step look like for you — something you could feel good about trying?'}if(/safe|progress|strong|weight/.test(t))return 'Progress gradually, prioritise movement control and leave room for recovery. What movement are you working on and how confident are you with its form?';if(/consistent|start|plan/.test(t))return 'Start with sessions you can genuinely fit into your week. Choose a clear, repeatable plan, then build from there. Would you prefer a full-body foundation or a technique-focused start?';return 'I can help you think through a routine or a technique question. What exercise or training goal would you like to focus on?'}
function settings(){return section('Account settings',card('<p>Manage your display name, picture and visibility on your profile.</p>'+btn('/profile','Edit profile',true)+' <button class="btn-outline" data-logout>Log out</button>') + `<div style="margin:28px auto 8px;text-align:center;color:#c6b3df;font-size:13px;line-height:1.65"><strong style="color:#e7dafa">ravnsouth</strong><br>Version ${window.ravnRelease || "0.2.3 Beta"}<br>© ${new Date().getFullYear()} ravnsouth</div>`)}
function results(){return pageHero('RESULTS & PROGRESS','YOUR PROGRESS HAS A STORY.','Recognise the actions that made a difference.')+section('YOUR JOURNEY SO FAR',`<div class="grid cols3">${card(`<div class="stat"><strong>${s.points}</strong><span>Points earned</span></div>`)}${card(`<div class="stat"><strong>${s.logs.length}</strong><span>Actions recorded</span></div>`)}${card(`<div class="stat"><strong>${level()}</strong><span>Current level</span></div>`)}</div><div class="line"></div>${card(`<h3>RECENT PROGRESS</h3>${s.logs.length?s.logs.slice(0,8).map(x=>`<div class="list-row"><span>${esc(x.label)}</span><span>+${x.points}</span></div>`).join(''):'Your first recorded action will appear here.'}`)}`,btn('/journal','Open Journal')) }
function about(){
  const steps = [
  [
    "Motivation",
    "Motivation is the feeling that makes you want to start. It can come from something as simple as a new pair of running shoes.",
    "I’ve just got my new running shoes. I’ve already tried them on twice and picked out where I want to run. I’m actually looking forward to getting out there."
  ],
  [
    "Determination",
    "Determination is what you draw on when the excitement wears off. You can feel reluctant and still take that first step.",
    "Those new running shoes got me excited yesterday, but now it’s raining and I don’t feel like going. I’m half hoping it’ll rain harder so I’ve got an excuse. Then I think, ‘I can at least get out for ten minutes.’ I lace them up and head out, even though part of me still wants to stay on the sofa."
  ],
  [
    "Gratification",
    "Gratification is that <em>“I did it”</em> feeling. Enjoy it. The trap is feeling so pleased with one good run that you start putting off the next one.",
    "I get home soaked, and I can’t stop smiling. An hour ago I nearly talked myself out of going. I’m proud of myself for getting out there. Before I kick my shoes off, I pick the day I’ll go again."
  ],
  [
    "Sustainability",
    "A routine feels easier to stick with when it fits into your life. If every run leaves you feeling rushed, guilty or torn between people you care about, that’s a reason to adjust it.",
    "I love how I feel after a run, but on Thursdays I spend the whole way home worrying I’ll miss bedtime with the kids. I move that run to Saturday morning. Now I can enjoy the run and the bedtime story."
  ],
  [
    "Maintenance",
    "Once the novelty fades, even a routine you enjoy can slip. Maintenance means noticing when that happens, checking what you need and finding your way back.",
    "I’ve missed a week. My shoes are by the door, and every time I see them I feel a bit guilty. I text my mate, ‘Fancy an easy jog on Sunday?’ When Sunday comes, I’m looking forward to a catch-up. That makes it easier to put my shoes on again."
  ]
];
  const hero = `<section class="hero-custom"><div class="wrap"><div class="eyebrow" style="text-transform:none">ravnsouth · DO IT. PROVE IT.</div><h1>The Five Step Program</h1><p class="lead">One day you’re excited to get out for a run. The next day, the same run feels like a chore. At ravnsouth, the five steps help you recognise what you’re feeling and decide what to do next.</p></div></section>`;
  const sceneDescriptions = [
  "Jill shows Jack her new teal running shoes.",
  "Jill steps into the rain with Jack just behind her.",
  "Jack and Jill high-five after their rainy run.",
  "Jill reads a bedtime story while Jack sits with the family.",
  "Jack and Jill chat as they jog through the park."
];
  return hero + `<section class="section"><div class="wrap grid">${steps.map(([name, explanation, example], index) => card(`<img src="${A}story-${name.toLowerCase()}.webp" alt="${sceneDescriptions[index]}" width="144" height="144" loading="lazy" style="float:right;width:clamp(86px,23vw,144px);height:auto;border-radius:10px;margin:0 0 12px 14px"><h2>${index + 1}. ${name}</h2><p>${explanation}</p><p><em>“${example}”</em></p>`)).join("")}</div></section>`+section('MEET THE TEAM',card(`<h3>JACK & JILL</h3><p>Our two coaching characters support different parts of the same journey.</p>${btn('/coaches','Meet the coaches')}`)) }
const contactAddress = 'info@ravnsouth.com';
function contact(){
  return `<section class="contact-page wrap" aria-labelledby="contact-title">
    <div class="contact-panel">
      <div class="contact-brand">
        <img src="${A}ravn-angular-logo.png" width="2172" height="724" alt="ravnsouth. DO IT. PROVE IT.">
      </div>
      <div class="contact-copy">
        <h1 id="contact-title">Contact</h1>
        <p>For enquiries, feedback or support, please email us.</p>
        <a class="contact-email" href="mailto:${contactAddress}">${contactAddress}</a>
        ${memberSafety.contact()}
      </div>
    </div>
  </section>`;
}
const faqData=[['Do I need to pay to use the community?','Repbook and Arena are free with your account. The Training & Nutrition subscription covers plans and programmes.'],['Can I buy the highest training level?','No. Advanced programme access should be earned through effort, consistency and appropriate milestones, not simply purchased.'],['How does the Arena work?','Members earn legitimate points through training, nutrition, check-ins and challenges. Find the monthly badge leaderboard in your Journal.'],['Are there prizes for first place?','No separate reward is planned. Recognition on the leaderboard is the reward.'],['Is this version live?','Repbook and Arena are open to free members. Shared accounts, payments, AI and social data are not yet connected.']];
function faq(){return pageHero('FREQUENTLY ASKED QUESTIONS','CLEAR ANSWERS.','Learn how the ravnsouth experience works.')+section('YOUR QUESTIONS',`<div class="list">${faqData.map(([q,a])=>`<details class="card" style="padding:17px 22px"><summary style="cursor:pointer;font-weight:700">${q}</summary><p style="margin-top:16px">${a}</p></details>`).join('')}</div>`) }
function privacy(){
 const accountLink=s.joined?btn('/profile','Manage profile',true):btn('/signup','Create a free account',true);
 return section('Privacy notice',card(`
  <p>This notice explains how ravnsouth uses your information to run your account, Repbook and Arena.</p>
  <h3>Membership age</h3><p>You must be 16 or older to use ravnsouth, including Repbook and Arena. We save your age declaration with your account. This check does not collect your date of birth or an identity document.</p>
  <h3>Safety reports and appeals</h3><p>We use the details you email to review concerns, contact affected members and consider appeals. Keep identity documents out of your message.</p>
  <h3>Accounts and activity</h3>
  <p>When you sign up, Supabase uses your email address and password to create and secure your account and to provide email verification and password resets. We use your display name and any profile details you add to identify your activity. We use posts, media, follows, comments, reps, views, challenges and awards to run the community, show results and send activity notifications. Your Journal entries and check-in reflections are saved to your account and visible to you. The monthly leaderboard shows badge totals for discoverable profiles. Other members can see your level when your profile is discoverable.</p>
  <h3>Who can see your information</h3>
  <p>Supabase provides sign-in, the database and media storage. Render hosts the website and handles connection requests. Signed-in members can see shared posts, challenge entries and Reel view totals. The site owner can see aggregate opens, sign-ups, views and Reps from influencer challenge links. If you follow one of these links, we use your signed-in activity to measure the link’s performance. Choosing a private profile hides your profile from the member directory. Content you have shared can still appear in the community.</p>
  <h3>How long information is used</h3>
  <p>We keep the information needed to run your account while it is active. You can delete your posts or use Delete account in your profile settings to remove your account and uploads from the service. Stories, reels and challenge entries appear for up to 24 hours. That period describes when other members can see them. The person who posted can receive a summary of views and reps after expiry.</p>
  <p>Your browser keeps your sign-in session and profile preferences. Clearing site data can remove your preferences and other information stored on that device.</p>
  <h3>Your data protection rights</h3>
  <p>You can ask to access or correct your personal information. Depending on how your data is used, you may also have rights to erasure, restriction, objection or portability. You can raise a concern with the <a href="https://ico.org.uk/make-a-complaint/data-protection-complaints/">Information Commissioner’s Office</a>.</p>
  ${accountLink}`));
}
function terms(){return section('Membership',card('<h3>Membership eligibility</h3><p>You must be 16 or older to use member areas of ravnsouth, including Repbook and Arena. We may restrict accounts while we review credible age concerns. You can appeal through the Contact page.</p><h3>Repbook and Arena</h3><p>A free account lets you share posts and enter challenges. Only upload media you have permission to share. Respect other members and their privacy.</p><p>Training and nutrition subscriptions are coming soon.</p>'+btn('/disclaimer','Site disclaimer',true)))}
function notFound(){return pageHero('PAGE NOT FOUND','LET’S FIND YOUR WAY BACK.','The page you asked for is not part of this build.')+section('KEEP EXPLORING',card(`<h3>YOUR JOURNEY CONTINUES</h3>${btn('/','Home')}`))}

function stories(){return pageHero('MEMBER STORIES','PROGRESS DESERVES TO BE SEEN.','Share a short update about the steps that matter to you.')+section('YOUR STORIES',`${memberNotice()}<div class="grid cols2">${card(`<h3>SHARE A STORY</h3><label class="field"><span>Today’s story</span><textarea id="storyText" maxlength="300" rows="4" placeholder="A small win, a setback you learned from, or something you’re proud of..."></textarea></label><button class="btn" data-action="story">Add story</button><p class="mini">Visible only on this device during the demo; not posted to other members.</p>`)}${card(`<h3>STORYBOARD</h3>${s.stories.length?s.stories.slice(0,12).map(x=>`<div class="list-row"><div><span class="eyebrow">${esc(x.name)}</span><p>${esc(x.text)}</p><small>${new Date(x.at).toLocaleDateString('en-GB')}</small></div></div>`).join(''):'<p>Your first story will appear here.</p>'}`)}</div>`)}
const demoCommunity=['Hannah P.','Mark D.','Emma L.','James K.'];
function gifting(){return pageHero('GIFTING & RECOGNITION','ENCOURAGEMENT IS A STRENGTH.','Show support for effort, growth, kindness and consistency.')+section('SEND A GESTURE',`${memberNotice()}<div class="grid cols2">${card(`<h3>RECOGNISE A MEMBER</h3><label class="field"><span>Choose a demonstration member</span><select id="giftTo">${demoCommunity.map(n=>`<option>${n}</option>`).join('')}</select></label><label class="field"><span>Choose a gift</span><select id="giftType"><option>Consistency Star</option><option>Well Done</option><option>Great Encouragement</option><option>Keep Going</option></select></label><label class="field"><span>Your message</span><input id="giftMessage" maxlength="100" placeholder="You inspired me to keep showing up"></label><button class="btn" data-action="gift">Send demo gesture</button><p class="mini">This is a personal local demonstration. Nothing is delivered to another user.</p>`)}${card(`<h3>YOUR SENT GESTURES</h3>${s.gifts.length?s.gifts.map(x=>`<div class="list-row"><span><strong> ${esc(x.type)}</strong> for ${esc(x.to)}<br><small>${esc(x.message)}</small></span><span class="mini">Demo</span></div>`).join(''):'<p>Celebrate someone’s progress with a first gesture.</p>'}`)}</div>`)}
function buddies(){return pageHero('TRAINING BUDDIES','YOU DO NOT HAVE TO DO IT ALONE.','Explore a future matching space based on shared interests, not appearance.')+section('FIND YOUR TRIBE',`${memberNotice()}<div class="grid cols3">${[['Strength training','Hannah P.','Build technique together'],['Everyday walking','Mark D.','Consistency matters more than speed'],['Nutrition accountability','Emma L.','Share meal-prep motivation']].map(([interest,name,detail])=>card(`<div class="eyebrow">${interest}</div><h3>${name}</h3><p>${detail}</p><button class="btn-outline" data-action="buddy" data-name="${name}">${s.buddies.includes(name)?'✓ Interest saved':'Save interest'}</button>`)).join('')}</div><p class="mini">People shown are illustrative. This feature does not connect or disclose anyone’s location.</p>`)}
function media(){return pageHero('MEDIA LIBRARY','STORIES. LESSONS. MOMENTUM.','A home for future RAVN South training, nutrition and mentality videos.')+section('EXPLORE THE COLLECTION',`<div class="grid cols3">${[['training','TRAINING TECHNIQUES','/fitness-programmes','Build confident, controlled movement.'],['nutrition','NUTRITION GUIDES','/nutrition','Learn sustainable meal routines.'],['mentality','THE FIVE-STEP PROGRAM','/mentality','Understand the purpose behind each step.']].map(([img,title,url,desc])=>card(`<img class="banner-img" src="${A+journeyImages[img]}" alt="${title}"><h3 style="margin-top:18px">${title}</h3><p>${desc}</p>${btn(url,'Explore related content',true)}`)).join('')}</div><p class="mini" style="margin-top:20px">Video uploads and streaming will be connected when you provide the approved media.</p>`)}
function goals(){return pageHero('YOUR GOALS','SMALL STEPS. REAL DIRECTION.','Define achievable steps without sacrificing the balance of home, family, work and health.')+section('YOUR PERSONAL GOAL LIST',`${memberNotice()}<div class="grid cols2">${card(`<label class="field"><span>One achievable next step</span><input id="goalText" maxlength="150" placeholder="e.g. Get to the gym twice this week"></label><button class="btn" data-action="add-goal">Add a goal</button>`)}${card(`<h3>YOUR GOALS & REFLECTIONS</h3>${s.goals.length?s.goals.map((g,i)=>`<div class="list-row"><span>${esc(g)}</span><button class="btn-soft small" data-action="remove-goal" data-index="${i}" aria-label="Remove goal">Remove</button></div>`).join(''):'<p>Choose something you can realistically work towards.</p>'}`)}</div>`)}

function render(){const legacyRoute={'/achievements':'/repbook/achievements','/dashboard':'/journal','/repbook/dashboard':'/repbook/journal','/accountability':journalRoute('accountability'),'/repbook/leaderboard':journalRoute('leaderboard',true)}[path()];if(legacyRoute)history.replaceState(history.state,'','#'+legacyRoute);const p=path();let content=(p==='/'||p==='/home')?home():p.startsWith('/fitness-programmes')?fitnessRoute(p):p==='/training'?training():p.startsWith('/training/')?trainingDetail(p.split('/')[2]):p==='/nutrition'?nutrition():p==='/nutrition/rotation'?rotation():p==='/nutrition/snacks'?nutritionSnacks():p==='/nutrition/shopping'?nutritionShopping():p.startsWith('/nutrition/plan/')?nutritionDetail(p.split('/')[3],p.split('/')[4],p.split('/')[5]):p==='/mentality'?mentality():p.startsWith('/mentality/')?pillarDetail(p.split('/')[2]):p==='/repbook'?vault():p==='/repbook/feed'?feed():p==='/repbook/stories'?stories():p==='/repbook/gifting'?gifting():p==='/repbook/buddies'?buddies():p==='/repbook/challenges'?arena():p==='/repbook/achievements'?achievements():p==='/journal'||p==='/repbook/journal'?journal(p==='/repbook/journal'):p==='/hall-of-fame'?hall():p==='/challenges'?challenges():p==='/achievements'?achievements():p==='/membership'?membership():p==='/login'?login():p==='/signup'?signup():p==='/profile'?profile():p.startsWith('/profile/shared/')?sharedProfile(p.slice('/profile/shared/'.length)):p==='/groups'?groups():p==='/messages'?messages():p==='/ai-coaching'?coachingHub():p==='/coaches'?coaches():p.startsWith('/coach/')?coachPage(p.split('/')[2]):p==='/settings'?settings():p==='/results'?results():p==='/goals'?goals():p==='/media'?media():p==='/about'?about():p==='/contact'?contact():p==='/faq'?faq():p==='/privacy'?privacy():p==='/terms'?terms():p==='/disclaimer'?siteDisclaimer():notFound();const programmeNotice=/^\/(fitness-programmes|training|nutrition)(\/|$)/.test(p)?'<div class="notice wrap"><strong>Coming soon</strong> · Training and nutrition subscriptions</div>':'';
const notices=programmeNotice+disclaimerNotice(p);
const nutritionPlanView=/^\/nutrition\/(plan\/.*|rotation|snacks|shopping)$/.test(p);
$('#app').innerHTML=header()+`<main class="page">${p!=='/'?pageBack(backFallback(p)):''}${nutritionPlanView?content+notices:notices+content}</main>`+footer();document.title=p==='/'?'ravnsouth | Training, Nutrition & Mentality':'ravnsouth · '+(onJournal()?'Journal':p.startsWith('/profile/shared/')?'Member profile':p==='/'?'Home':p.split('/').filter(Boolean).map(x=>x.replace(/-/g,' ')).join(' / '));}
// Route changes and scroll restoration are handled by navigation.js.
document.addEventListener('click',e=>{let b=e.target.closest('[data-action]');if(!b)return;let action=b.dataset.action;if(action.startsWith('f-')&&fAction(b)){e.preventDefault();return}let v=id=>document.getElementById(id)?.value||'';
if(action==='story'){let t=v('storyText').trim();if(!s.joined)return navto('/signup');if(t.length<3)return toast('Write a little more to share.');const chime=repbookSounds.posting();s.stories.unshift({name:s.name,text:t,at:new Date().toISOString()});save();chime?.();render();toast('Story saved to this device');return}
if(action==='gift'){if(!s.joined)return navto('/signup');s.gifts.unshift({to:v('giftTo'),type:v('giftType'),message:v('giftMessage')});save();render();toast('Demo gesture saved');return}
if(action==='buddy'){if(!s.joined)return navto('/signup');let n=b.dataset.name;s.buddies=s.buddies.includes(n)?s.buddies.filter(x=>x!==n):[...s.buddies,n];save();render();toast('Matching preference saved locally');return}
if(action==='add-goal'){if(!s.joined)return navto('/signup');let t=v('goalText').trim();if(t.length<3)return toast('Add a short goal.');s.goals.unshift(t);save();render();toast('Goal saved');return}
if(action==='remove-goal'){s.goals.splice(Number(b.dataset.index),1);save();render();toast('Goal removed');return}
if(action==='menu'){$('#mainnav').classList.toggle('open');return}
if(action==='choose-program'){const plan=programData.find(x=>x.title===b.dataset.program);if(!plan||!programmeAllowed(legacyTrainingLevel(plan.id)))return navto('/membership');s.program=b.dataset.program;save();toast('Programme selected');render();return}
if(action==='post'){let text=v('posttext').trim();if(!s.joined)return navto('/login');if(text.length<3)return toast('Write a little more before posting.');const chime=repbookSounds.posting();s.posts.unshift({id:'p'+Date.now(),name:s.name,text,likes:0,age:'Just now'});save();chime?.();toast('Post added to your local demo feed');render();return}
if(action==='like'){let id=b.dataset.id;s.likes=s.likes.includes(id)?s.likes.filter(x=>x!==id):[...s.likes,id];save();render();return}
if(action==='demo-login'||action==='signup'){let name=(action==='signup'?v('signupName'):v('demoName')).trim();if(name.length<2)return toast('Please enter a display name (at least 2 characters).');s.name=name;s.joined=true;if(action==='signup')s.goals=[v('signupGoal')];save();toast('Welcome to RAVN South');navto('/profile');return}
if(action==='save-profile'){let name=v('profileName').trim();if(name.length<2)return toast('Please enter a valid display name.');s.name=name;s.visibility=v('visibility');save();toast('Profile preferences saved');render();return}
if(action==='group'){let g=b.dataset.name;s.groups=s.groups.includes(g)?s.groups.filter(x=>x!==g):[...s.groups,g];save();toast(s.groups.includes(g)?'Joined your demo group':'Left demo group');render();return}
if(action==='message'){let msg=v('messageText').trim();if(!msg)return toast('Write a message.');const chime=repbookSounds.posting();s.messages.push({from:'You',text:msg});save();chime?.();render();return}
if(action==='coach'||action==='coach-quick'){let who=b.dataset.who,q=action==='coach-quick'?b.dataset.question:v('coachInput').trim();if(!q)return toast('Write a question.');void sendCoachMessage(who,q);return}
if(action==='save-settings'){s.notices=$('#noticecheck').checked;s.visibility=v('settingsVisibility');save();toast('Preferences saved');render();return}
if(action==='reset'){if(confirm('Clear your local RAVN South demo profile, posts and progress?')){s={...defaults};save();toast('Demo data reset');navto('/')}return}
});
document.addEventListener('input',e=>{if(e.target.dataset.fFilter==='search')fFilterChange(e.target)});
document.addEventListener('change',e=>{
 if(e.target.dataset.fFilter&&e.target.dataset.fFilter!=='search'){fFilterChange(e.target);return}
 if(e.target.matches('.f-exercise-check'))fChangeWorkoutCheck(e.target);
});
document.addEventListener('change',e=>{if(e.target.matches('.mealcheck')){let k=today()+'-'+e.target.dataset.meal;s.nutrition=e.target.checked?[...new Set([...s.nutrition,k])]:s.nutrition.filter(v=>v!==k);save();toast('Meal planner updated')}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='coachInput'){e.preventDefault();$('[data-action="coach"]')?.click()}if(e.key==='Enter'&&e.target.id==='messageText'){e.preventDefault();$('[data-action="message"]')?.click()}});
render();

