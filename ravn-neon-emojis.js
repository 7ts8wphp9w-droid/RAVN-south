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
window.ravnEmoji=Object.freeze({entries,byValue,pattern,art,render});
})();
