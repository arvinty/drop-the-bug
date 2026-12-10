import { afterEach, expect, it, vi } from 'vitest'
import { demo } from '../src/engine'
import { fetchPublished } from '../src/remote'

it('loads the same published level through the Edge Function when configured', async () => {
  vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co')
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'publishable-test')
  vi.stubEnv('VITE_SUPABASE_LEVEL_TRANSPORT', 'edge')
  const fetcher = vi.fn(async () => Response.json(demo))
  vi.stubGlobal('fetch', fetcher)
  expect(await fetchPublished()).toEqual(demo)
  expect(fetcher).toHaveBeenCalledWith(
    new URL('https://example.supabase.co/functions/v1/arcade-level'),
    { signal: expect.any(AbortSignal) },
  )
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})
it('reads the published version from the level table with the public key', async () => {
  vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co')
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'test-publishable-key')
  const level = structuredClone(demo)
  level.tables[0].rows[0].value = 'comet'
  const fetcher = vi.fn(
    async () =>
      new Response(JSON.stringify([{ definition: level }]), {
        headers: { 'content-type': 'application/json' },
      }),
  )
  vi.stubGlobal('fetch', fetcher)
  expect(await fetchPublished()).toEqual(level)
  expect(fetcher).toHaveBeenCalledTimes(1)
  const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit]
  expect(String(url)).toContain('/rest/v1/arcade_levels?')
  expect(String(url)).toContain('published=eq.true')
  expect(new Headers(init.headers).get('apikey')).toBe('test-publishable-key')
})
it('boots without configuration', async () => {
  vi.stubEnv('VITE_SUPABASE_URL', '')
  const f = vi.fn()
  vi.stubGlobal('fetch', f)
  expect(await fetchPublished()).toBeUndefined()
  expect(f).not.toHaveBeenCalled()
})

it('falls back when the published record cannot be loaded', async () => {
  vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co')
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'test-publishable-key')
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response('Forbidden', { status: 403 })),
  )
  expect(await fetchPublished()).toBeUndefined()
})
