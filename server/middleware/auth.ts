import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { Pool, PoolClient } from '@neondatabase/serverless';
import { getPool } from '../db/pool.ts';

export const SESSION_COOKIE_NAME = 'bp_admin_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface AdminSessionContext {
  adminId: number;
  adminEmail: string;
  sessionId: number;
  csrfToken: string;
}

export interface AuthedRequest extends Request {
  admin?: AdminSessionContext;
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  return (req.ip || 'unknown').slice(0, 64);
}

export function setSessionCookie(req: Request, res: Response, rawToken: string): void {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.NODE_ENV === 'production';

  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    `Max-Age=${maxAgeSec}`,
    'HttpOnly',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    parts.push('Secure', 'Partitioned');
  }
  res.append('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.NODE_ENV === 'production';

  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    parts.push('Secure', 'Partitioned');
  }
  res.append('Set-Cookie', parts.join('; '));
}

export async function createAdminSession(
  pool: Pool,
  adminId: number
): Promise<{ rawToken: string; csrfToken: string }> {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const csrfToken = crypto.randomBytes(24).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await pool.query(
    `INSERT INTO sessions (admin_id, token_hash, csrf_token, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [adminId, tokenHash, csrfToken, expiresAt]
  );

  // Opportunistic expired session cleanup
  await pool.query('DELETE FROM sessions WHERE expires_at < NOW()').catch(() => {});

  return { rawToken, csrfToken };
}

export async function resolveAdminSession(
  req: Request,
  pool: Pool
): Promise<AdminSessionContext | null> {
  const rawToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (!rawToken || typeof rawToken !== 'string' || rawToken.length < 16) {
    return null;
  }

  const tokenHash = hashToken(rawToken);
  const result = await pool.query<{
    session_id: number;
    admin_id: number;
    email: string;
    csrf_token: string;
  }>(
    `SELECT s.id AS session_id, s.admin_id, a.email, s.csrf_token
     FROM sessions s
     JOIN admins a ON a.id = s.admin_id
     WHERE s.token_hash = $1 AND s.expires_at > NOW()
     LIMIT 1`,
    [tokenHash]
  );

  if (result.rowCount === 0) return null;
  const row = result.rows[0];
  return {
    sessionId: row.session_id,
    adminId: row.admin_id,
    adminEmail: row.email,
    csrfToken: row.csrf_token,
  };
}

function isOriginValid(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const reqHost = req.headers['x-forwarded-host'] || req.headers.host;
    if (!reqHost) return true;
    const hostStr = Array.isArray(reqHost) ? reqHost[0] : reqHost;
    return originHost === hostStr;
  } catch {
    return false;
  }
}

export async function requireAdmin(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const pool = getPool();
  if (!pool) {
    res.status(503).json({ ok: false, error: 'DATABASE_NOT_CONFIGURED' });
    return;
  }

  try {
    const session = await resolveAdminSession(req, pool);
    if (!session) {
      res.status(401).json({ ok: false, error: 'UNAUTHORIZED', message: 'يرجى تسجيل الدخول للإدارة.' });
      return;
    }

    const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase());
    if (isMutation) {
      if (!isOriginValid(req)) {
        res.status(403).json({ ok: false, error: 'INVALID_ORIGIN' });
        return;
      }
      const headerCsrf = req.headers['x-csrf-token'];
      if (
        typeof headerCsrf !== 'string' ||
        headerCsrf.length !== session.csrfToken.length ||
        !crypto.timingSafeEqual(Buffer.from(headerCsrf), Buffer.from(session.csrfToken))
      ) {
        res.status(403).json({ ok: false, error: 'INVALID_CSRF', message: 'انتهت صلاحية الجلسة، أعيدي تحديث الصفحة.' });
        return;
      }
    }

    req.admin = session;
    next();
  } catch (err) {
    console.error('[requireAdmin error]', err);
    res.status(500).json({ ok: false, error: 'AUTH_CHECK_FAILED' });
  }
}

export async function checkRateLimit(
  pool: Pool,
  rateKey: string,
  maxAttempts: number,
  windowMinutes: number,
  blockMinutes: number
): Promise<{ allowed: boolean; retryAfterSec?: number }> {
  const existing = await pool.query<{
    attempts: number;
    window_start: Date;
    blocked_until: Date | null;
  }>('SELECT attempts, window_start, blocked_until FROM rate_limits WHERE rate_key = $1', [rateKey]);

  const now = new Date();
  if (existing.rowCount && existing.rows[0]) {
    const row = existing.rows[0];
    if (row.blocked_until && row.blocked_until.getTime() > now.getTime()) {
      return {
        allowed: false,
        retryAfterSec: Math.ceil((row.blocked_until.getTime() - now.getTime()) / 1000),
      };
    }

    const windowAgeMs = now.getTime() - new Date(row.window_start).getTime();
    if (windowAgeMs > windowMinutes * 60 * 1000) {
      await pool.query(
        `UPDATE rate_limits
         SET attempts = 1, window_start = NOW(), blocked_until = NULL
         WHERE rate_key = $1`,
        [rateKey]
      );
      return { allowed: true };
    }

    const nextAttempts = row.attempts + 1;
    if (nextAttempts > maxAttempts) {
      const blockedUntil = new Date(now.getTime() + blockMinutes * 60 * 1000);
      await pool.query(
        `UPDATE rate_limits
         SET attempts = $2, blocked_until = $3
         WHERE rate_key = $1`,
        [rateKey, nextAttempts, blockedUntil]
      );
      return {
        allowed: false,
        retryAfterSec: blockMinutes * 60,
      };
    }

    await pool.query(
      'UPDATE rate_limits SET attempts = $2 WHERE rate_key = $1',
      [rateKey, nextAttempts]
    );
    return { allowed: true };
  }

  await pool.query(
    `INSERT INTO rate_limits (rate_key, attempts, window_start, blocked_until)
     VALUES ($1, 1, NOW(), NULL)
     ON CONFLICT (rate_key) DO UPDATE SET attempts = rate_limits.attempts + 1`,
    [rateKey]
  );
  return { allowed: true };
}

export async function resetRateLimit(pool: Pool, rateKey: string): Promise<void> {
  await pool.query('DELETE FROM rate_limits WHERE rate_key = $1', [rateKey]).catch(() => {});
}

export async function logAudit(
  db: Pool | PoolClient,
  adminId: number | null,
  action: string,
  entityType: string,
  entityId: string | number | null,
  details?: Record<string, unknown>
): Promise<void> {
  await db
    .query(
      `INSERT INTO audit_log (admin_id, action, entity_type, entity_id, details_json)
       VALUES ($1, $2, $3, $4, $5::jsonb)`,
      [
        adminId,
        action,
        entityType,
        entityId != null ? String(entityId) : null,
        details ? JSON.stringify(details) : null,
      ]
    )
    .catch((err) => console.error('[AuditLog error]', err));
}
