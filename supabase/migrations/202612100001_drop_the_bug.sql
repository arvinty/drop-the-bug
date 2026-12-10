create table public.arcade_levels (
  slug text not null,
  version integer not null check (version > 0),
  published boolean not null default false,
  definition jsonb not null check (jsonb_typeof(definition) = 'object'),
  primary key (slug, version)
);

alter table public.arcade_levels enable row level security;
revoke all on table public.arcade_levels from public, anon, authenticated;
grant select on table public.arcade_levels to anon, authenticated;
create policy "Read published arcade levels"
  on public.arcade_levels for select to anon, authenticated using (published);

insert into public.arcade_levels (slug, version, published, definition)
values ('drop-the-bug', 1, true, '{"version":1,"tables":[{"name":"users","columns":["handle","role"],"rows":[{"id":101,"value":"byte","status":"mod"},{"id":102,"value":"nova","status":"dev"},{"id":103,"value":"pico","status":"ops"}]},{"name":"orders","columns":["item","state"],"rows":[{"id":201,"value":"crystal","status":"paid"},{"id":202,"value":"potion","status":"sent"},{"id":203,"value":"token","status":"open"}]},{"name":"events","columns":["event","type"],"rows":[{"id":301,"value":"login","status":"auth"},{"id":302,"value":"spawn","status":"game"},{"id":303,"value":"ping","status":"net"}]},{"name":"virus_decoy","columns":["slot","status"],"rows":[{"id":901,"value":"alpha","status":"bait"},{"id":902,"value":"beta","status":"bait"},{"id":903,"value":"gamma","status":"bait"}]}],"turns":[{"host":102,"choices":[103,102,202]},{"host":201,"choices":[201,302,203]},{"host":303,"choices":[101,301,303]},{"host":202,"choices":[203,202,302]},{"host":301,"choices":[301,103,302]}],"decoy":901,"corruption":[[101,203],[103,302],[102,201]]}'::jsonb);
