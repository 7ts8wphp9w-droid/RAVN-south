import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const ctx={window:{}};vm.createContext(ctx);vm.runInContext(read('ravn-neon-emojis.js'),ctx);
const {entries,byValue,art,render,renderSingle,renderMessage,renderDraft}=ctx.window.ravnEmoji;
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
assert.equal(entries.length,65);
assert.equal(new Set(entries.map(e=>e.name)).size,65);
assert.equal(new Set(entries.map(e=>e.emoji)).size,65);
assert.deepEqual(Array.from(entries,e=>e.art),[0,1,2,3,4,...Array.from({length:60},(_,i)=>i+10)]);
const positions=new Set();
for(const entry of entries){
 const expected=art(entry);
 assert.equal(render(entry.emoji,escape),expected);
 assert(renderDraft(entry.emoji,escape).includes(art(entry,false)));
 assert(renderDraft(entry.emoji,escape).includes('ravn-emoji-draft-code'));
 assert(expected.includes('aria-label="'+entry.name+'"'));
 assert.equal(byValue.get(entry.emoji),entry);
 positions.add(expected.match(/background-position:([^"]+)/)[1]);
}
assert.equal(positions.size,65);
const count=s=>(s.match(/class="ravn-neon-emoji /g)||[]).length;
assert.equal(count(render(entries.map(e=>e.emoji).join(''),escape)),65);
assert.equal(count(renderDraft(entries.map(e=>e.emoji).join(' '),escape)),65);
assert.equal(render('<img src=x onerror=alert(1)>',escape),'&lt;img src=x onerror=alert(1)&gt;');
assert.equal(render('ordinary text',escape),'ordinary text');
assert.equal(render('💪',escape),art(entries.find(e=>e.name==='Strong')));
const wings=read('repbook-messenger.js'),social=read('vault-social.3ef5f6b6.js');
assert(wings.includes("bindDraft(root().querySelector('[data-dm-form] textarea'),H)"));
assert(wings.includes("rpc('send',{chat,body,nonce})"));
assert(wings.includes("window.ravnEmoji.renderMessage(m.body,H)"));
assert(wings.includes("window.ravnEmoji.render(c.last?.body"));
assert(social.includes('renderCommentText(comment.text)'));
assert(social.includes('community.comment(item.id,text,replyId)'));
assert(social.includes('window.ravnEmoji.bindDraft(input,esc'));
assert(social.includes('community.post(fields,existing?.id)'));
assert(social.includes('body:text||'));
assert(social.includes('mentionText(postBodyText(x))'));
assert(read('index.html').includes('ravn-neon-emojis.js?v=singleemoji1'));
console.log('PASS: 65 distinct approved cells, exact Unicode mapping, adjacent and mixed text rendering, draft artwork and escaped HTML, both composer and send integrations.');
// Execute the actual Repbook module in an isolated, non-networked DOM stub.
// This verifies the picker and both posted/draft renderers, not just the shared table.
const noop=()=>{};
Object.assign(ctx,{URLSearchParams,location:{search:''},document:{addEventListener:noop},addEventListener:noop,setInterval:noop,IntersectionObserver:class{},esc:escape,arenaTrophyData:noop,achievements:noop,journalLeaderboard:noop,vault:noop,feed:noop,stories:noop,profile:noop,render:noop});
Object.assign(ctx.window,{addEventListener:noop,repMediaEditor:{}});
vm.runInContext(social.replace(/\}\)\(\);\s*$/,'window.testRepbook={feelingPicker,renderCommentText,mentionText};})();'),ctx);
const rep=ctx.window.testRepbook;
assert.equal(count(rep.feelingPicker()),65);
const text=entries.map(e=>e.emoji).join(' ');
assert.equal(count(rep.renderCommentText(text)),65);
assert.equal(count(rep.renderCommentText(text,true)),65);
assert.equal(count(rep.mentionText(text)),65);
assert.equal(rep.renderCommentText('<script>'), '&lt;script&gt;');
assert.equal(rep.mentionText('<script>'),'&lt;script&gt;');
console.log('PASS: actual Repbook picker, sent comments, draft comments and published post renderer all include the 65 approved images.');
ctx.community={client:{auth:{onAuthStateChange:noop}}};
vm.runInContext(wings,ctx);
const layout=ctx.window.repbookMessenger.layout('');
assert.equal(count(layout),65);
assert.equal((layout.match(/data-dm="insert-emoji"/g)||[]).length,65);
assert(layout.includes('name="body"'));
console.log('PASS: real Wings composer layout contains all 65 approved buttons.');
// The approved sheet must contain real transparency, not a black/purple square.
const emojiCSS=read('ravn-neon-emojis.css');
assert(emojiCSS.includes('assets/ravn-neon-emojis-transparent.webp'));
assert(read('index.html').includes('ravn-neon-emojis.css?v=singleemoji1'));
const sprite=readFileSync(new URL('../assets/ravn-neon-emojis-transparent.webp',import.meta.url));
assert.equal(sprite.toString('ascii',0,4),'RIFF');
assert.equal(sprite.toString('ascii',8,12),'WEBP');
assert.equal(sprite.toString('ascii',12,16),'VP8L');
assert.equal(sprite[20],0x2f);
const dimensions=sprite.readUInt32LE(21);
assert.equal((dimensions&0x3fff)+1,960);
assert.equal(((dimensions>>>14)&0x3fff)+1,672);
assert.equal((dimensions>>>28)&1,1,'Transparent emoji artwork must use an alpha channel');
console.log('PASS: transparent lossless WebP has the expected 10 × 7 sprite grid and alpha channel.');

// Standalone sent emoji scales up without affecting drafts, lists or mixed text.
const large=s=>s.includes('class="ravn-single-emoji"');
for(const {emoji} of entries){
 assert(large(renderMessage(emoji,escape)),emoji);
 assert(large(renderMessage(' '+emoji+' ',escape)),emoji);
 assert.equal(count(renderMessage(emoji,escape)),1);
 assert(large(rep.renderCommentText(emoji)),emoji);
 assert(large(rep.mentionText(emoji)),emoji);
 assert(!large(rep.renderCommentText(emoji,true)),emoji);
 assert(!large(renderDraft(emoji,escape)),emoji);
 assert(!large(render(emoji,escape)),emoji);
 assert(!large(renderMessage('Good '+emoji,escape)),emoji);
 assert(!large(renderMessage(emoji+' '+emoji,escape)),emoji);
 assert(!large(rep.renderCommentText('Good '+emoji)),emoji);
 assert(!large(rep.mentionText(emoji+' '+emoji)),emoji);
}
for(const emoji of ['😂','👍🏽','👨‍👩‍👧‍👦','🇬🇧','1️⃣','🏴','💪']){
 assert(large(renderMessage(emoji,escape)),emoji);
 assert(large(rep.renderCommentText(emoji)),emoji);
}
for(const text of ['plain','1','<img>','😂😂','🔥🔥','😂 👍🏽','', 'Hi 😀🔥']){
 assert.equal(renderSingle(text,escape),null,text);
 assert(!large(rep.renderCommentText(text)),text);
}
assert(large(rep.renderCommentText('🤤'))); // legacy Repbook feeling
assert(!large(rep.renderCommentText('🤤',true)));
assert(emojiCSS.includes('.ravn-single-emoji>'));
console.log('PASS: enlarged standalone emoji (65 custom designs, legacy and native emoji); normal inline, multiple, preview and draft rendering.');

// The approved Wings logo is shared by messenger navigation, chat header,
// empty conversation state, profile messaging button and the thread watermark.
const iconURL='./assets/messenger-wing.png?v=wingedbubble5';
assert.equal((layout.match(/src="\.\/assets\/messenger-wing\.png\?v=wingedbubble5"/g)||[]).length,1);
assert(ctx.window.repbookMessenger.navLink().includes('src="'+iconURL+'"'));
assert(wings.includes('src="'+iconURL+'"'));
assert(social.includes('src="'+iconURL+'"'));
assert(read('repbook-messenger.css').includes("background:url('"+iconURL+"')"));
for(const name of ['repbook-messenger.js']){
 assert(read('index.html').includes(name+'?v=wingedbubble5'));
}
const wingAsset=readFileSync(new URL('../assets/messenger-wing.png',import.meta.url));
assert.equal(wingAsset.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
assert.equal(wingAsset[25],6,'Wings emblem must have true RGBA transparency');
assert.equal(wingAsset.readUInt32BE(16),317);
assert.equal(wingAsset.readUInt32BE(20),306);
console.log('PASS: approved transparent Wings emblem and cache-busted navigation, profile, chat header/placeholder and watermark references.');

// Keep the solid Wings emblem balanced with neighbouring toolbar glyphs, without resizing other placements.
assert(read('index.html').includes('repbook-messenger.css?v=wingedbubble5-toolbar2'));
assert(read('repbook-messenger.css').includes('.rep-header-actions .dm-navlink .dm-wing{width:20px;height:20px}'));
assert(read('repbook-messenger.css').includes('.dm-navlink .dm-wing{width:31px;height:28px;'));
console.log('PASS: Repbook toolbar logo uses a scoped 20 × 20px size; profile and messenger logo sizes unchanged.');

// Toolbar uses actual DOM order for keyboard navigation as well as visual order.
const introLine=social.split('\n').find(line=>line.startsWith('const intro='));
const toolbarActions=['${alertsButton()}','aria-label="Find people"','aria-label="Create a post"','${window.repbookMessenger.navLink()}'];
const actionPositions=toolbarActions.map(action=>introLine.indexOf(action));
assert(actionPositions.every(pos=>pos>=0));
assert.deepEqual(actionPositions,[...actionPositions].sort((a,b)=>a-b));
assert(read('index.html').includes('vault-social.3ef5f6b6.js?v=wingedbubble5-toolbar3'));
console.log('PASS: Repbook toolbar order is Notifications, Find people, Create post, Wings.');
