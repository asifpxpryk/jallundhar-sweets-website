-- The shop POS bridge puts linked items on the home page's New Arrivals shelf, or takes them off (the shop wins).
-- Only the bridge (service role) calls these.

-- Of the given items, those on the New Arrivals shelf now.
create or replace function public.pos_new_arrivals(p_ids text[])
returns text[]
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(array_agg(a.id), '{}')
    from public.menu_items c,
         jsonb_array_elements_text(coalesce(c.description::jsonb -> 'newArrivalIds', '[]'::jsonb)) a(id)
   where c.id = 'store-visibility-config' and a.id = any(p_ids);
$$;

-- Puts ({webId: true}) or takes off ({webId: false}) linked items on the New Arrivals shelf; gives how many changed.
create or replace function public.pos_set_new_arrivals(p_flags jsonb)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_config jsonb;
  v_ids text[];
  v_next text[];
begin
  if jsonb_typeof(p_flags) is distinct from 'object' then return 0; end if;
  select description::jsonb into v_config from public.menu_items where id = 'store-visibility-config' for update;
  if v_config is null then return 0; end if;
  select coalesce(array_agg(value), '{}') into v_ids
    from jsonb_array_elements_text(coalesce(v_config -> 'newArrivalIds', '[]'::jsonb));
  select coalesce(array_agg(id), '{}') into v_next from (
    select id from unnest(v_ids) with ordinality as held(id, at)
     where not exists (
       select 1 from jsonb_each(p_flags) f join public.menu_items m on m.id = f.key and m.pos_linked
        where f.key = held.id and f.value = 'false'::jsonb)
     order by at) kept;
  select v_next || coalesce(array_agg(f.key), '{}') into v_next
    from jsonb_each(p_flags) f join public.menu_items m on m.id = f.key and m.pos_linked
   where f.value = 'true'::jsonb and not (f.key = any(v_ids));
  if v_next = v_ids then return 0; end if;
  update public.menu_items
     set description = jsonb_set(v_config, '{newArrivalIds}', to_jsonb(v_next))::text
   where id = 'store-visibility-config';
  return (select count(*) from (select unnest(v_next) except select unnest(v_ids)) a)
       + (select count(*) from (select unnest(v_ids) except select unnest(v_next)) r);
end;
$$;

revoke all on function public.pos_new_arrivals(text[]) from public, anon, authenticated;
revoke all on function public.pos_set_new_arrivals(jsonb) from public, anon, authenticated;
grant execute on function public.pos_new_arrivals(text[]) to service_role;
grant execute on function public.pos_set_new_arrivals(jsonb) to service_role;
