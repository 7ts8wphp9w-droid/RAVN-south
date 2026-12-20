(() => {
  const previousRender=render;
  let account=null, ready=false, issue='', destination='/repbook',generation=0;
  let awaitingConfirmation=null;
  const ageField='<label style="display:flex;align-items:center;gap:.65rem"><input style="width:1.2rem;height:1.2rem;flex:none" type="checkbox" name="ageConfirmation" required> I confirm that I am 16 or older.</label>';
  const agreementVersion='2026-12-20';
  const agreementLaunch=Date.parse('2026-12-20T03:44:18Z');
  const needsAgreement=user=>Date.parse(user.created_at)>=agreementLaunch && user.user_metadata?.membership_agreement_version!==agreementVersion;
  const agreementField=`<div><p>Read the <a href="#/terms" target="_blank" rel="noopener">Terms and Conditions</a> and <a href="#/disclaimer" target="_blank" rel="noopener">Disclaimer</a> before you join. Both open separately.</p><label style="display:flex;align-items:flex-start;gap:.65rem"><input style="width:1.2rem;height:1.2rem;flex:none" type="checkbox" name="membershipAgreement" required> I have read and agree to the Terms and Conditions and acknowledge the Disclaimer.</label></div>`;
  const acceptance=()=>({membership_agreement_version:agreementVersion,membership_agreement_accepted_at:new Date().toISOString()});
  let recovering = recoveryRedirect;
  render=function(){
    const route=path();
    const forgot=route==='/forgot-password';
    const auth=recovering||forgot||route==='/signup'||route==='/login';
    if(route==='/contact' || route==='/privacy' || route==='/terms' || route==='/disclaimer' || (ready && account && !auth && route!=='/')){
      document.body.classList.remove('gateway-active');
      previousRender();
      return;
    }
    if(!auth && route!=='/' && /^\/[a-z0-9/-]+$/i.test(route)){
      const target=location.hash.slice(1);
      destination=onJournal()&&/^\/[a-z/-]+\?section=[a-z]+$/.test(target)?target:route;
    }
    document.body.classList.remove('repbook-social','arena-active');
    document.body.classList.add('gateway-active');
    const signup=route==='/signup';
    const welcome=ready&&!issue&&!account&&!awaitingConfirmation&&!auth;
    let body;
    if(issue)body='<p role="alert">'+esc(issue)+'</p><button class="gate-primary" data-retry>Try again</button>';
    else if(!ready)body='<p role="status">Opening ravnsouth…</p>';
    else if(recovering && (account || awaitingConfirmation))body=`<form class="gate-form" id="new-password-form"><h1>Set a new password</h1>
      <label>New password<input name="password" type="password" minlength="8" autocomplete="new-password" required></label>
      <label>Confirm password<input name="repeat" type="password" autocomplete="new-password" required></label>
      <p role="status"></p><button class="gate-primary">Save new password</button></form>`;
    else if(forgot || recovering)body=`<form class="gate-form" id="reset-request"><h1>Reset password</h1>
      <p class="mini"><a href="#/privacy">Privacy notice</a></p>
      <label>Email<input name="email" type="email" autocomplete="email" required></label>
      <p role="status">${recovering?'Open a fresh recovery link to continue.':''}</p><button class="gate-primary">Send reset link</button></form>`;
    else if(awaitingConfirmation)body=`<form class="gate-form" id="age-confirmation-form"><h1>Before you enter</h1>${awaitingConfirmation.user_metadata?.age_16_plus_declared===true?'':ageField}${needsAgreement(awaitingConfirmation)?agreementField:''}<p role="status"></p><button class="gate-primary">Continue</button><button type="button" class="gate-secondary" data-logout>Log out</button></form>`;
    else if(account)body='<nav><a class="gate-primary" style="width:min(100%, 15rem)" href="#/home">Enter site</a></nav>';
    else if(auth)body=`<form class="gate-form" id="gateway-form"><h1>${signup?'Join ravnsouth':'Log in'}</h1>
      <p class="mini"><a href="#/privacy">Privacy notice</a></p>
      ${signup?'<label>Display name<input name="displayName" required minlength="2" maxlength="45" autocomplete="nickname"></label>':''}
      <label>Email<input name="email" type="email" autocomplete="email" required></label>
      <label>Password<input name="password" type="password" autocomplete="${signup?'new-password':'current-password'}" ${signup?'minlength="8"':''} required></label>
      ${signup?ageField+agreementField:''}
      <p role="status" id="gate-status"></p><button class="gate-primary">${signup?'Create free account':'Log in'}</button>
      ${signup?'':'<a href="#/forgot-password">Forgot password?</a>'}
      <a href="#/${signup?'login':'signup'}">${signup?'Already a member? Log in':'Create a free account'}</a></form>`;
    else body='<h1 class="welcome-title">Welcome to Ravnsouth</h1><p class="welcome-copy">Start your fitness journey at your own pace. Track your progress in your private Journal, share your wins in Repbook and take on challenges in Arena. Earn badges and trophies as you reach new milestones.</p><nav><a class="gate-primary" href="#/signup">Sign up free</a><a class="gate-secondary" href="#/login">Log in</a></nav>';
    if(welcome&&community.referral&&route==='/repbook/challenges/'+community.referral.target_challenge){
      body='<h1 class="welcome-title">Arena Challenge</h1><p class="welcome-copy">Join ravnsouth free to watch the challenge, give Reps or post your own entry.</p><nav><a class="gate-primary" href="#/signup">Sign up free</a><a class="gate-secondary" href="#/login">Log in</a></nav>';
    }
    document.getElementById('app').innerHTML=`<main class="gate${welcome?' gate-welcome':''}">${auth?pageBack(forgot&&!recovering?'/login':'/'):''}<section class="gate-brand"><img src="./assets/ravn-angular-logo.png" alt="ravnsouth">${body}<p class="mini"><a href="#/contact">Safety reports and appeals</a></p></section>${!auth&&ready&&!issue&&!awaitingConfirmation?'<section class="gate-community"><a class="gate-book" href="#/repbook"><span><img class="repbook-app-symbol" src="./assets/repbook-app-symbol.svg" alt=""></span><strong>Repbook</strong></a>'+(account?'':'<a class="gate-book gate-arena" href="#/arena"><strong>Arena</strong></a>')+'</section>':''}</main>`;
  };
  async function session(user){
    if(!awaitingConfirmation && user?.id===account?.id && ready && !issue)return;
    const ticket=++generation;
    account=null;awaitingConfirmation=null;ready=false;issue='';community.clear();premiumSandbox.reset();memberBilling.reset();
    s=structuredClone(defaults);render();
    try{
      if(user && (user.user_metadata?.age_16_plus_declared!==true || needsAgreement(user))){
        awaitingConfirmation=user;
        ready=true;
        render();
        return;
      }
      if(user){
        const referredChallenge=await community.prepare(user);
        if(ticket!==generation)return;
        if(referredChallenge&&destination==='/repbook')destination='/repbook/challenges/'+referredChallenge;
        s={...structuredClone(defaults),...JSON.parse(localStorage.getItem('ravn-member-'+user.id)||'{}'),joined:true,tier:'Free'};
        await syncJournalProgress();
        if(ticket!==generation)return;
        await window.loadCommunity();
        if(ticket!==generation)return;
        account=user;
        save();
      }
      ready=true;
      if(account && !recovering && (['/signup','/login'].includes(path())||!location.hash.startsWith('#/')))navto(destination);
    }catch(e){if(ticket===generation)issue=e.message}
    if(ticket===generation){render();if(account)void (premiumSandbox.enabled()?premiumSandbox:memberBilling).refresh()}
  }
  save=()=>{if(account)localStorage.setItem('ravn-member-'+account.id,JSON.stringify(s))};
  document.addEventListener('click',async event=>{
    if(event.target.closest('[data-retry]'))location.reload();
    if(event.target.closest('[data-logout]')){
      const {error}=await community.client.auth.signOut({scope:'local'});
      if(error)toast(error.message);else navto('/');
    }
  });
  document.addEventListener('submit',async event=>{
    const form=event.target;
    if(form.id==='age-confirmation-form'){
      event.preventDefault();
      if(!awaitingConfirmation || !form.reportValidity())return;
      const button=form.querySelector('button');
      if(button.disabled)return;
      button.disabled=true;
      try{
        const {data,error}=await community.client.auth.updateUser({data:{age_16_plus_declared:true,...(form.elements.membershipAgreement?.checked?acceptance():{})}});
        if(error)throw error;
        await session(data.user);
      }catch(error){form.querySelector('[role=status]').textContent=error.message}
      finally{button.disabled=false}
      return;
    }
    if(form.id==='reset-request' || form.id==='new-password-form'){
      event.preventDefault();
      const button=form.querySelector('button');
      if(button.disabled)return;
      button.disabled=true;
      const status=form.querySelector('[role=status]');
      try{
        if(form.id==='reset-request'){
          const {error}=await community.client.auth.resetPasswordForEmail(form.elements.email.value.trim(),{redirectTo:location.origin+'/'});
          if(error)throw error;
          status.textContent='If your email is registered, check your inbox for a password reset link.';
        }else{
          const password=form.elements.password.value;
          if(password!==form.elements.repeat.value)throw Error('Enter the same password in both fields.');
          const {error}=await community.client.auth.updateUser({password});
          if(error)throw error;
          recovering=false;
          navto('/repbook');render();toast('Password updated');
        }
      }catch(error){status.textContent=error.message}finally{button.disabled=false}
      return;
    }
    if(form.id!=='gateway-form')return;
    event.preventDefault();const button=form.querySelector('button');button.disabled=true;
    const status=form.querySelector('[role=status]');
    try{
      const credentials={email:form.elements.email.value.trim(),password:form.elements.password.value};
      const signup=!!form.elements.displayName;
      const name=form.elements.displayName?.value.trim();
      if(signup&&name.length<2)throw Error('Enter at least two characters for your display name.');
      const metadata={display_name:name};
      if(signup){
        if(!form.elements.ageConfirmation.checked)throw Error('Confirm that you are 16 or older to join.');
        if(!form.elements.membershipAgreement.checked)throw Error('Read and accept the Terms and Conditions and acknowledge the Disclaimer to join.');
        Object.assign(metadata,acceptance());
        metadata.age_16_plus_declared=true;
      }
      if(signup&&community.referral)metadata.arena_referral=community.referral.link;
      const {error,data}=signup?await community.client.auth.signUp({...credentials,options:{data:metadata,emailRedirectTo:location.origin+'/'}}):await community.client.auth.signInWithPassword(credentials);
      if(error)throw error;
      if(signup&&!data.session){status.textContent='Check your inbox for the confirmation link, then log in.';form.elements.password.value=''}
    }catch(e){status.textContent=e.message}finally{button.disabled=false}
  });
  render();
  community.recordReferralOpen().catch(error=>console.warn('Challenge link open failed',error.message));
  community.client.auth.onAuthStateChange((event,sessionData)=>{if(event==='PASSWORD_RECOVERY')recovering=true;
    if(!sessionData && event==='SIGNED_OUT')recovering=false;
    setTimeout(()=>session(sessionData?.user),0)});
})();
