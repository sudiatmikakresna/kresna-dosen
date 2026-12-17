import { Pool } from 'pg';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import * as schema from './schema';

type Db = NodePgDatabase<typeof schema>;

/**
 * Di Cloudflare Workers, koneksi (socket) dari satu request tidak boleh dipakai request lain, jadi pool dibuat
 * per request (kunci: ExecutionContext request itu) dan dibuang bersama request-nya. Tugas waitUntil
 * memakai pool request yang sama. Saat `next dev` atau skrip Node, satu pool dipakai bersama.
 */
const perRequest = new WeakMap<object, Db>();
let bersama: Db | undefined;

function buat(): Db {
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (!url) throw new Error('DATABASE_URL belum diatur. Hubungkan database Neon ke project.');
  const pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 5_000 });
  pool.on('error', (e) => console.error('Koneksi database terputus', e));
  return drizzle(pool, { schema });
}

function konteksRequest(): object | undefined {
  try {
    return getCloudflareContext().ctx;
  } catch {
    return undefined;
  }
}

export function db(): Db {
  const ctx = konteksRequest();
  if (!ctx) return (bersama ??= buat());
  let instance = perRequest.get(ctx);
  if (!instance) {
    instance = buat();
    perRequest.set(ctx, instance);
  }
  return instance;
}

export * from './schema';
