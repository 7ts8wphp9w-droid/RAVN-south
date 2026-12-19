-- Run only as project DB admin; all synthetic data is rolled back.
begin;
insert into auth.users(id,email) values
 ('f1111111-1111-4111-8111-111111111111','messenger-test-a@example.invalid'),
 ('f2222222-2222-4222-8222-222222222222','messenger-test-b@example.invalid'),
 ('f3333333-3333-4333-8333-333333333333','messenger-test-c@example.invalid'),
 ('f4444444-4444-4444-8444-444444444444','messenger-test-d@example.invalid');
insert into public.vault_profiles(id,display_name,discoverable) values
 ('f1111111-1111-4111-8111-111111111111','Test A',true),
 ('f2222222-2222-4222-8222-222222222222','Test B',true),
 ('f3333333-3333-4333-8333-333333333333','Test C',true),
 ('f4444444-4444-4444-8444-444444444444','Test D',true)
 on conflict(id) do update set discoverable=true;
do $$begin
 if has_function_privilege('anon','public.repbook_messenger(text,jsonb)','EXECUTE') then raise exception 'Anonymous RPC grant';end if;
 if has_table_privilege('authenticated','repbook_dm.messages','SELECT') or has_table_privilege('authenticated','repbook_dm.members','INSERT') then raise exception 'Private table grant';end if;
end$$;
set local role authenticated;
do $$
declare a uuid:='f1111111-1111-4111-8111-111111111111'; b uuid:='f2222222-2222-4222-8222-222222222222'; c uuid:='f3333333-3333-4333-8333-333333333333'; d uuid:='f4444444-4444-4444-8444-444444444444'; chat uuid; direct2 uuid; msg bigint; inv uuid; x jsonb; denied boolean;
begin
 perform set_config('request.jwt.claim.sub',a::text,true);
 chat:=(public.repbook_messenger('direct',jsonb_build_object('member',b))->>'id')::uuid;
 if chat is null then raise exception 'Direct chat failed';end if;
 msg:=(public.repbook_messenger('send',jsonb_build_object('chat',chat,'nonce','a1111111-1111-4111-8111-111111111111','body','private test')) ->>'id')::bigint;
 perform public.repbook_messenger('clear_direct',jsonb_build_object('chat',chat));
 if public.repbook_messenger('list','{}')->'chats'<>'[]'::jsonb or public.repbook_messenger('history',jsonb_build_object('chat',chat))<>'[]'::jsonb then raise exception 'Clear failed';end if;
 perform set_config('request.jwt.claim.sub',b::text,true);
 if jsonb_array_length(public.repbook_messenger('history',jsonb_build_object('chat',chat)))<>1 then raise exception 'Peer history lost';end if;
 perform public.repbook_messenger('send',jsonb_build_object('chat',chat,'nonce',gen_random_uuid(),'body','new'));
 perform set_config('request.jwt.claim.sub',a::text,true);
 if jsonb_array_length(public.repbook_messenger('history',jsonb_build_object('chat',chat)))<>1 or public.repbook_messenger('list','{}')->'chats'->0->>'unread' is distinct from '1' then raise exception 'New message failed';end if;
 chat:=(public.repbook_messenger('create_group',jsonb_build_object('title','Test','members',array[b,c]))->>'id')::uuid;
 perform set_config('request.jwt.claim.sub',b::text,true);
 inv:=(public.repbook_messenger('list','{}')->'invites'->0->>'id')::uuid;
 perform public.repbook_messenger('invite_response',jsonb_build_object('invite',inv,'accept',true));
 begin
 perform public.repbook_messenger('delete_group',jsonb_build_object('chat',chat));
 raise exception 'Non-owner deleted group';
 exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform public.repbook_messenger('delete_group',jsonb_build_object('chat',chat));
 perform set_config('request.jwt.claim.sub',c::text,true);
 if public.repbook_messenger('list','{}')->'invites'<>'[]'::jsonb then raise exception 'Invite remains';end if;
end$$;
reset role;
select 'PASS' as wings;
rollback;
