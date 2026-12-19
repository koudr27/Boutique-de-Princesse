import { Pool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';

neonConfig.webSocketConstructor = ws;

export type DatabaseDiagnosticCode =
  | 'OK'
  | 'MISSING'
  | 'PLACEHOLDER_VALUE'
  | 'MISSING_POSTGRES_SCHEME'
  | 'UNPARSEABLE_URL';

export interface DatabaseEnvInspection {
  configured: boolean;
  validFormat: boolean;
  normalizedUsed: boolean;
  diagnosticCode: DatabaseDiagnosticCode;
  connectionString: string | null;
  errorMessage: string | null;
}

let poolInstance: Pool | null = null;
let lastConnectionString: string | null = null;

function stripWrappingQuotes(value: string): string {
  let current = value.trim();
  while (
    (current.startsWith('"') && current.endsWith('"') && current.length >= 2) ||
    (current.startsWith("'") && current.endsWith("'") && current.length >= 2) ||
    (current.startsWith('`') && current.endsWith('`') && current.length >= 2)
  ) {
    current = current.slice(1, -1).trim();
  }
  return current;
}

export function normalizeDatabaseUrl(rawValue: string | undefined): {
  connectionString: string | null;
  normalizedUsed: boolean;
  diagnosticCode: DatabaseDiagnosticCode;
  errorMessage: string | null;
} {
  if (!rawValue || rawValue.trim().length === 0) {
    return {
      connectionString: null,
      normalizedUsed: false,
      diagnosticCode: 'MISSING',
      errorMessage: 'DATABASE_URL غير مضبوط في متغيرات البيئة.',
    };
  }

  const rawTrimmed = rawValue.trim();
  let candidate = stripWrappingQuotes(rawTrimmed);

  // Strip accidental "DATABASE_URL=" prefix if pasted into the secret value
  if (/^DATABASE_URL\s*=/i.test(candidate)) {
    candidate = stripWrappingQuotes(candidate.replace(/^DATABASE_URL\s*=\s*/i, ''));
  }

  // Strip accidental Neon CLI "psql '...'" wrapper
  if (/^psql\b/i.test(candidate)) {
    candidate = stripWrappingQuotes(candidate.replace(/^psql\s+/i, ''));
  }

  // Extract postgres:// or postgresql:// URI if surrounded by shell flags or trailing quotes
  const uriMatch = /(postgres(?:ql)?:\/\/[^\s'"]+)/i.exec(candidate);
  if (uriMatch) {
    candidate = uriMatch[1];
  }

  const normalizedUsed = candidate !== rawTrimmed;

  if (/^(?:MY_DATABASE_URL|DATABASE_URL|postgresql:\/\/USER|postgres:\/\/user)/i.test(candidate)) {
    return {
      connectionString: null,
      normalizedUsed,
      diagnosticCode: 'PLACEHOLDER_VALUE',
      errorMessage:
        'قيمة DATABASE_URL ما زالت قيمة تجريبية (Placeholder). يرجى استبدالها برابط Neon PostgreSQL الحقيقي.',
    };
  }

  if (!/^postgres(?:ql)?:\/\//i.test(candidate)) {
    return {
      connectionString: null,
      normalizedUsed,
      diagnosticCode: 'MISSING_POSTGRES_SCHEME',
      errorMessage:
        'صيغة DATABASE_URL غير صالحة: يجب أن يبدأ الرابط بـ postgresql:// أو postgres:// (بدون أمر psql أو نصوص إضافية).',
    };
  }

  try {
    const parsed = new URL(candidate);
    if (!parsed.hostname || !parsed.pathname || parsed.pathname === '/') {
      return {
        connectionString: null,
        normalizedUsed,
        diagnosticCode: 'UNPARSEABLE_URL',
        errorMessage:
          'رابط DATABASE_URL غير مكتمل (ينقصه اسم الخادم أو اسم قاعدة البيانات).',
      };
    }

    // Ensure sslmode=require for Neon hosts if omitted
    if (parsed.hostname.endsWith('.neon.tech') && !parsed.searchParams.has('sslmode')) {
      parsed.searchParams.set('sslmode', 'require');
    }

    return {
      connectionString: parsed.toString(),
      normalizedUsed: normalizedUsed || parsed.toString() !== rawTrimmed,
      diagnosticCode: 'OK',
      errorMessage: null,
    };
  } catch {
    return {
      connectionString: null,
      normalizedUsed,
      diagnosticCode: 'UNPARSEABLE_URL',
      errorMessage:
        'تعذر تحليل DATABASE_URL كرابط URL صالح (قد يحتوي على رموز غير مشفرة في كلمة المرور أو مسافات).',
    };
  }
}

export function inspectDatabaseEnv(): DatabaseEnvInspection {
  const raw = process.env.DATABASE_URL;
  const configured = Boolean(raw && raw.trim().length > 0);
  const res = normalizeDatabaseUrl(raw);
  return {
    configured,
    validFormat: res.diagnosticCode === 'OK',
    normalizedUsed: res.normalizedUsed,
    diagnosticCode: res.diagnosticCode,
    connectionString: res.connectionString,
    errorMessage: res.errorMessage,
  };
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function resetPool(): void {
  if (poolInstance) {
    poolInstance.end().catch(() => {});
  }
  poolInstance = null;
  lastConnectionString = null;
}

export function getPool(): Pool | null {
  const inspection = inspectDatabaseEnv();
  if (!inspection.connectionString) {
    return null;
  }
  if (!poolInstance || lastConnectionString !== inspection.connectionString) {
    if (poolInstance) {
      poolInstance.end().catch(() => {});
    }
    poolInstance = new Pool({
      connectionString: inspection.connectionString,
    });
    lastConnectionString = inspection.connectionString;
  }
  return poolInstance;
}
