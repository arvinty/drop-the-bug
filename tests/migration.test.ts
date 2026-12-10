import { it, expect } from 'vitest'
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { demo } from '../src/engine'
it('applies the migration, serves the bundled seed, hides drafts and rejects client writes', async () => {
  const db = new PGlite()
  try {
    await db.exec('create role anon; create role authenticated;')
    await db.exec(readFileSync('supabase/migrations/202612100001_drop_the_bug.sql', 'utf8'))
    await db.exec(readFileSync('supabase/migrations/202612100002_relational_board.sql', 'utf8'))
    await db.exec(readFileSync('supabase/migrations/202612100004_decoy_lures.sql', 'utf8'))
    await db.exec("insert into public.arcade_levels values ('draft',2,false,'{}')")
    for (const role of ['anon', 'authenticated']) {
      await db.exec('set role ' + role)
      const { rows } = await db.query(
        'select definition from public.arcade_levels where version = 2',
      )
      expect(rows).toEqual([{ definition: demo }])
      await expect(db.exec('update public.arcade_levels set published=false')).rejects.toThrow(
        /permission denied/,
      )
      await db.exec('reset role')
    }
  } finally {
    await db.close()
  }
}, 30000)

it('provisions a public sprite bucket limited to small PNG files', async () => {
  const db = new PGlite()
  try {
    await db.exec(`
      create schema storage;
      create table storage.buckets (
        id text primary key, name text, public boolean,
        file_size_limit integer, allowed_mime_types text[]
      );
    `)
    await db.exec(readFileSync('supabase/migrations/202612100003_arcade_sprites.sql', 'utf8'))
    const { rows } = await db.query('select * from storage.buckets')
    expect(rows).toEqual([
      {
        id: 'arcade-sprites',
        name: 'arcade-sprites',
        public: true,
        file_size_limit: 65536,
        allowed_mime_types: ['image/png'],
      },
    ])
  } finally {
    await db.close()
  }
}, 30000)
