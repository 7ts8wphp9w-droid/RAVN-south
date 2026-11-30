/* RAVN South Fitness Programmes. This is a client-only preview; live accounts and authoritative scoring need a server. */
const fitnessCategories = [
 {slug:'bulking',title:'BULKING PROGRAMMES',short:'Bulking',subtitle:'BUILD MUSCLE. INCREASE STRENGTH. FUEL YOUR POTENTIAL.',description:'Progressive programmes for building quality muscle, size and strength.',icon:'',hero:'fitness-bulking',features:['Muscle growth','Strength gains','Size & power'],tabs:['All','Upper/Lower','Push Pull Legs','Full Body','Specialised']},
 {slug:'cutting',title:'CUTTING PROGRAMMES',short:'Cutting',subtitle:'GET LEAN. KEEP STRENGTH. REVEAL YOUR BEST.',description:'Train for fat loss while maintaining strength and improving conditioning.',icon:'',hero:'fitness-cutting',features:['Fat loss','Preserve muscle','Improve conditioning'],tabs:['All','Lean Strength','High Intensity','Metabolic','Beginner']},
 {slug:'bodybuilding',title:'BODYBUILDING PROGRAMMES',short:'Bodybuilding',subtitle:'BUILD AESTHETICS. CRAFT YOUR PHYSIQUE.',description:'Targeted hypertrophy and proportion-focused resistance training.',icon:'',hero:'fitness-bodybuilding',features:['Hypertrophy','Aesthetics','Mind–muscle'],tabs:['All','Hypertrophy','Classic','Advanced','Specialised']},
 {slug:'powerlifting',title:'POWERLIFTING PROGRAMMES',short:'Powerlifting',subtitle:'LIFT HEAVY. GET STRONGER.',description:'Improve your squat, bench press and deadlift with structured training.',icon:'',hero:'fitness-powerlifting',features:['Increase maxes','Build strength','Improve technique'],tabs:['All','Beginner','Intermediate','Advanced','Peaking']},
 {slug:'functional',title:'CROSSFIT / FUNCTIONAL CONDITIONING',short:'CrossFit / Functional',subtitle:'BUILD CAPACITY. INCREASE RESILIENCE. BE READY.',description:'Varied conditioning and full-body functional strength training.',icon:'',hero:'fitness-functional',features:['Full-body fitness','Mental toughness','Real-world ready'],tabs:['All','WODs','Conditioning','Hybrid','Competition']},
 {slug:'tempo',title:'TIME UNDER TENSION & EXPLOSIVE TRAINING',short:'Time Under Tension',subtitle:'CONTROL. DRIVE. EXPLODE.',description:'Develop muscular control and athletic power through tempo and explosive work.',icon:'',hero:'fitness-tempo',features:['Muscle control','Explosive power','Athletic performance'],tabs:['All','Tempo','Explosive','Plyometrics','Speed & Power']}
];
function fp(id,category,title,level,days,mins,kind,goal,desc,place='Gym',equipment='Full gym',weeks=10){return {id,category,title,level,days,mins,kind,goal,desc,place,equipment,weeks};}
const fitnessPrograms=[
 fp('upper-lower-mass','bulking','Upper/Lower Mass Build','Intermediate',4,70,'Upper/Lower','Build muscle','Build size and strength with a balanced upper/lower split.'),
 fp('push-pull-legs-bulk','bulking','Push Pull Legs Bulk','Intermediate',6,70,'Push Pull Legs','Build muscle','Higher-volume push, pull and legs training with recovery planned in.'),
 fp('total-mass-blueprint','bulking','Total Mass Blueprint','Advanced',5,85,'Specialised','Build muscle','Higher training volume and progressive overload for experienced lifters.'),
 fp('lean-strength-cut','cutting','Lean Strength Cut','Intermediate',4,55,'Lean Strength','Lose fat','Maintain strength and muscle while pursuing a sustainable cut.'),
 fp('cut-and-condition','cutting','Cut & Condition','Intermediate',5,55,'Metabolic','Lose fat','A combination of resistance training and practical cardio.'),
 fp('shred-protocol','cutting','Shred Protocol','Advanced',6,70,'High Intensity','Lose fat','A higher-demand programme with strength retention as its priority.'),
 fp('hypertrophy-foundation','bodybuilding','Hypertrophy Foundation','Beginner',4,55,'Hypertrophy','Build muscle','A steady foundation for muscular development and technique.'),
 fp('classic-physique','bodybuilding','Classic Physique','Intermediate',5,70,'Classic','Build muscle','Balanced development across muscle groups.'),
 fp('advanced-hypertrophy','bodybuilding','Advanced Hypertrophy','Advanced',6,80,'Advanced','Build muscle','Advanced volume and controlled hypertrophy progression.'),
 fp('strength-wave','powerlifting','Strength Wave','Intermediate',4,70,'Intermediate','Get stronger','Structured waves for the three main powerlifts.'),
 fp('powerlifting-foundation','powerlifting','Powerlifting Foundation','Beginner',3,55,'Beginner','Get stronger','Learn the patterns and build a dependable strength base.'),
 fp('peak-strength','powerlifting','Peak Strength','Advanced',4,85,'Peaking','Get stronger','Preparation for a strength peak with planned recovery.'),
 fp('wod-engine','functional','WOD Engine','Intermediate',5,55,'WODs','Improve conditioning','Varied training sessions for work capacity.'),
 fp('functional-strength','functional','Functional Strength','Intermediate',4,55,'Hybrid','Improve conditioning','A blend of strength and conditioning for day-to-day performance.'),
 fp('crossfit-comp-prep','functional','CrossFit Comp Prep','Advanced',6,80,'Competition','Improve conditioning','Competition preparation for experienced participants.'),
 fp('tempo-hypertrophy','tempo','Tempo Hypertrophy','Intermediate',4,55,'Tempo','Build power','Time-under-tension sessions with controlled lifting.'),
 fp('power-and-speed','tempo','Power & Speed','Advanced',4,55,'Speed & Power','Build power','Develop explosive athletic strength with full recovery between efforts.'),
 fp('plyometric-power','tempo','Plyometric Power','Intermediate',3,40,'Plyometrics','Build power','Develop jump and landing quality with manageable volume.'),
 fp('beginner-strength','beginner','Beginner Strength','Beginner',3,45,'Beginner','Get stronger','Simple introductory gym sessions that build confidence and control.', 'Gym','Basic gym',6),
 fp('home-foundation','home','Home Foundation','Beginner',3,35,'Home','Get stronger','A practical starter routine without a gym membership.', 'Home','Bodyweight',6),
 fp('conditioning-base','conditioning','Conditioning Base','Beginner',3,40,'Conditioning','Improve conditioning','Cardiovascular work you can build into your life.', 'Either','Bodyweight',6),
 fp('strength-power','strength','Strength & Power','Intermediate',4,60,'Strength','Get stronger','Compound strength and well-controlled power movements.'),
 fp('athletic-performance','athletic','Athletic Performance','Intermediate',4,50,'Athletic','Build power','Movement, speed, endurance and coordination training.', 'Either','Minimal equipment')
];
fitnessPrograms.push(
 fp('stretching-beginner','stretching','Beginner Stretching','Beginner',3,10,'Stretching','Improve flexibility','A gentle introduction to stretching, using simple supported positions and a comfortable range of motion.', 'Either','Mat and stable support',6),
 fp('stretching-intermediate','stretching','Intermediate Stretching','Intermediate',3,15,'Stretching','Improve flexibility','Build a consistent full-body flexibility routine with controlled floor-based and standing stretches.', 'Either','Exercise mat',6),
 fp('stretching-advanced','stretching','Advanced Stretching','Advanced',4,20,'Stretching','Improve flexibility','A longer flexibility practice for experienced members, with controlled transitions and individual ranges rather than forced depth.', 'Either','Mat and stable support',6)
);
const fitnessExtras=[['stretching','STRETCHING','Beginner, Intermediate and Advanced flexibility routines',''],['strength','STRENGTH & POWER','Build real strength and perform better',''],['beginner','BEGINNER','Build the right habits. Start here',''],['home','HOME WORKOUTS','Train anywhere, with or without a gym',''],['conditioning','CONDITIONING','Build endurance. Go further',''],['athletic','ATHLETIC PERFORMANCE','Move confidently in the real world','']];
let fitnessState={category:'all',tab:'All',goal:'all',level:'all',days:'all',equipment:'all',place:'all',search:'',savedOnly:false,detailTab:'Overview',detailId:''};
const fc=slug=>fitnessCategories.find(x=>x.slug===slug);
const fitHref=(p)=>'/fitness-programmes/'+p;
const fitnessPhotoDescriptions = {
  'upper-lower-mass': "Jack doing a seated low cable row on a bench",
  'push-pull-legs-bulk': "Jill doing a seated dumbbell shoulder press",
  'total-mass-blueprint': "Jack doing a chest-supported dumbbell row on an incline bench",
  'lean-strength-cut': "Jill brisk walking on an inclined treadmill",
  'cut-and-condition': "Jill pedaling a stationary gym bike in profile",
  'shred-protocol': "Jack performing battle rope waves for conditioning",
  'hypertrophy-foundation': "Jill doing light dumbbell lateral raises with elbows slightly bent",
  'classic-physique': "Jack doing a standing biceps curl with dumbbells",
  'advanced-hypertrophy': "Jill seated using reverse pec deck for rear delts",
  'strength-wave': "Jack doing a moderate barbell back squat in rack",
  'powerlifting-foundation': "Jill practicing conventional deadlift setup with modest plates, Jack coaching",
  'peak-strength': "Jack bracing for a competition bench press inside a rack with Jill spotting",
  'wod-engine': "Jill using a rowing ergometer, side view",
  'functional-strength': "Jack farmer carrying two kettlebells down a turf lane",
  'crossfit-comp-prep': "Jill doing a competition-style wall ball throw to a high target, Jack holding a stopwatch",
  'tempo-hypertrophy': "Jack slowly lowering two dumbbells on an incline bench, Jill timing the eccentric phase",
  'power-and-speed': "Jack accelerating from a sprint start on a running track",
  'plyometric-power': "Jill landing with both feet on top of a low plyometric box with soft knees, Jack observing",
  'strength-power': "Jack preparing a two-handed chest pass with a medicine ball towards a training wall",
  'athletic-performance': "Jill performing a lateral bound across cones on an outdoor track",
  'beginner-strength': "Jack at a seated cable row station",
  'conditioning-base': "Jack and Jill walking briskly beside a mountain lake",
  'home-foundation': "Jill practising a chair squat at home",
  'stretching-advanced': "Jack demonstrating a seated wide-leg hip hinge",
  'stretching-beginner': "Jack demonstrating a supported calf stretch",
  'stretching-intermediate': "Jill demonstrating a half-kneeling hip-flexor stretch"
};
function fitnessPhoto(id, compact=false){
 return `<img ${compact?'class="f-stretching-card-image" loading="lazy"':''} src="./assets/training/${id}.webp" alt="${esc(fitnessPhotoDescriptions[id])}" width="768" height="512">`;
}
function categoryPhoto(slug, compact=false){
 const plan=fitnessPrograms.find(p=>p.category===slug);
 return plan?fitnessPhoto(plan.id,compact):'';
}
function flevelTag(level){return `<span class="f-level level-${level.toLowerCase()}">${esc(level)}</span>`}
function fcard(p){let saved=(s.fitnessSaved||[]).includes(p.id);return `<article class="f-program-card" aria-label="${esc(p.title)}"><div class="f-card-top"><span class="f-card-kicker">${esc(fc(p.category)?.short||p.category)}</span><button type="button" class="f-save ${saved?'is-saved':''}" data-action="f-save" data-id="${p.id}" aria-label="${saved?'Unsave':'Save'} ${esc(p.title)}" title="${saved?'Remove saved programme':'Save programme'}">${saved?'Saved':'Save'}</button></div>${fitnessPhoto(p.id,true)}<h3>${esc(p.title)}</h3>${flevelTag(p.level)}${accessLabel(p.level)}<div class="f-meta"><span> ${p.days} days/week</span><span> ${p.mins} min</span></div><p>${esc(p.desc)}</p><a class="f-arrow" href="#${fitHref('programme/'+p.id)}" aria-label="View ${esc(p.title)} details">VIEW PROGRAMME</a></article>`}
function ffilterList(){return fitnessPrograms.filter(p=> (fitnessState.category==='all'||p.category===fitnessState.category) && (fitnessState.tab==='All'||p.kind.toLowerCase()===fitnessState.tab.toLowerCase()||p.level.toLowerCase()===fitnessState.tab.toLowerCase()) && (fitnessState.goal==='all'||p.goal===fitnessState.goal) && (fitnessState.level==='all'||p.level===fitnessState.level) && (fitnessState.days==='all'||String(p.days)===fitnessState.days) && (fitnessState.equipment==='all'||p.equipment===fitnessState.equipment) && (fitnessState.place==='all'||p.place===fitnessState.place||(fitnessState.place==='Either'&&p.place==='Gym')) && (!fitnessState.savedOnly||(s.fitnessSaved||[]).includes(p.id)) && (`${p.title} ${p.desc} ${p.category} ${p.kind}`.toLowerCase().includes(fitnessState.search.toLowerCase())))}
function fresults(){const list=ffilterList();return `<div class="f-result-head"><span><strong>${list.length}</strong> programme${list.length!==1?'s':''} found</span><a href="#/fitness-programmes/progress">My training progress</a></div><div class="f-card-grid">${list.length?list.map(fcard).join(''):'<div class="f-empty">No programmes match those filters. <button data-action="f-clear">Clear filters</button></div>'}</div>`}
function foption(id,label,opts){return `<label class="f-control"><span>${label}</span><select data-f-filter="${id}" aria-label="${label}">${opts.map(([v,t])=>`<option value="${esc(v)}" ${fitnessState[id]===v?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`}
function ffilters(){return `<div class="f-filters"><label class="f-control f-search"><span>SEARCH PROGRAMMES</span><input type="search" id="fSearch" data-f-filter="search" value="${esc(fitnessState.search)}" placeholder="Search by programme, focus or goal"></label>${foption('goal','GOAL',[['all','All goals'],...['Build muscle','Lose fat','Get stronger','Improve conditioning','Build power','Improve flexibility'].map(x=>[x,x])])}${foption('level','LEVEL',[['all','All levels'],...['Beginner','Intermediate','Advanced'].map(x=>[x,x])])}${foption('days','DAYS PER WEEK',[['all','Any'],...[3,4,5,6].map(x=>[String(x),x+' days'])])}${foption('place','LOCATION',[['all','Any'],['Gym','Gym'],['Home','Home'],['Either','Either']])}<label class="f-toggle"><input type="checkbox" data-f-filter="savedOnly" ${fitnessState.savedOnly?'checked':''}> Saved only</label><button class="btn-outline f-reset" data-action="f-clear">CLEAR FILTERS</button></div>`}
function fcategoryLinks(){return `<div class="f-category-grid">${fitnessCategories.map(c=>`<a href="#${fitHref('category/'+c.slug)}" class="f-category-tile">${categoryPhoto(c.slug,true)}<strong>${esc(c.short.toUpperCase())}</strong><small>${esc(c.features[0])} →</small></a>`).join('')}${fitnessExtras.map(([slug,title,sub,icon])=>`<a href="#${fitHref('category/'+slug)}" class="f-category-tile">${categoryPhoto(slug,true)}<strong>${title}</strong><small>${sub} →</small></a>`).join('')}</div>`}
function fhero(slug){return `<section class="f-hero">${categoryPhoto(slug)}</section>`}
function fitnessLanding(){fitnessState.category='all';fitnessState.tab='All';return `<div class="f-root"><div class="f-home-hero"><img src="./assets/home-hero-angular.webp" alt="RAVN South training system with Coach Jack and Coach Jill"/></div><section class="f-intro"><div class="wrap"><div class="eyebrow">RAVN SOUTH · DO IT. PROVE IT.</div><h1>FITNESS PROGRAMMES</h1><p>STRUCTURED PROGRAMMES. REAL PROGRESS. A STRONGER YOU.</p><div class="f-hero-actions"><a class="btn" href="#/fitness-programmes/find">EXPLORE PROGRAMMES →</a><a class="btn-outline" href="#/fitness-programmes/progress">MY PROGRESSION</a></div></div></section>${programmeLevelChoices('training')}${section('CHOOSE YOUR TRAINING',fcategoryLinks())}${section('FIND YOUR PROGRAMME',`<div id="fitness-filter-panel">${ffilters()}</div><div id="fitness-results">${fresults()}</div>`)}${section('YOUR FITNESS JOURNEY',`<div class="f-journey"><div><h3>TRAINING PROGRESSION</h3><p>Track completed sessions, personal consistency and progress towards your next RAVN Arena level.</p>${btn('/fitness-programmes/progress','VIEW TRAINING PROGRESSION',true)}</div><div><h3>RAVN ARENA</h3><div class="stat"><strong>${s.points} pts</strong><span>Demo achievement score</span></div><div class="progress"><span style="width:${pct()}%"></span></div>${btn('/repbook/challenges','VIEW ARENA →',true)}</div><div><h3>YOUR TRAINING PATH</h3><p>Looking for the original Foundation, Form & Control and phase-based plans?</p>${btn('/training','VIEW YOUR TRAINING PATH',true)}</div></div>`)}</div>`}
function fitnessFind(){fitnessState.category='all';fitnessState.tab='All';return `<div class="f-root">${pageHero('FIND YOUR PROGRAMME','FILTER. EXPLORE. BUILD YOUR JOURNEY.','Choose what fits your goals, routine and experience. Advanced programmes require earned readiness.')} ${section('PROGRAMME FINDER',`<div id="fitness-filter-panel">${ffilters()}</div><div id="fitness-results">${fresults()}</div>`)}</div>`}
function fitnessCategory(slug){if(fitnessState.category!==slug)fitnessState.tab='All';const c=fc(slug), extra=fitnessExtras.find(x=>x[0]===slug);if(!c&&!extra)return notFound();if(fitnessState.category!==slug){fitnessState.tab='All';fitnessState.goal='all';fitnessState.level='all';fitnessState.days='all';fitnessState.place='all';fitnessState.equipment='all';fitnessState.search='';fitnessState.savedOnly=false}fitnessState.category=slug;const name=c?c.title:extra[1], desc=c?c.description:extra[2];return `<div class="f-root"><div class="wrap f-breadcrumb"><a href="#/fitness-programmes">Fitness programmes</a><span>›</span>${esc(name)}</div>${fhero(slug)}<section class="f-intro f-intro-small"><div class="wrap"><div class="eyebrow">${c?'TRAINING CATEGORY':'EXPLORE YOUR OPTIONS'}</div><h1>${esc(name)}</h1><p>${esc(c?c.subtitle:desc)}</p>${c?`<div class="f-features">${c.features.map((x,i)=>`<span>${esc(x)}</span>`).join('')}</div>`:''}</div></section>${section('EXPLORE PROGRAMMES',`<div class="f-tabs">${['all',...programmeLevels].map(l=>`<button class="f-tab ${fitnessState.level===l?'current':''}" data-action="f-level" data-level="${l}">${l==='all'?'All levels':l+' · '+'Subscription'}</button>`).join('')}</div><div class="f-tabs">${(c?c.tabs:['All']).map(t=>`<button class="f-tab ${fitnessState.tab===t?'current':''}" data-action="f-tab" data-tab="${esc(t)}">${esc(t.toUpperCase())}</button>`).join('')}</div><div id="fitness-results">${fresults()}</div><div class="f-category-bottom"><a class="btn-outline" href="#/fitness-programmes">← ALL CATEGORIES</a><a class="btn" href="#/fitness-programmes/find">FIND YOUR PROGRAMME →</a></div>`)}</div>`}
function favEnabled(p){return(s.fitnessSaved||[]).includes(p.id)}
const fitnessRecoveryDay = [
 'Optional easy movement',
 'Easy walk at a comfortable pace · 10–15 min',
 'Gentle shoulder circles and ankle rocks · 2 × 8 per side'
];
let fitnessOpenDay;

function fPlanWithWorkouts(id){
 return fitnessPrograms.find(plan=>plan.id===id)||programData.find(plan=>plan.id===id);
}

function fWorkoutDays(plan){
 return [...fitnessWorkouts[plan.id], fitnessRecoveryDay];
}

function fCanOpenWorkout(plan){
 return programmeAllowed(plan.level)&&!advancedTrainingLocked(plan);
}

function fWorkoutDayKey(plan,day){
 return plan.id+'|'+day;
}

function fReadWorkoutChecks(plan,day){
 const progress=s.fitnessWorkoutChecks;
 if(progress?.week!==journalWeekStart(journalDay()))return [];
 return progress.days[fWorkoutDayKey(plan,day)]||[];
}

function fWorkoutCount(completed,total){
 return completed===total?'Complete':`${completed}/${total} complete`;
}

function fDayButton(plan,session,day){
 const [focus,...exercises]=session;
 const recovery=session===fitnessRecoveryDay;
 const open=fitnessOpenDay?.program===plan.id&&fitnessOpenDay.day===day;
 const checked=fReadWorkoutChecks(plan,day);
 const count=exercises.filter(exercise=>checked.some(item=>item.exercise===exercise)).length;
 return `<button type="button" class="f-week-day${recovery?' f-rest':''}" data-action="f-open-day"
   data-id="${plan.id}" data-day="${day}" aria-expanded="${open}" aria-controls="fitness-day-checklist">
   <strong>${recovery?'Recovery':'Day '+(day+1)}</strong>
   <span>${esc(focus)}</span>
   <small data-workout-count>${fWorkoutCount(count,exercises.length)}</small>
 </button>`;
}

function fWorkoutChecklist(plan,day){
 const session=fWorkoutDays(plan)[day];
 const [focus,...exercises]=session;
 const recovery=session===fitnessRecoveryDay;
 const checked=fReadWorkoutChecks(plan,day);
 const guidance=recovery?'Take a rest day or choose some easy movement.':
   plan.category==='stretching'?'Move slowly, breathe normally and keep each stretch in a comfortable range.':
   'Warm up before your main sets. Keep the load and pace appropriate for your experience.';
 const recorded=logged('training');
 return `<section class="f-day-checklist" aria-labelledby="fitness-day-heading">
   <h3 id="fitness-day-heading" tabindex="-1">${recovery?'Recovery':'Day '+(day+1)} · ${esc(focus)}</h3>
   <p>${guidance}</p>
   <div class="f-exercise-list">${exercises.map((exercise,index)=>`<label class="f-exercise">
     <input type="checkbox" class="f-exercise-check" data-program="${plan.id}" data-day="${day}" data-index="${index}"
       ${checked.some(item=>item.exercise===exercise)?'checked':''}>
     <span>${esc(exercise)}</span>
   </label>`).join('')}</div>
   ${recovery?'':`<button type="button" class="btn" data-action="f-complete" data-id="${plan.id}" data-day="${day}"
     ${recorded?'disabled':''}>${recorded?'✓ TRAINING RECORDED TODAY':'RECORD TRAINING IN JOURNAL'}</button>`}
 </section>`;
}

function fWorkoutPlan(plan){
 const activeDay=fitnessOpenDay?.program===plan.id?fitnessOpenDay.day:null;
 return `<p class="f-workout-help">Tap a day to see its exercises. Ticks are saved on this device for the current training week, starting Monday.</p>
   <div class="f-week-grid">${fWorkoutDays(plan).map((day,index)=>fDayButton(plan,day,index)).join('')}</div>
   <div id="fitness-day-checklist">${activeDay===null?'':fWorkoutChecklist(plan,activeDay)}</div>`;
}

function fSelectWorkoutDay(plan,day){
 const panel=document.getElementById('fitness-day-checklist');
 const wasOpen=fitnessOpenDay?.program===plan.id&&fitnessOpenDay.day===day;
 fitnessOpenDay=wasOpen?undefined:{program:plan.id,day};
 document.querySelectorAll('[data-action="f-open-day"]').forEach(button=>{
  button.setAttribute('aria-expanded',String(!wasOpen&&Number(button.dataset.day)===day));
 });
 panel.innerHTML=wasOpen?'':fWorkoutChecklist(plan,day);
 if(!wasOpen)document.getElementById('fitness-day-heading').focus();
}

function fChangeWorkoutCheck(input){
 const plan=fPlanWithWorkouts(input.dataset.program);
 if(!plan||!fCanOpenWorkout(plan))return;
 const day=Number(input.dataset.day);
 const session=fWorkoutDays(plan)[day];
 const exercise=session?.[Number(input.dataset.index)+1];
 if(!exercise)return;
 const date=journalDay();
 const week=journalWeekStart(date);
 const checked=fReadWorkoutChecks(plan,day).filter(item=>item.exercise!==exercise);
 if(input.checked)checked.push({exercise,date});
 if(s.fitnessWorkoutChecks?.week!==week)s.fitnessWorkoutChecks={week,days:{}};
 const days=s.fitnessWorkoutChecks.days;
 const key=fWorkoutDayKey(plan,day);
 if(checked.length)days[key]=checked;
 else delete days[key];
 try{
  save();
 }catch{
  toast('This browser could only keep your ticks until you close or reload the page.');
 }
 const count=session.slice(1).filter(movement=>checked.some(item=>item.exercise===movement)).length;
 document.querySelector(`[data-action="f-open-day"][data-day="${day}"] [data-workout-count]`).textContent=
   fWorkoutCount(count,session.length-1);
}

function fRecordWorkout(plan,day){
 if(!programmeAllowed(plan.level)){navto('/membership');return;}
 if(!s.joined){navto('/login');return;}
 if(advancedTrainingLocked(plan)){toast('Build eight recorded sessions first.');return;}
 if(logged('training')){toast('Training already recorded today.');return;}
 const session=fitnessWorkouts[plan.id][day];
 if(!session)return;
 const exercises=session.slice(1);
 const date=journalDay();
 const checkedToday=fReadWorkoutChecks(plan,day).filter(item=>item.date===date);
 const completed=exercises.filter(exercise=>checkedToday.some(item=>item.exercise===exercise));
 if(completed.length<Math.min(2,exercises.length)){
  toast('Tick at least two exercises from this day that you completed today.');
  return;
 }
 rememberJournalWorkout(plan,day+1,completed);
 navto(journalRoute('training'));
}

function fDetailBody(p){if(!programmeAllowed(p.level))return programmeLock(p.level);if(advancedTrainingLocked(p)&&['Workout Plan','Exercises'].includes(fitnessState.detailTab))return '<div class="notice">Advanced training unlocks after eight recorded training sessions in this demo. Build consistency with a suitable Beginner or Intermediate plan first.</div>';const t=fitnessState.detailTab, completed=s.fitnessSessions?.filter(x=>x.program===p.id).length||0;switch(t){case 'Workout Plan':case 'Exercises':return fWorkoutPlan(p);case 'Progression':return `<div class="stats"><div class="stat"><strong>${completed}</strong><span>Recorded sessions</span></div><div class="stat"><strong>${s.points}</strong><span>Arena points (demo)</span></div></div><p>Track your training effort consistently and adjust gradually. Advanced access is earned through demonstrated readiness, not simply purchased.</p>${btn('/fitness-programmes/progress','OPEN TRAINING PROGRESSION',true)}`;case 'Nutrition':return `<h3>NUTRITION SUPPORT</h3><p>Training is supported by sustainable nutrition habits. Explore your six-week rotation without restricting your personal life unnecessarily.</p>${btn('/nutrition','OPEN NUTRITION PLANS',true)}`;case 'FAQ':return `<details open><summary>Is this programme suitable for beginners?</summary><p>This plan is listed as ${esc(p.level)}. Start with a suitable foundation and obtain individual guidance if needed.</p></details><details><summary>Can I start any advanced programme?</summary><p>Advanced options require achieved readiness and consistency; they aren't unlocked by purchasing a more expensive membership.</p></details><details><summary>Will tracking count towards the Arena?</summary><p>One training completion may earn 10 points per day in this local demonstration. Real accounts will need verified scoring.</p></details>`;default:return `<div class="f-facts"><div><span>Goal</span><strong>${esc(p.goal)}</strong></div><div><span>Level</span><strong>${esc(p.level)}</strong></div><div><span>Frequency</span><strong>${p.days} days a week</strong></div><div><span>Duration</span><strong>${p.weeks} weeks (illustrative)</strong></div><div><span>Session length</span><strong>${p.mins} minutes</strong></div><div><span>Equipment</span><strong>${esc(p.equipment)}</strong></div></div><h3>WHAT YOU’LL ACHIEVE</h3><ul class="f-benefits"><li>Follow a structured progression</li><li>Build habits that fit around everyday life</li><li>Improve confidence and exercise technique</li><li>Recognise effort and consistency</li></ul>`}}
function fitnessDetail(id){let p=fitnessPrograms.find(x=>x.id===id);if(!p)return notFound();if(fitnessState.detailId!==id){fitnessState.detailId=id;fitnessState.detailTab='Overview'}let c=fc(p.category), locked=!programmeAllowed(p.level)||(advancedTrainingLocked(p));const tabs=['Overview','Workout Plan','Exercises','Progression','Nutrition','FAQ'];return `<div class="f-root"><div class="wrap f-breadcrumb"><a href="#/fitness-programmes">Fitness programmes</a><span>›</span><a href="#${fitHref('category/'+p.category)}">${esc(c?.short||p.category)}</a><span>›</span>${esc(p.title)}</div><section class="section f-details-section"><div class="wrap"><div class="f-detail-hero f-programme-photo-hero"><div class="f-detail-visual">${fitnessPhoto(p.id)}</div><div class="f-detail-info"><div class="eyebrow">RAVN SOUTH · TRAINING PROGRAMME</div><h1>${esc(p.title.toUpperCase())}</h1><p class="f-detail-sub">${p.category==='stretching'?'MOVE FREELY. BUILD YOUR ROUTINE.':'BUILD REAL PROGRESS. DO IT. PROVE IT.'}</p><p>${esc(p.desc)}</p><div class="f-meta">${flevelTag(p.level)}${accessLabel(p.level)}<span> ${p.days} days/week</span><span> ${p.mins} min</span></div><div class="f-detail-actions"><button class="btn" data-action="f-start" data-id="${id}">${!programmeAllowed(p.level)?'SUBSCRIPTION REQUIRED':s.program===p.title?'✓ SELECTED PROGRAMME':locked?'EARN ACCESS TO START':'START PROGRAMME →'}</button><button class="btn-outline" data-action="f-save" data-id="${id}">${favEnabled(p)?'SAVED':'SAVE'}</button></div>${locked?'<p class="mini">All levels require a subscription. Preview available. Advanced start access unlocks after eight recorded training sessions in this demo; real eligibility needs a verified account.</p>':''}</div></div><div class="f-detail-tabs">${tabs.map(t=>`<button class="f-tab ${fitnessState.detailTab===t?'current':''}" data-action="f-detail-tab" data-tab="${t}">${t.toUpperCase()}</button>`).join('')}</div><div class="f-detail-content">${fDetailBody(p)}</div></div></section></div>`}
function fitnessProgress(){const sessions=s.fitnessSessions||[], days=Array.from({length:8},(_,i)=>{let date=new Date();date.setDate(date.getDate()-(7-i)*7);let count=sessions.filter(x=>{let d=new Date(x.date);return d>date&&d<=new Date(date.getTime()+7*86400000)}).length;return{date,count}});const max=Math.max(1,...days.map(x=>x.count));return `<div class="f-root">${pageHero('TRAINING PROGRESSION','TRACK YOUR WORK. SEE YOUR PROGRESS.','Your sessions, achievements and next steps — saved privately on this device in the demonstration.')}${section('YOUR PROGRESSION',`${memberNotice()}<div class="f-stats"><div><span>WORKOUTS COMPLETED</span><strong>${sessions.length}</strong></div><div><span>TRAINING THIS MONTH</span><strong>${sessions.filter(x=>x.date.slice(0,7)===month()).length}</strong></div><div><span>PERSONAL BESTS</span><strong>${(s.fitnessPBs||[]).length}</strong></div><div><span>TOTAL ARENA POINTS</span><strong>${s.points}</strong></div></div><div class="f-progress-layout"><div class="f-chart card"><h3>TRAINING SESSIONS · LAST 8 WEEKS</h3><div class="f-bars">${days.map((d,i)=>`<div class="f-bar-col"><div class="f-bar" style="height:${Math.max(3,d.count/max*100)}%" title="${d.count} sessions"></div><small>W${i+1}</small></div>`).join('')}</div><p class="mini">Demonstration activity only. No sample numbers are presented as your actual achievements.</p></div><div class="card"><h3>NEXT STEP</h3><p>Selected programme: <strong>${esc(s.program)}</strong></p><p>Training today: <strong>${logged('training')?'Completed':'Not yet recorded'}</strong></p>${btn('/fitness-programmes','BROWSE PROGRAMMES →')}<div class="line"></div><h3>YOUR ARENA LEVEL</h3><p>Level ${level()} · ${rankProgress()} / ${pointsPerRank} points to the next level</p><div class="progress"><span style="width:${pct()}%"></span></div>${btn('/repbook/challenges','VIEW ARENA →',true)}</div></div>`)}</div>`}
function fitnessRoute(p){if(p==='/fitness-programmes')return fitnessLanding();if(p.startsWith('/fitness-programmes/level/')){const level=programmeLevels.find(x=>x.toLowerCase()===p.split('/')[3]);if(!level)return notFound();fitnessState={...fitnessState,level,category:'all',goal:'all',days:'all',equipment:'all',place:'all',search:'',savedOnly:false};return fitnessFind()}if(p==='/fitness-programmes/find')return fitnessFind();if(p==='/fitness-programmes/progress')return fitnessProgress();if(p.startsWith('/fitness-programmes/category/'))return fitnessCategory(p.split('/')[3]);if(p.startsWith('/fitness-programmes/programme/'))return fitnessDetail(p.split('/')[3]);return notFound()}
function fUpdateResults(){let el=document.getElementById('fitness-results');if(el)el.innerHTML=fresults()}
function fAction(b){switch(b.dataset.action){case 'f-level':fitnessState.level=b.dataset.level;render();return true;case 'f-tab':fitnessState.tab=b.dataset.tab;document.querySelectorAll('[data-action="f-tab"]').forEach(x=>x.classList.toggle('current',x===b));fUpdateResults();return true;case 'f-detail-tab':fitnessState.detailTab=b.dataset.tab;render();return true;case 'f-clear':fitnessState={...fitnessState,goal:'all',level:'all',days:'all',equipment:'all',place:'all',search:'',savedOnly:false,tab:'All'};render();return true;case 'f-save':s.fitnessSaved=s.fitnessSaved||[];s.fitnessSaved=s.fitnessSaved.includes(b.dataset.id)?s.fitnessSaved.filter(x=>x!==b.dataset.id):[...s.fitnessSaved,b.dataset.id];save();toast(s.fitnessSaved.includes(b.dataset.id)?'Programme saved':'Programme removed from saved');render();return true;case 'f-start':{const p=fitnessPrograms.find(x=>x.id===b.dataset.id);if(!p)return true;if(!programmeAllowed(p.level)){navto('/membership');toast('This programme requires a subscription.');return true}if(!s.joined){toast('Join the member demo first to track a programme.');navto('/signup');return true}if(advancedTrainingLocked(p)){toast('Advanced programmes unlock after earned training consistency.');return true}s.program=p.title;s.fitnessActive=p.id;save();fitnessState.detailTab='Workout Plan';toast('Programme selected · workout plan ready');render();return true;}case 'f-open-day':case 'f-complete':{
 const plan=fPlanWithWorkouts(b.dataset.id);
 const day=Number(b.dataset.day);
 if(!plan||!fWorkoutDays(plan)[day])return true;
 if(b.dataset.action==='f-complete')fRecordWorkout(plan,day);
 else if(fCanOpenWorkout(plan))fSelectWorkoutDay(plan,day);
 return true;
}default:return false}}
function fFilterChange(target){let key=target.dataset.fFilter;if(!key)return false;fitnessState[key]=target.type==='checkbox'?target.checked:target.value;fUpdateResults();return true}
