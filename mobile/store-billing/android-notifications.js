/* Per-member, per-device settings. No remote tokens or customer data are stored. */
const androidNotifications=window.androidNotifications=(()=>{
 const plugin=()=>window.Capacitor?.Plugins?.RavnNotifications;
 let permission='unknown',requesting=false;
 function key(){try{return 'repbook-device/'+community.identity()}catch{return null}}
 function enabled(){try{return !!key()&&permission==='granted'&&localStorage.getItem(key())==='on'}catch{return false}}
 const description=()=>!plugin()?'Device notifications are unavailable in this build. In-app alerts remain available.':permission==='denied'?'Notifications are blocked in Android Settings. Allow them there to receive device alerts.':enabled()?'Device activity alerts are on. In-app notifications are always available.':'Device activity alerts are off. In-app notifications remain available.';
 function panel(){
  return '<section class="android-notification-settings card" aria-labelledby="android-notification-heading"><h3 id="android-notification-heading">Notifications</h3><p>Choose whether new Repbook activity can show a device alert while the app is active. This version does not send background push notifications.</p><p role="status" data-device-status>'+esc(description())+'</p><button type="button" class="btn-outline" data-device-toggle>Change notification permission</button> <button type="button" class="btn-soft" data-android-notification-settings>Open Android Settings</button></section>';
 }
 function paint(root=document){
   for(const status of root.querySelectorAll('[data-device-status]'))status.textContent=description();
   for(const button of root.querySelectorAll('[data-device-toggle]')){
     button.hidden=false;
     button.disabled=requesting||!plugin()||permission==='denied';
     button.textContent=enabled()?'Turn off device alerts':'Allow device alerts';
   }
 }
 async function refresh(){try{permission=(await plugin()?.status())?.permission||'unknown'}catch{permission='unknown'}paint()}
 async function toggle(){
   if(requesting||!plugin())return;
   const current=key();if(!current)return;
   requesting=true;paint();
   try{
     if(enabled())localStorage.removeItem(current);
     else{
       permission=(await plugin().requestPermission()).permission;
       if(permission==='granted'&&current===key())localStorage.setItem(current,'on');
     }
   }catch{permission='unknown'}
   finally{requesting=false;paint()}
 }
 function mount(root){
   if(!root.querySelector('[data-android-notification-settings]')){
     const button=document.createElement('button');
     button.type='button';button.className='btn-soft';button.dataset.androidNotificationSettings='';button.textContent='Open Android Settings';
     root.querySelector('[data-device-toggle]')?.after(button);
   }
   paint(root);void refresh();
 }
 async function alert(){if(enabled())await plugin()?.alert()}
 document.addEventListener('click',e=>{
   if(e.target.closest('[data-device-toggle]')){e.preventDefault();void toggle()}
   if(e.target.closest('[data-android-notification-settings]')){e.preventDefault();void plugin()?.openSettings().catch(()=>{})}
 });
 window.addEventListener('ravn:route',()=>{if(path()==='/settings')void refresh()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh()});
 window.addEventListener('focus',()=>void refresh());
 void refresh();
 return {panel,mount,enabled,alert,refresh};
})();
