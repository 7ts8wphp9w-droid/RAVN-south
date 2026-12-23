import { hash, purchaseToken, uuid } from './verification.ts';
type Binding={member:string,environment:'production'|'sandbox',reference:string};
const utf8=new TextEncoder();
function b64(x:Uint8Array){return btoa(String.fromCharCode(...x)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')}
function unb64(x:string){return Uint8Array.from(atob(x.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))}
function context(x:Binding){
  if(!uuid.test(x.member)||!['production','sandbox'].includes(x.environment)||!(/^[a-f0-9]{64}$/).test(x.reference))throw Error('Invalid token binding');
  return utf8.encode('ravnsouth:google:v1:'+x.environment+':'+x.member.toLowerCase()+':'+x.reference);
}
export async function keyFromSecret(secret:string){
  const bytes=unb64(secret);
  if(bytes.length!==32)throw Error('Encryption key unavailable');
  return crypto.subtle.importKey('raw',bytes,{name:'AES-GCM'},false,['encrypt','decrypt']);
}
export async function encryptToken(key:CryptoKey,token:string,binding:Binding){
  if(!purchaseToken(token)||await hash(token)!==binding.reference)throw Error('Invalid token');
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:context(binding),tagLength:128},key,utf8.encode(token));
  return 'v1.'+b64(iv)+'.'+b64(new Uint8Array(ciphertext));
}
export async function decryptToken(key:CryptoKey,cipher:string,binding:Binding){
  if(!(/^v1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]+$/).test(cipher)||cipher.length>10000)throw Error('Invalid ciphertext');
  const [_,iv,contents]=cipher.split('.');
  const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(iv),additionalData:context(binding),tagLength:128},key,unb64(contents));
  const token=new TextDecoder().decode(raw);
  if(!purchaseToken(token)||await hash(token)!==binding.reference)throw Error('Invalid token');
  return token;
}
