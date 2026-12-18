/* Approved Ravnsouth emoji artwork — shared by Repbook, comments and Wings. */
(() => {
'use strict';
const entries=[["Elements","😀🔥","Fire",0],["Elements","😀🧊","Ice",1],["Elements","😀💧","Water",2],["Elements","😀🌱","Earth",3],["Elements","😀⚡","Lightning",4],["Fitness","💪🏼","Strong",10],["Fitness","🔥","Cut",11],["Actions","✅","Done",12],["Actions","👏","Applause",13],["Actions","🙌","Celebrate",14],["Actions","🏆","Trophy",15],["Mentality","😊","Smiling",16],["Actions","❤️","Love",17],["Fitness","🏋️","Pumped",18],["Nutrition","🥤","Protein shake",19],["Nutrition","🍔","Cheat meal",20],["Fitness","😴","Tired",21],["Mentality","😢","Sad",22],["Mentality","😠","Angry",23],["Nutrition","😋","Full",24],["Fitness","🤕","Injured",25],["Mentality","😨","Scared",26],["Mentality","🤩","Motivated",27],["Nutrition","🥗","Fuelled",28],["Nutrition","🍎","Snack time",29],["Mentality","😌","Calm",30],["Mentality","😄","Happy",31],["Fitness","😀💪","Abs",32],["Mentality","😎","Focused",33],["Fitness","😮‍💨","Exhausted",34],["Fitness","😣","Sore",35],["Mentality","😰","Stressed",36],["Actions","⛰️","Summit",37],["Actions","📅","Consistency",38],["Fitness","⏱️","Timer",39],["Fitness","🛌","Rest day",40],["Fitness","⚡","Energised",41],["Fitness","🪫","Weak",42],["Fitness","🔋","Recovered",43],["Actions","🎯","Target",44],["Actions","📈","Progress",45],["Actions","👥","Team",46],["Actions","👑","Champion",47],["Actions","🥇","Gold medal",48],["Actions","🏅","Achievement",49],["Mentality","🧠","Mindset",50],["Mentality","🧘","Meditation",51],["Mentality","😤","Fired up",52],["Mentality","😟","Worried",53],["Mentality","💡","Inspiration",54],["Mentality","😀📈","Improving",55],["Fitness","💓","Heart health",56],["Actions","🛡️","Protected",57],["Fitness","🩹","Recovery",58],["Fitness","➕","First aid",59],["Nutrition","🍽️","Balanced meal",60],["Nutrition","💧","Hydrated",61],["Nutrition","🌿","Greens",62],["Nutrition","🍗","Chicken",63],["Nutrition","🐟","Fish",64],["Nutrition","🥦","Broccoli",65],["Nutrition","🥑","Avocado",66],["Actions","⛈️","Storm",67],["Actions","🌧️","Rain",68],["Actions","🌅","Sunrise",69]].map(([category,emoji,name,art])=>Object.freeze({category,emoji,name,art}));
const byValue=new Map(entries.map(item=>[item.emoji,item]));
byValue.set('💪',byValue.get('💪🏼'));
const pattern=new RegExp('('+[...byValue.keys()].sort((a,b)=>b.length-a.length).join('|')+')','gu');
function art(choice,describe=true,classes=''){
 const i=choice.art;
 return '<span class="ravn-neon-emoji '+classes+'" '+(describe?'role="img" aria-label="'+choice.name+'"':'aria-hidden="true"')+' style="background-position:'+(i%10)*100/9+'% '+Math.floor(i/10)*100/6+'%"></span>';
}
function render(text,escape){
 return String(text??'').split(pattern).map(part=>byValue.has(part)?art(byValue.get(part)):escape(part)).join('');
}
// A sent message gets the larger treatment only when its entire trimmed body
// is one approved emoji (including the multi-code-point elemental designs),
// one legacy feeling, or a single native emoji grapheme.
const singleNative=/^(?:\p{Regional_Indicator}{2}|[0-9#*]\uFE0F?\u20E3|(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F)(?:\uFE0F|\p{Emoji_Modifier})*(?:\u200D(?:\p{Extended_Pictographic}|\p{Emoji_Presentation})(?:\uFE0F|\p{Emoji_Modifier})*)*(?:[\u{E0020}-\u{E007E}]+\u{E007F})?)$/u;
function renderSingle(text,escape,choices=byValue,renderChoice=choice=>art(choice)){
 const value=String(text??'').trim();
 if(choices.has(value))return '<span class="ravn-single-emoji">'+renderChoice(choices.get(value))+'</span>';
 if(singleNative.test(value))return '<span class="ravn-single-emoji">'+escape(value)+'</span>';
 return null;
}
function renderMessage(text,escape){
 return renderSingle(text,escape)??render(text,escape);
}
// Retain native Unicode in the editable field and database; mirror it with artwork
// while typing. The invisible native glyph reserves the real cursor/selection width.
function draftGlyph(value,markup,escape){
 return '<span class="ravn-emoji-draft-glyph"><span class="ravn-emoji-draft-code">'+escape(value)+'</span>'+markup+'</span>';
}
function renderDraft(text,escape){
 return String(text??'').split(pattern).map(part=>byValue.has(part)?draftGlyph(part,art(byValue.get(part),false),escape):escape(part)).join('');
}
function bindDraft(input,escape,renderText=renderDraft,containsArt=value=>value.split(pattern).length>1){
 if(input.ravnEmojiDraft)return input.ravnEmojiDraft;
 const wrapper=document.createElement('div');
 wrapper.className='ravn-emoji-editor';
 input.before(wrapper);
 wrapper.append(input);
 const mirror=document.createElement('div');
 mirror.className='ravn-emoji-draft';
 mirror.setAttribute('aria-hidden','true');
 mirror.hidden=true;
 wrapper.append(mirror);
 let composing=false;
 const scroll=()=>{mirror.scrollTop=input.scrollTop;mirror.scrollLeft=input.scrollLeft;};
 function update(){
  const show=!composing&&containsArt(input.value);
  mirror.hidden=!show;
  input.classList.toggle('ravn-emoji-has-art',show);
  if(!show){mirror.replaceChildren();return;}
  const style=getComputedStyle(input);
  for(const name of ['fontFamily','fontSize','fontWeight','fontStyle','fontStretch','lineHeight','letterSpacing','wordSpacing','textAlign','textIndent','direction','paddingTop','paddingRight','paddingBottom','paddingLeft','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','borderRadius','whiteSpace','overflowWrap','wordBreak','tabSize','color']){
   mirror.style[name]=style[name];
  }
  // The textarea has its own native scrolling; the mirror must use the same
  // content width, including space reserved by a non-overlay scrollbar.
  mirror.style.width=(input.clientWidth+parseFloat(style.borderLeftWidth)+parseFloat(style.borderRightWidth))+'px';
  mirror.style.height=input.offsetHeight+'px';
  mirror.innerHTML=renderText(input.value,escape)+'&#8203;';
  scroll();
 }
 input.addEventListener('input',update);
 input.addEventListener('scroll',scroll);
 input.addEventListener('compositionstart',()=>{composing=true;update();});
 input.addEventListener('compositionend',()=>{composing=false;update();});
 input.form?.addEventListener('reset',()=>queueMicrotask(update));
 // A resize listener scoped to the field avoids a persistent global observer.
 if(typeof ResizeObserver==='function'){
  const observer=new ResizeObserver(()=>{if(input.isConnected)update();else observer.disconnect();});
  observer.observe(input);
 }
 input.ravnEmojiDraft=update;
 update();
 return update;
}
window.ravnEmoji=Object.freeze({entries,byValue,pattern,art,render,renderSingle,renderMessage,renderDraft,draftGlyph,bindDraft});
})();
