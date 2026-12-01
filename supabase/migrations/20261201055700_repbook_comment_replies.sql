alter table public.vault_comments
  add column parent_comment_id uuid,
  add constraint vault_comments_post_id_id_key unique (post_id, id),
  add constraint vault_comments_parent_fkey
    foreign key (post_id, parent_comment_id) references public.vault_comments (post_id, id)
    on delete set null (parent_comment_id);

create index vault_comments_parent_idx on public.vault_comments (post_id, parent_comment_id)
  where parent_comment_id is not null;

grant insert (parent_comment_id) on public.vault_comments to authenticated;
