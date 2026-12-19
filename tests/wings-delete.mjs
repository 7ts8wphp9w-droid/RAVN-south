import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const dir=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
try {
const page=await browser.newPage({viewport:{width:1100,height:850}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const a='f1111111-1111-4111-8111-111111111111',b='f2222222-2222-4222-8222-222222222222',c='f3333333-3333-4333-8333-333333333333',chat='f4444444-4444-4444-8444-444444444444';
await page.goto('about:blank');
await page.setContent('<body class="dm-active"><main id="test"></main></body>');
await page.addStyleTag({content:readFileSync(path.join(dir,'repbook-messenger.css'),'utf8')});
await page.evaluate(({a,b,c,chat})=>{
 const p=(id,name)=>({id,name,read:0,joined:0});
 window.path=()=>'/repbook/messenger';window.toast=()=>{};
 const state={chats:[{id:chat,group:false,title:'',members:[p(a,'You'),p(b,'Training Partner')],last:{body:'Hello',at:'2026-12-18T06:00:00Z',sender:b},unread:1,blocked:false}],invites:[],messages:[{id:1,sender_id:b,body:'Hello <img src=x onerror=alert(1)>',created_at:'2026-12-18T06:00:00Z'}],ops:[]};
 window.state=state;window.community={identity:()=>a,signed:async()=>'',ownerOverview:()=>null,client:{auth:{onAuthStateChange(){}},removeChannel(){},channel(){return {on(){return this},subscribe(fn){fn('SUBSCRIBED');return this}}},rpc:async(_,{op,args})=>{
 state.ops.push(op);let data={};
 if(op==='clear_direct'||op==='delete_group')state.chats=[];
 if(op==='list')data={chats:state.chats,invites:state.invites};
 if(op==='history')data=state.messages;
 if(op==='read')state.chats[0].unread=0;
 if(op==='search')data=[p(b,'Training Partner'),p(c,'New Member')];
 if(op==='send'){state.messages.push({id:state.messages.length+1,sender_id:a,body:args.body,created_at:'2026-12-18T06:01:00Z'});state.chats[0].last={body:args.body};}
 if(op==='direct')data={id:chat};
 if(op==='blocked')data=[];
 if(op==='block')state.chats[0].blocked=true;
 return {data:structuredClone(data),error:null};
 }}};
},{a,b,c,chat});
await page.addScriptTag({content:readFileSync(path.join(dir,'ravn-neon-emojis.js'),'utf8')});
await page.addScriptTag({content:readFileSync(path.join(dir,'repbook-messenger.js'),'utf8')});
await page.evaluate(()=>{document.querySelector('#test').innerHTML=window.repbookMessenger.layout('<nav class="rep-dock">Feed · Reels · Arena · Journal · People · Profile</nav>');window.repbookMessenger.mount()});
await page.getByRole('button',{name:/Training Partner/}).click();
await page.getByText('Hello <img src=x onerror=alert(1)>',{exact:true}).waitFor();
await page.setViewportSize({width:390,height:844});
page.setDefaultTimeout(3000);
const tap=async selector=>page.locator(selector).click();
await tap('[data-dm=chat-menu]');
await tap('[data-dm=remove-chat]');
await page.getByText('Cancel',{exact:true}).click();
assert(!await page.evaluate(()=>state.ops.includes('clear_direct')));
await tap('[data-dm=chat-menu]');
await tap('[data-dm=remove-chat]');
await tap('[data-confirm-delete]');
await page.getByText('Your private conversations').waitFor();
assert(await page.evaluate(()=>state.ops.includes('clear_direct')));
assert.deepEqual(errors,[]);
console.log('PASS deletion');
}finally{await browser.close();}
