import { demo, publishedLevel } from './engine'

const poses = ['idle', 'walk', 'hurt', 'attack', 'death'] as const

export async function loadCreatureSprites(signal: AbortSignal) {
  const url = import.meta.env.VITE_SUPABASE_URL
  if (!url) return
  try {
    const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(3500)])
    const sprites = await Promise.all(
      poses.map(async (pose) => {
        const object = new URL(
          '/storage/v1/object/public/arcade-sprites/v' + demo.version + '/' + pose + '.png',
          url,
        )
        const response = await fetch(object, { signal: requestSignal })
        if (!response.ok) throw new Error('Sprite unavailable')
        const blob = await response.blob()
        if (blob.type !== 'image/png' || blob.size > 64 * 1024) throw new Error('Invalid sprite')
        const bitmap = await createImageBitmap(blob)
        const valid = bitmap.width === 534 && bitmap.height === 82
        bitmap.close()
        if (!valid) throw new Error('Unexpected sprite dimensions')
        return { pose, blob }
      }),
    )
    if (requestSignal.aborted) return
    const urls = sprites.map(({ pose, blob }) => ({ pose, url: URL.createObjectURL(blob) }))
    for (const { pose, url } of urls) {
      document.documentElement.style.setProperty('--sprite-' + pose, 'url("' + url + '")')
    }
    return () => {
      for (const { pose, url } of urls) {
        document.documentElement.style.removeProperty('--sprite-' + pose)
        URL.revokeObjectURL(url)
      }
    }
  } catch {
    // The five bundled sprite sheets cover missing or unavailable assets.
  }
}

export async function fetchPublished() {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) return
  try {
    if (import.meta.env.VITE_SUPABASE_LEVEL_TRANSPORT === 'edge') {
      const response = await fetch(new URL('/functions/v1/arcade-level', url), {
        signal: AbortSignal.timeout(3500),
      })
      if (response.ok) return publishedLevel(await response.json())
      return
    }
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
