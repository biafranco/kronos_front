import { Pool } from 'pg';
import { digest, open, randomId, seal } from './crypto';
import type { AuthConfig } from './config';
import { exchange, RejectedGrant, type Tokens } from './oidc';

let pool: Pool | undefined;

function database(config: AuthConfig) {
  if (!pool) {
    pool = new Pool({ connectionString: config.database, max: 2, idleTimeoutMillis: 5000,
      connectionTimeoutMillis: 5000, statement_timeout: 9000 });
    pool.on('error', () => { /* Next request retries with a fresh connection. */ });
  }
  return pool;
}

export async function limitAuth(config: AuthConfig) {
  const result = await database(config).query(`
    INSERT INTO "WebAuthLimit" (id, bucket, count) VALUES (1, floor(extract(epoch FROM now()) / 60), 1)
    ON CONFLICT (id) DO UPDATE SET bucket = EXCLUDED.bucket,
      count = CASE WHEN "WebAuthLimit".bucket = EXCLUDED.bucket THEN "WebAuthLimit".count + 1 ELSE 1 END
    WHERE "WebAuthLimit".bucket <> EXCLUDED.bucket OR "WebAuthLimit".count < 120
  `);
  return result.rowCount === 1;
}

export async function createSession(config: AuthConfig, tokens: Tokens, previous?: string) {
  const id = randomId();
  const hash = digest(id);
  const db = await database(config).connect();
  try {
    await db.query('BEGIN');
    if (previous) await db.query('DELETE FROM "WebSession" WHERE id = $1', [digest(previous)]);
    await db.query(`
      DELETE FROM "WebSession" WHERE id IN (
        SELECT id FROM "WebSession" WHERE "idleUntil" <= now() ORDER BY "idleUntil" LIMIT 100 FOR UPDATE SKIP LOCKED
      )
    `);
    await db.query(`
      INSERT INTO "WebSession" (id, payload, "idleUntil", "absoluteUntil")
      VALUES ($1, $2, now() + make_interval(secs => $3), now() + make_interval(secs => $4))
    `, [hash, seal(tokens, config.key, hash), config.idle, config.absolute]);
    await db.query('COMMIT');
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally {
    db.release();
  }
  return id;
}

export async function sessionTokens(config: AuthConfig, id: string) {
  const hash = digest(id);
  const db = await database(config).connect();
  try {
    await db.query('BEGIN');
    const { rows } = await db.query<{ payload: string; active: boolean }>(`
      SELECT payload, ("idleUntil" > clock_timestamp() AND "absoluteUntil" > clock_timestamp()) AS active
      FROM "WebSession" WHERE id = $1 FOR UPDATE
    `, [hash]);
    const row = rows[0];
    let tokens: Tokens | null = null;
    if (row?.active) {
      try { tokens = open<Tokens>(row.payload, config.key, hash); }
      catch { /* Key rotation or invalid envelope invalidates this session. */ }
      if (tokens && tokens.expires <= Date.now() / 1000 + 30) {
        try {
          tokens = await exchange(config, { grant_type: 'refresh_token', refresh_token: tokens.refresh }, { subject: tokens.subject });
        } catch (error) {
          if (!(error instanceof RejectedGrant)) throw error;
          tokens = null;
        }
      }
    }
    if (tokens) {
      const updated = await db.query(`
        UPDATE "WebSession" SET payload = $2,
          "idleUntil" = LEAST("absoluteUntil", clock_timestamp() + make_interval(secs => $3))
        WHERE id = $1 AND "idleUntil" > clock_timestamp() AND "absoluteUntil" > clock_timestamp()
      `, [hash, seal(tokens, config.key, hash), config.idle]);
      if (!updated.rowCount) tokens = null;
    }
    if (!tokens && row) await db.query('DELETE FROM "WebSession" WHERE id = $1', [hash]);
    await db.query('COMMIT');
    return tokens;
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally {
    db.release();
  }
}

export async function removeSession(config: AuthConfig, id: string) {
  const hash = digest(id);
  const { rows } = await database(config).query<{ payload: string }>(
    'DELETE FROM "WebSession" WHERE id = $1 RETURNING payload', [hash],
  );
  if (!rows[0]) return null;
  try { return open<Tokens>(rows[0].payload, config.key, hash); }
  catch { return null; }
}
