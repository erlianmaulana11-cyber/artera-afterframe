// Tiruan kecil Supabase di atas Postgres lokal (PGlite), untuk tes.
import { PGlite } from '@electric-sql/pglite';
import { readdirSync, readFileSync } from 'node:fs';

export async function createDatabase() {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
  `);
  const dir = new URL('../supabase/migrations/', import.meta.url);
  for (const file of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(file, dir), 'utf8'));
  return db;
}

export async function signIn(db: PGlite, userId: string) {
  await db.exec('reset role');
  await db.query('insert into auth.users (id) values ($1) on conflict do nothing', [userId]);
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [userId]);
  await db.exec('set role authenticated');
}

/** Meniru bagian supabase-js yang dipakai cloud.ts. */
export function fakeClient(db: PGlite) {
  return {
    from: (table: string) => ({
      select: () => ({
        order: () => ({
          range: async (from: number, to: number) => {
            const r = await db.query<{ rows: unknown[] }>(
              `select coalesce(json_agg(t), '[]') as rows from (select * from public.${table} order by id offset ${from} limit ${to - from + 1}) t`,
            );
            return { data: r.rows[0].rows, error: null };
          },
        }),
      }),
    }),
    rpc: async (_name: string, a: { p_upserts: unknown; p_deletes: unknown; p_replace: boolean }) => {
      try {
        await db.query('select public.apply_changes($1::jsonb, $2::jsonb, $3)', [JSON.stringify(a.p_upserts), JSON.stringify(a.p_deletes), a.p_replace]);
        return { error: null };
      } catch (error) {
        return { error: { message: (error as Error).message } };
      }
    },
  } as any;
}
