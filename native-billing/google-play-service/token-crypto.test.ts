import test from 'node:test';
import assert from 'node:assert/strict';
import {hash} from './verification.ts';
import {encryptToken,decryptToken,keyFromSecret} from './token-crypto.ts';
const token='opaque-google-purchase-token',member='12345678-1234-1234-1234-123456789abc',reference=await hash(token),binding={member,reference,environment:'production' as const};
const key=await keyFromSecret(btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))));
test('opaque purchase token encrypted with a random nonce and exact account binding',async()=>{const a=await encryptToken(key,token,binding),b=await encryptToken(key,token,binding);assert.notEqual(a,b);assert.ok(!a.includes(token));assert.equal(await decryptToken(key,a,binding),token)});
test('cannot replay encrypted token into another environment, account or reference',async()=>{const a=await encryptToken(key,token,binding);for(const v of [{...binding,environment:'sandbox' as const},{...binding,member:'12345678-1234-1234-1234-123456789abd'},{...binding,reference:'a'.repeat(64)}])await assert.rejects(decryptToken(key,a,v));});
test('invalid key and forged ciphertext fail closed',async()=>{await assert.rejects(keyFromSecret('YWJj'));const a=await encryptToken(key,token,binding);const [v,iv,c]=a.split('.');await assert.rejects(decryptToken(key,[v,iv,(c[0]==='a'?'b':'a')+c.slice(1)].join('.'),binding));});
