-- History already filters by joined_after. Keep the membership so future messages can arrive.
alter table repbook_dm.members add column hidden boolean not null default false;
CREATE OR REPLACE FUNCTION repbook_dm.request(op text, args jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 me uuid:=auth.uid(); target uuid; cid uuid; iid uuid; mid bigint; ceiling bigint; cutoff bigint; 
 c repbook_dm.chats%rowtype; membership repbook_dm.members%rowtype; invitation repbook_dm.invitations%rowtype;
 msg repbook_dm.messages%rowtype; key text; message_text text; result jsonb; nonce uuid; recipients uuid[];
begin
 if me is null or not exists(select 1 from public.vault_profiles where id=me) then raise exception 'Sign in to Repbook first.' using errcode='42501'; end if;
 if op not in ('list','history','search','blocked','reports') then
   -- Serialize membership, block, send and invitation changes so permissions cannot race.
   perform pg_advisory_xact_lock(78425106);
 end if;
 if op='search' then
   return coalesce((select jsonb_agg(repbook_dm.profile(p.id)) from (
    select id from public.vault_profiles where discoverable and id<>me
      and not repbook_dm.blocked(me,id) and strpos(lower(display_name),lower(left(coalesce(args->>'query',''),80)))>0
    order by display_name,id limit 30) p),'[]'::jsonb);
 elsif op='blocked' then
   return coalesce((select jsonb_agg(repbook_dm.profile(blocked_id)) from repbook_dm.blocks where blocker_id=me),'[]'::jsonb);
 elsif op='list' then
   return jsonb_build_object('chats',coalesce((select jsonb_agg(q.item order by q.latest desc nulls last,q.created_at desc) from (
    select ch.created_at, lastmsg.created_at latest, jsonb_build_object('id',ch.id,'group',ch.group_chat,'canDeleteGroup',ch.group_chat and ch.created_by=me,'title',ch.title,
     'members',(select jsonb_agg(repbook_dm.profile(m.user_id) || jsonb_build_object('read',m.read_through,'joined',m.joined_after)) from repbook_dm.members m where m.chat_id=ch.id),
     'last',case when lastmsg.id is null then null else jsonb_build_object('body',lastmsg.body,'at',lastmsg.created_at,'sender',lastmsg.sender_id) end,
     'unread',(select count(*) from repbook_dm.messages x where x.chat_id=ch.id and x.id>greatest(my.read_through,my.joined_after) and x.sender_id is distinct from me and not repbook_dm.blocked(me,x.sender_id)),
     'blocked',not ch.group_chat and exists(select 1 from repbook_dm.members m where m.chat_id=ch.id and repbook_dm.blocked(me,m.user_id))) item
    from repbook_dm.members my join repbook_dm.chats ch on ch.id=my.chat_id
    left join lateral(select * from repbook_dm.messages x where x.chat_id=ch.id and x.id>my.joined_after and not repbook_dm.blocked(me,x.sender_id) order by x.id desc limit 1) lastmsg on true
    where my.user_id=me and (not my.hidden or lastmsg.id is not null or ch.group_chat)) q),'[]'::jsonb),
    'invites',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'inviter',repbook_dm.profile(i.inviter_id),'title',ch.title,'at',i.created_at)) from repbook_dm.invitations i join repbook_dm.chats ch on ch.id=i.chat_id
      where i.invitee_id=me and i.status='pending' and not repbook_dm.blocked(me,i.inviter_id) and i.created_at>now()-interval '14 days'),'[]'::jsonb));
 elsif op in ('create_group','invite_many') then
   select array_agg(distinct value::uuid) into recipients from jsonb_array_elements_text(args->'members');
   if coalesce(cardinality(recipients),0) not between 1 and 29 then raise exception 'Choose between 1 and 29 members.'; end if;
   if op='create_group' then
     message_text:=btrim(args->>'title');
     if message_text is null or message_text !~ '[^[:space:]]' or char_length(message_text)>70 then raise exception 'Enter a group name up to 70 characters.'; end if;
     insert into repbook_dm.chats(group_chat,title,created_by) values(true,message_text,me) returning id into cid;
     insert into repbook_dm.members(chat_id,user_id) values(cid,me);
   else
     cid:=(args->>'chat')::uuid;
     if not exists(select 1 from repbook_dm.chats ch join repbook_dm.members m on m.chat_id=ch.id where ch.id=cid and ch.group_chat and m.user_id=me) then raise exception 'Group unavailable.'; end if;
   end if;
   if (select count(*) from repbook_dm.members where chat_id=cid) +
      (select count(*) from (select unnest(recipients) union select invitee_id from repbook_dm.invitations where chat_id=cid and status='pending' and created_at>now()-interval '14 days') pending)>30 then
      raise exception 'Groups can have 30 members including pending invitations.'; end if;
   foreach target in array recipients loop
     perform repbook_dm.request('invite',jsonb_build_object('chat',cid,'member',target));
   end loop;
   return jsonb_build_object('id',cid);
 elsif op in ('block','unblock','direct') then
   target:=(args->>'member')::uuid;
   if target is null or target=me or not exists(select 1 from public.vault_profiles where id=target) then raise exception 'Member unavailable.'; end if;
   if op='block' then
    insert into repbook_dm.blocks values(me,target) on conflict do nothing;
    update repbook_dm.invitations set status='cancelled' where status='pending' and ((inviter_id=me and invitee_id=target) or (inviter_id=target and invitee_id=me));
    perform repbook_dm.notify(array[me,target]);return '{}'::jsonb;
   elsif op='unblock' then
    delete from repbook_dm.blocks where blocker_id=me and blocked_id=target;perform repbook_dm.notify(array[me,target]);return '{}'::jsonb;
   end if;
   if repbook_dm.blocked(me,target) or not exists(select 1 from public.vault_profiles where id=target and discoverable) then raise exception 'Member unavailable.'; end if;
   key:=least(me,target)::text||':'||greatest(me,target)::text;
   select id into cid from repbook_dm.chats where direct_key=key;
   if cid is null then
     if (select count(*) from repbook_dm.chats where created_by=me and created_at>now()-interval '1 day')>=30 then raise exception 'Please try again tomorrow.'; end if;
     insert into repbook_dm.chats(direct_key,created_by) values(key,me) returning id into cid;
     insert into repbook_dm.members(chat_id,user_id) values(cid,me),(cid,target);
     perform repbook_dm.notify(array[me,target]);
   end if;
   update repbook_dm.members set hidden=false where chat_id=cid and user_id=me and hidden;
   if found then perform repbook_dm.notify(array[me]); end if;
   return jsonb_build_object('id',cid);
 elsif op='invite_response' then
   iid:=(args->>'invite')::uuid;
   select * into invitation from repbook_dm.invitations where id=iid and invitee_id=me and status='pending' and created_at>now()-interval '14 days';
   if not found or repbook_dm.blocked(me,invitation.inviter_id) then raise exception 'Invitation unavailable.'; end if;
   cid:=invitation.chat_id;
   if args->>'accept'='true' then
     if not exists(select 1 from repbook_dm.members where chat_id=cid and user_id=invitation.inviter_id) or exists(select 1 from repbook_dm.members where chat_id=cid and repbook_dm.blocked(me,user_id)) then raise exception 'Invitation unavailable.'; end if;
     if (select count(*) from repbook_dm.members where chat_id=cid)>=30 then raise exception 'This group is full.'; end if;
     select coalesce(max(id),0) into ceiling from repbook_dm.messages where chat_id=cid;
     update repbook_dm.chats set group_chat=true,direct_key=null where id=cid;
     insert into repbook_dm.members values(cid,me,ceiling,ceiling) on conflict do nothing;
     update repbook_dm.invitations set status='accepted' where id=iid;
   else
     update repbook_dm.invitations set status='declined' where id=iid;
   end if;
   perform repbook_dm.notify(array(select user_id from repbook_dm.members where chat_id=cid)||array[me]);
   return jsonb_build_object('id',case when args->>'accept'='true' then cid else null end);
 elsif op='reports' or op='review_report' then
   if not exists(select 1 from ravn_private.site_owner where user_id=me) then raise exception 'Not authorised.' using errcode='42501'; end if;
   if op='review_report' then update repbook_dm.reports set reviewed_at=now() where id=(args->>'report')::uuid;return '{}'::jsonb;end if;
   return coalesce((select jsonb_agg(to_jsonb(q)) from (select id,reporter_id,reported_id,chat_id,message_id,evidence,reason,created_at from repbook_dm.reports where reviewed_at is null order by created_at limit 100) q),'[]'::jsonb);
 end if;
 cid:=(args->>'chat')::uuid;
 select * into membership from repbook_dm.members where chat_id=cid and user_id=me;
 if not found then raise exception 'Conversation unavailable.' using errcode='42501'; end if;
 select * into c from repbook_dm.chats where id=cid;
 if op='clear_direct' then
   if c.group_chat then raise exception 'Choose a private conversation.'; end if;
   select coalesce(max(id),0) into ceiling from repbook_dm.messages where chat_id=cid;
   update repbook_dm.members set hidden=true, joined_after=greatest(joined_after,ceiling),
     read_through=greatest(read_through,ceiling) where chat_id=cid and user_id=me;
   perform repbook_dm.notify(array[me]);
   return '{}'::jsonb;
 elsif op='delete_group' then
   if not c.group_chat or c.created_by is distinct from me then
     raise exception 'Only the group creator can delete this group.' using errcode='42501';
   end if;
   recipients:=array(select user_id from repbook_dm.members where chat_id=cid
     union select invitee_id from repbook_dm.invitations where chat_id=cid and status='pending');
   -- Cascades to messages, memberships and invitations. Reports keep their evidence.
   delete from repbook_dm.chats where id=cid;
   perform repbook_dm.notify(recipients);
   return '{}'::jsonb;
 elsif op='history' then
   cutoff:=coalesce((args->>'before')::bigint,9223372036854775807);
   return coalesce((select jsonb_agg(to_jsonb(q) order by q.id) from (
    select x.id,x.sender_id,x.body,x.created_at from repbook_dm.messages x where x.chat_id=cid and x.id>membership.joined_after and x.id<cutoff and not repbook_dm.blocked(me,x.sender_id)
    order by x.id desc limit 50) q),'[]'::jsonb);
 elsif op='send' then
   if not c.group_chat and ((select count(*) from repbook_dm.members where chat_id=cid)<>2 or exists(select 1 from repbook_dm.members where chat_id=cid and repbook_dm.blocked(me,user_id))) then raise exception 'This conversation is unavailable.'; end if;
   nonce:=(args->>'nonce')::uuid;
   message_text:=btrim(args->>'body');
   if nonce is null or message_text is null or char_length(message_text) not between 1 and 4000 then raise exception 'Enter a message of 1–4000 characters.'; end if;
   select * into msg from repbook_dm.messages where sender_id=me and client_nonce=nonce;
   if found then
     if msg.chat_id<>cid then raise exception 'Message reference already used.';end if;
     return jsonb_build_object('id',msg.id);
   end if;
   if (select count(*) from repbook_dm.messages where sender_id=me and created_at>now()-interval '1 minute')>=40 then raise exception 'Too many messages. Please wait a minute.'; end if;
   insert into repbook_dm.messages(chat_id,sender_id,body,client_nonce) values(cid,me,message_text,nonce) returning id into mid;
   perform repbook_dm.notify(array(select user_id from repbook_dm.members where chat_id=cid and not repbook_dm.blocked(me,user_id)));
   return jsonb_build_object('id',mid);
 elsif op='read' then
   mid:=(args->>'through')::bigint;
   if not exists(select 1 from repbook_dm.messages where id=mid and chat_id=cid and id>membership.joined_after and not repbook_dm.blocked(me,sender_id)) then raise exception 'Message unavailable.';end if;
   if mid>membership.read_through then
     update repbook_dm.members set read_through=mid where chat_id=cid and user_id=me;
     perform repbook_dm.notify(array(select user_id from repbook_dm.members where chat_id=cid and not repbook_dm.blocked(me,user_id)));
   end if;
   return '{}'::jsonb;
 elsif op='invite' then
   target:=(args->>'member')::uuid;
   if target is null or target=me or not exists(select 1 from public.vault_profiles where id=target and discoverable)
      or exists(select 1 from repbook_dm.members where chat_id=cid and (user_id=target or repbook_dm.blocked(target,user_id))) then raise exception 'Member unavailable.';end if;
   if (select count(*) from repbook_dm.members where chat_id=cid)>=30 then raise exception 'This group is full.';end if;
   if (select count(*) from repbook_dm.invitations where inviter_id=me and created_at>now()-interval '1 day')>=50 then raise exception 'Invitation limit reached.';end if;
   update repbook_dm.invitations set status='cancelled' where chat_id=cid and invitee_id=target and status='pending' and created_at<=now()-interval '14 days';
   insert into repbook_dm.invitations(chat_id,inviter_id,invitee_id) values(cid,me,target) on conflict do nothing;
   perform repbook_dm.notify(array[target,me]);return '{}'::jsonb;
 elsif op='rename' then
   if not c.group_chat then raise exception 'Only group chats can be named.';end if;
   message_text:=btrim(args->>'title');if message_text is null or char_length(message_text) not between 1 and 70 then raise exception 'Enter a group name up to 70 characters.';end if;
   update repbook_dm.chats set title=message_text where id=cid;
   perform repbook_dm.notify(array(select user_id from repbook_dm.members where chat_id=cid));return '{}'::jsonb;
 elsif op='leave' then
   if not c.group_chat then raise exception 'Only group chats can be left.';end if;
   select array_agg(user_id) into recipients from repbook_dm.members where chat_id=cid;
   update repbook_dm.invitations set status='cancelled' where chat_id=cid and inviter_id=me and status='pending';
   delete from repbook_dm.members where chat_id=cid and user_id=me;
   perform repbook_dm.notify(recipients);return '{}'::jsonb;
 elsif op='report' then
   target:=(args->>'member')::uuid;mid:=(args->>'message')::bigint;
   message_text:=btrim(args->>'reason');
   if target is null or target=me or message_text is null or char_length(message_text) not between 1 and 1000 then raise exception 'Provide a member and reason.';end if;
   if mid is not null then
     select * into msg from repbook_dm.messages where id=mid and chat_id=cid and sender_id=target and id>membership.joined_after;
     if not found then raise exception 'Message unavailable.';end if;
   elsif not exists(select 1 from repbook_dm.members where chat_id=cid and user_id=target) then raise exception 'Member unavailable.';end if;
   if (select count(*) from repbook_dm.reports where reporter_id=me and created_at>now()-interval '1 day')>=20 then raise exception 'Report limit reached.';end if;
   insert into repbook_dm.reports(reporter_id,reported_id,chat_id,message_id,evidence,reason) values(me,target,cid,mid,case when mid is not null then msg.body end,message_text);
   return '{}'::jsonb;
 end if;
 raise exception 'Unknown Messenger action.';
end $function$;