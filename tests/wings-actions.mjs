import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const source=readFileSync(new URL('../repbook-messenger.js',import.meta.url),'utf8');
for(const [group,owner,kind] of [[false,false,'clear_direct'],[true,true,'delete_group'],[true,false,null]]){
 let click,html,button,calls=[];
 const box={close(){},querySelector(){return button={}}};
 const context={window:{addEventListener(){}},setInterval(){},document:{addEventListener(name,cb){if(name==='click')click=cb},querySelector(){return {}}},community:{client:{auth:{onAuthStateChange(){}},async rpc(_,req){calls.push(req);return {data:{}}}}},chat:{id:'test',members:[],title:'Test',group,canDeleteGroup:owner},stub:(_,body)=>{html=body;return box}};
 vm.runInNewContext(source.replace('window.repbookMessenger=', 'dialog=stub;badge=paintList=paintThread=refresh=()=>{};selected=chat.id;inbox.chats=[chat];window.repbookMessenger='),context);
 const tap=dm=>click({preventDefault(){},target:{closest:()=>({dataset:{dm,id:'test',kind},closest:()=>box})}});
 await tap('chat-menu');
 assert.equal(html.includes('remove-chat'),!!kind);
 if(!kind)continue;
 await tap('remove-chat');await tap('close');assert.equal(calls.length,0);
 await tap('remove-chat');await button.onclick();await button.onclick();
 assert.equal(calls.length,1);assert.equal(calls[0].op,kind);assert.equal(calls[0].args.chat,'test');
}
console.log('PASS menu visibility, cancellation, confirmation and duplicate click');
