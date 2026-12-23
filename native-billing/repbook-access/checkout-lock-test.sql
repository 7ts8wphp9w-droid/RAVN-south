\set ON_ERROR_STOP on
-- Run after access-db-test.sql in the same disposable database.
\ir access-checkout-lock.sql
set role service_role;
do $$ declare
  old_member uuid:='11111111-1111-1111-1111-111111111111';
  new_member uuid:='22222222-2222-2222-2222-222222222222';
  n timestamptz:=statement_timestamp(); a jsonb; b jsonb; id uuid;
begin
  if public.ravn_repbook_reserve_checkout(old_member,n-interval '3 days',true,'stripe')->>'state'<>'already_unlocked' then raise exception 'legacy account charged';end if;
  a:=public.ravn_repbook_reserve_checkout(new_member,n-interval '1 day',true,'stripe');
  if a->>'state'<>'reserved' then raise exception 'first reservation failed: %',a;end if;
  id:=(a->>'attempt_id')::uuid;
  b:=public.ravn_repbook_reserve_checkout(new_member,n-interval '1 day',true,'apple');
  if b->>'state'<>'pending' or b->>'provider'<>'stripe' or (b->>'attempt_id')::uuid<>id then raise exception 'cross-provider duplicate checkout allowed';end if;
  if public.ravn_repbook_reserve_checkout(new_member,n-interval '1 day',true,'stripe')->>'state'<>'pending' then raise exception 'same provider duplicate checkout allowed';end if;
  if public.ravn_repbook_finish_checkout(new_member,'apple',id,'cancelled',null) then raise exception 'wrong provider closed reservation';end if;
  if public.ravn_repbook_finish_checkout(new_member,'stripe',id,'paid','not-verified') then raise exception 'unverified payment settled';end if;
  if not public.ravn_repbook_finish_checkout(new_member,'stripe',id,'cancelled',null) then raise exception 'verified cancellation failed';end if;
  a:=public.ravn_repbook_reserve_checkout(new_member,n-interval '1 day',true,'google');
  if a->>'state'<>'reserved' then raise exception 'legitimate retry failed';end if;
  id:=(a->>'attempt_id')::uuid;
  if not public.ravn_repbook_access_receipt('google','sandbox','sandbox-purchase',new_member,true,n) then raise exception 'sandbox fixture failed';end if;
  if public.ravn_repbook_finish_checkout(new_member,'google',id,'paid','sandbox-purchase') then raise exception 'sandbox receipt settled production checkout';end if;
  if not public.ravn_repbook_access_receipt('google','production','real-purchase',new_member,true,n) then raise exception 'verified receipt fixture failed';end if;
  if not public.ravn_repbook_finish_checkout(new_member,'google',id,'paid','real-purchase') then raise exception 'verified payment settlement failed';end if;
  if public.ravn_repbook_reserve_checkout(new_member,n-interval '1 day',true,'apple')->>'state'<>'already_unlocked' or
     public.ravn_repbook_reserve_checkout(new_member,n-interval '1 day',true,'stripe')->>'state'<>'already_unlocked' then raise exception 'paid device switch charged';end if;
  if not public.ravn_repbook_access_receipt('stripe','production','unexpected-duplicate',new_member,true,n) then raise exception 'unexpected duplicate not recorded';end if;
  if (select active_receipts from ravn_private.repbook_duplicate_paid_accounts where member=new_member)<>2 then raise exception 'duplicate reconciliation failed';end if;
end $$;
reset role;
update ravn_private.repbook_access_settings set launch_at=null;
set role service_role;
do $$ begin
 if public.ravn_repbook_reserve_checkout('33333333-3333-3333-3333-333333333333',now(),true,'apple')->>'state'<>'not_launched' then raise exception 'launch gate bypass';end if;
end $$;
reset role;
do $$ begin
 if has_function_privilege('authenticated','public.ravn_repbook_reserve_checkout(uuid,timestamptz,boolean,text)','execute') or
    has_function_privilege('anon','public.ravn_repbook_finish_checkout(uuid,text,uuid,text,text)','execute') or
    has_table_privilege('authenticated','ravn_private.repbook_access_attempts','select') then raise exception 'client can manipulate attempt lock';end if;
end $$;
select 'cross-platform single-attempt checkout, provider binding, grandfathered and paid member bypass, reconciliation, sandbox isolation passed' as result;
