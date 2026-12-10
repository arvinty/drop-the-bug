import postgres from 'npm:postgres@3.4.7'

const db = postgres(Deno.env.get('SUPABASE_DB_URL')!, {
  max: 1,
  prepare: false,
  connect_timeout: 4,
  idle_timeout: 5,
})
const headers = { 'Access-Control-Allow-Origin': '*' }

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers })
  }
  if (request.method !== 'GET') {
    return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, OPTIONS' } })
  }
  try {
    const level = await db.begin('read only', async (sql) => {
      await sql`set local role anon`
      const [row] = await sql`
        select definition from public.arcade_levels
        where slug = 'drop-the-bug' and version = 2 and published
      `
      return row?.definition
    })
    return level
      ? Response.json(level, { headers: { ...headers, 'Cache-Control': 'public, max-age=60' } })
      : Response.json({ error: 'Level unavailable' }, { status: 404, headers })
  } catch {
    return Response.json({ error: 'Level unavailable' }, { status: 503, headers })
  }
})
