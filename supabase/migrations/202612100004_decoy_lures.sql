update public.arcade_levels
set definition = jsonb_set(
  definition,
  '{tables,3}',
  '{
    "name":"virus_decoy",
    "columns":["lure","status"],
    "rows":[
      {"id":901,"value":"root_pw","status":"bait"},
      {"id":902,"value":"api_key","status":"bait"},
      {"id":903,"value":"admin_id","status":"bait"}
    ]
  }'::jsonb
)
where slug = 'drop-the-bug'
  and version = 2
  and definition #>> '{tables,3,name}' = 'virus_decoy';
