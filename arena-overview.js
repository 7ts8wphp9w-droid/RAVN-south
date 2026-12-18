(() => {
const play='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 11 7-11 7Z"/></svg>';
const circle=(type,label,icon)=>`<button type="button" class="arena-upload" data-arena-upload="new" data-kind="${type}" aria-label="Upload ${label.toLowerCase()}"><span class="arena-circle">${icon}</span><strong>${label}</strong><small>Tap to upload</small></button>`;
function memberAchievements(includeInput=true) {
 const profile = window.ravnArenaProfile?.() || {
  name: s.name,
  bio: '',
  picture: `<a href="#/profile" class="arena-profile-initial" aria-label="Edit profile">${esc(s.name.slice(0, 1))}</a>`
 };
 return `<section class="arena-member-card" aria-labelledby="arena-member-title">
  <div class="arena-member-heading"><h2 id="arena-member-title">YOUR PROFILE</h2></div>
  <div class="arena-member-identity">${profile.picture}<div><h3>${esc(profile.name)}</h3><p>${esc(profile.bio || 'Every step counts. Keep building your consistency.')}</p></div></div>
  ${includeInput?'<input id="vs-photo" type="file" accept="image/jpeg,image/png,image/webp" hidden aria-label="Choose profile picture">':''}
  ${awardGallery({showHiddenHonours:path()==='/repbook/challenges'})}
  <a class="btn-outline" href="#/repbook/achievements">View achievements</a>
 </section>`;
}
window.repbookMemberSummary=()=>memberAchievements(false);
window.repbookChallengeControls=()=>`<section class="repbook-challenges" aria-label="Repbook challenges"><div class="arena-upload-row">${circle('reel','Reel Challenge',play)}${window.ravnChallengePreviews('reel')}${circle('tag','Tag Challenge','@')}${window.ravnChallengePreviews('tag')}</div><nav class="arena-links" aria-label="Arena shortcuts"><a href="#/repbook/journal?section=leaderboard">Leaderboard in Journal</a><a href="#/repbook/achievements">Badges & trophies</a><button type="button" data-vs="challenge-reels">Challenge Reels</button><button type="button" data-vs="challenge-rules">Challenge Rules</button><button type="button" data-vs="analytics">Analytics</button></nav></section>`;
arena=()=>window.ravnRepbookWrap(`${window.repbookChallengeControls()}<div class="rs-ad-slot" data-placement="arena"></div>${window.ravnTagMatches()}${memberAchievements(false)}`);
document.addEventListener('click',e=>{const button=e.target.closest('[data-arena-upload]');if(button)window.ravnArenaUpload(button.dataset.kind);});
const previousRender=render;render=function(){const old=path();let next=old.replace(/^\/vault(?=\/|$)/,'/repbook').replace(/^\/arena$/,'/repbook/challenges').replace(/^\/arena\//,'/repbook/');if(next!==old)history.replaceState(history.state,'','#'+next);previousRender();document.body.classList.toggle('repbook-social',!!document.querySelector('.vs-shell'));document.body.classList.toggle('arena-active',path().startsWith('/repbook')||path()==='/profile');};
})();

