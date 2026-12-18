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
 if msg is null then raise exception 'Send failed';end if;
 if (public.repbook_messenger('send',jsonb_build_object('chat',chat,'nonce','a1111111-1111-4111-8111-111111111111','body','private test'))->>'id')::bigint<>msg then raise exception 'Retry duplicated message';end if;
 perform set_config('request.jwt.claim.sub',b::text,true);
 x:=public.repbook_messenger('list','{}');
 if (x->'chats'->0->>'unread')::int<>1 then raise exception 'Unread failed: %',x;end if;
 if jsonb_array_length(public.repbook_messenger('history',jsonb_build_object('chat',chat)))<>1 then raise exception 'Member history failed';end if;
 perform public.repbook_messenger('read',jsonb_build_object('chat',chat,'through',msg));
 if (public.repbook_messenger('list','{}')->'chats'->0->>'unread')::int<>0 then raise exception 'Read counter failed';end if;
 if (select count(*) from public.repbook_messenger_signal where user_id<>b)<>0 then raise exception 'Realtime signal leaked';end if;
 perform set_config('request.jwt.claim.sub',d::text,true);
 denied:=false;begin perform public.repbook_messenger('history',jsonb_build_object('chat',chat));exception when insufficient_privilege then denied:=true;end;
 if not denied then raise exception 'Nonmember read allowed';end if;
 denied:=false;begin perform public.repbook_messenger('send',jsonb_build_object('chat',chat,'nonce',gen_random_uuid(),'body','unauthorised'));exception when insufficient_privilege then denied:=true;end;
 if not denied then raise exception 'Nonmember send allowed';end if;
 denied:=false;begin perform public.repbook_messenger('reports','{}');exception when insufficient_privilege then denied:=true;end;
 if not denied then raise exception 'Moderation queue leaked';end if;
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform public.repbook_messenger('invite',jsonb_build_object('chat',chat,'member',c));
 perform set_config('request.jwt.claim.sub',c::text,true);
 inv:=(public.repbook_messenger('list','{}')->'invites'->0->>'id')::uuid;
 if inv is null then raise exception 'Invitation missing';end if;
 denied:=false;begin perform public.repbook_messenger('history',jsonb_build_object('chat',chat));exception when insufficient_privilege then denied:=true;end;
 if not denied then raise exception 'Invitation exposed history';end if;
 perform public.repbook_messenger('invite_response',jsonb_build_object('invite',inv,'accept',true));
 if jsonb_array_length(public.repbook_messenger('history',jsonb_build_object('chat',chat)))<>0 then raise exception 'Pre-join history leaked';end if;
 perform public.repbook_messenger('send',jsonb_build_object('chat',chat,'nonce',gen_random_uuid(),'body','group test'));
 perform set_config('request.jwt.claim.sub',a::text,true);
 x:=public.repbook_messenger('history',jsonb_build_object('chat',chat));
 if jsonb_array_length(x)<>2 then raise exception 'Group delivery failed';end if;
 perform public.repbook_messenger('report',jsonb_build_object('chat',chat,'member',c,'message',(x->1->>'id')::bigint,'reason','Synthetic test report'));
 direct2:=(public.repbook_messenger('direct',jsonb_build_object('member',b))->>'id')::uuid;
 if direct2=chat then raise exception 'Group overwrote direct chat';end if;
 perform public.repbook_messenger('block',jsonb_build_object('member',b));
 denied:=false;begin perform public.repbook_messenger('send',jsonb_build_object('chat',direct2,'nonce',gen_random_uuid(),'body','blocked'));exception when raise_exception then denied:=true;end;
 if not denied then raise exception 'Block failed';end if;
 perform public.repbook_messenger('unblock',jsonb_build_object('member',b));
 perform public.repbook_messenger('send',jsonb_build_object('chat',direct2,'nonce',gen_random_uuid(),'body','unblocked'));
 perform set_config('request.jwt.claim.sub',c::text,true);
 perform public.repbook_messenger('leave',jsonb_build_object('chat',chat));
 denied:=false;begin perform public.repbook_messenger('history',jsonb_build_object('chat',chat));exception when insufficient_privilege then denied:=true;end;
 if not denied then raise exception 'Left member read allowed';end if;
end$$;
reset role;
select 'PASS: RPC grants, private storage, direct send, idempotence, unread, receipts, signal RLS, outsider denial, invite, join boundary, group send, reporting, block/unblock and leave' as test_result;
rollback;
