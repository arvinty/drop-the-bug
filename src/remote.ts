import { demo, publishedLevel } from './engine'
export async function fetchPublished() {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) return
  try {
    const { createClient } = await import('@supabase/supabase-js')
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    })
    const { data, error } = await client
      .from('arcade_levels')
      .select('definition')
      .eq('slug', 'drop-the-bug')
      .eq('version', demo.version)
      .eq('published', true)
      .abortSignal(AbortSignal.timeout(3500))
      .maybeSingle()
    if (!error) return publishedLevel(data?.definition)
  } catch {
    /* The cabinet always has the bundled level. */
  }
}
