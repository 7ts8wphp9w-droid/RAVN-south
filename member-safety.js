const memberSafety = (() => {
  const shapes = {
    flag: '<path d="M5 21V4m0 1c5-4 8 4 14 0v9c-6 4-9-4-14 0"/>',
    shield: '<path d="M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5z"/><path d="m8 12 3 3 5-6"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>'
  };
  function link(shape,label,href){
    return `<a class="safety-control" href="${esc(href)}" aria-label="${esc(label)}" title="${esc(label)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[shape]}</svg></a>`;
  }
  function email(subject,body){
    return 'mailto:info@ravnsouth.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
  }
  function report(id,post){
    const route=id?'#/repbook/member/'+id:'';
    const context=route?'Member profile: '+location.origin+'/'+route:'Member name or profile link: ';
    return link('flag','Report possible under-16 account by email',email('Private report: possible under-16 account',context+(post?'\nPost reference: '+post:'')+'\n\nWhat raised your concern? Please include only the details needed for review. Please leave out identity documents.\n'));
  }
  function contact(){
    return `<section class="safety-contact"><h2>Member safety</h2><p>Concerned someone may be under 16? Email the member’s profile link or name and a brief reason. We review reports privately. Please leave out identity documents.</p><div>${report()}<span>Report an age concern by email</span></div><p>If your account was restricted by mistake, write from the email linked to your account and explain why we should review the decision.</p><div>${link('mail','Appeal an age decision by email',email('Private appeal: age decision','My profile name: \nReason for review: '))}<span>Appeal an age decision by email</span></div></section>`;
  }
  function owner(){
    return `<details class="card"><summary>Age report reviews</summary><p>Review reports in info@ravnsouth.com. Open the reported profile and check the stated evidence. A report alone, or someone’s appearance, is insufficient for an age decision.</p><p>For credible evidence, find the matching account by user ID in Supabase Authentication and use the ban control to pause sign-in. Privately explain the reason and how to appeal by email. Leave the reporter’s identity out of the message.</p><p>Record the account ID, date, decision and reason privately. Restore access if a restriction was mistaken. If you confirm the member is under 16, keep access disabled under the membership rule. Remove unnecessary report details when the review and appeal are complete.</p>${link('shield','Open account administration','https://supabase.com/dashboard/project/boalacuzelujpifbbptm/auth/users')}</details>`;
  }
  return {report,contact,owner};
})();
