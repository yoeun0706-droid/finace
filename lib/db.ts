import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { getEnv } from "./env";

// DATABASE_URL 이 없으면 캐시 없이 동작한다 (개발 초기·로컬 실행용).
let sql: NeonQueryFunction<false, false> | null = null;
let ready: Promise<void> | null = null;

function client() {
  const url = getEnv("DATABASE_URL");
  if (!url) return null;
  if (!sql) sql = neon(url);
  return sql;
}

async function ensureTables() {
  const db = client();
  if (!db) return;
  if (!ready) {
    ready = (async () => {
      await db`CREATE TABLE IF NOT EXISTS trade_cache (cache_key TEXT PRIMARY KEY, data JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
      await db`CREATE TABLE IF NOT EXISTS issue_cache (region TEXT PRIMARY KEY, data JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
    })().catch((e) => {
      ready = null;
      throw e;
    });
  }
  await ready;
}

type Table = "trade_cache" | "issue_cache";

/** 캐시 읽기. 없거나 오래됐거나 DB 오류면 null. */
export async function cacheGet<T>(table: Table, key: string, maxAgeHours: number): Promise<T | null> {
  const db = client();
  if (!db) return null;
  try {
    await ensureTables();
    const rows =
      table === "trade_cache"
        ? await db`SELECT data FROM trade_cache WHERE cache_key = ${key} AND created_at > now() - make_interval(hours => ${maxAgeHours})`
        : await db`SELECT data FROM issue_cache WHERE region = ${key} AND created_at > now() - make_interval(hours => ${maxAgeHours})`;
    return rows.length ? (rows[0].data as T) : null;
  } catch (e) {
    console.error("[db] 캐시 읽기 실패", e);
    return null;
  }
}

/** 캐시 쓰기. 실패해도 앱 동작은 계속한다. */
export async function cacheSet(table: Table, key: string, data: unknown): Promise<void> {
  const db = client();
  if (!db) return;
  try {
    await ensureTables();
    const json = JSON.stringify(data);
    if (table === "trade_cache") {
      await db`INSERT INTO trade_cache (cache_key, data, created_at) VALUES (${key}, ${json}::jsonb, now())
               ON CONFLICT (cache_key) DO UPDATE SET data = EXCLUDED.data, created_at = now()`;
    } else {
      await db`INSERT INTO issue_cache (region, data, created_at) VALUES (${key}, ${json}::jsonb, now())
               ON CONFLICT (region) DO UPDATE SET data = EXCLUDED.data, created_at = now()`;
    }
  } catch (e) {
    console.error("[db] 캐시 쓰기 실패", e);
  }
}

/** 연결 확인용 */
export async function dbStatus(): Promise<"ok" | "not_configured" | "error"> {
  const db = client();
  if (!db) return "not_configured";
  try {
    await ensureTables();
    await db`SELECT 1`;
    return "ok";
  } catch (e) {
    console.error("[db] 연결 실패", e);
    return "error";
  }
}
