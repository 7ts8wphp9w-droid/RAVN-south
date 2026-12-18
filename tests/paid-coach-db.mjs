import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'fs';
import assert from 'node:assert/strict';
const db=new PGlite(),id='11111111-1111-4111-8111-111111111111';
await db.exec("create schema auth;create schema ravn_private;create role service_role;create role anon;create role authenticated;create table auth.users(id uuid primary key);insert into auth.users values('"+id+"');"+readFileSync('supabase/migrations/20261218202000_paid_coaching.sql','utf8'));
async function check(expected,coach='jack',reserve=true){
const r=await db.query("select public.ravn_coach_gate($1,$2,$3) as result",[id,coach,reserve]);assert.equal(r.rows[0].result,expected)}
await check('denied');
await db.exec("insert into ravn_private.ai_period values('"+id+"','jack','apple','test',now()-interval '1 hour',now()+interval '30 days',false)");
await check('disabled');
await db.exec("update ravn_private.ai_period set ends=now()-interval '1 minute'");await check('denied');await db.exec("update ravn_private.ai_period set ends=now()+interval '30 days'");
await db.exec("update ravn_private.ai_budget set max_requests=5000");await check('denied','jill');await check('ok','jack',false);
await check('ok');await check('slow');
await db.exec("update ravn_private.ai_usage set last_call=now()-interval '1 minute',today=30");await check('day');
for(let [plan,n] of [['jack',300],['both',500],['premium',1000]]){
await db.exec("update ravn_private.ai_period set plan='"+plan+"';update ravn_private.ai_usage set today=0,used="+n);await check('month')}
await db.exec("update ravn_private.ai_budget set used=5000");await check('capacity');
await db.exec("update ravn_private.ai_period set revoked=true");await check('denied');
console.log('Postgres tests passed');await db.close();
