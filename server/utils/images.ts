import type { PoolClient } from '@neondatabase/serverless';
import net from 'node:net';
import sharp from 'sharp';

const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (lower === 'localhost' || lower.endsWith('.local') || lower === 'metadata.google.internal') {
    return true;
  }
  const ipVersion = net.isIP(lower);
  if (ipVersion === 4) {
    const parts = lower.split('.').map(Number);
    if (parts[0] === 127 || parts[0] === 10 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
  }
  if (ipVersion === 6) {
    if (lower === '::1' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')) {
      return true;
    }
  }
  return false;
}

export function validateSafeExternalUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (isPrivateOrLoopbackHost(parsed.hostname)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function compressImageToWebp(inputBuffer: Buffer): Promise<{
  fullBuffer: Buffer;
  thumbBuffer: Buffer;
  width: number;
  height: number;
}> {
  const image = sharp(inputBuffer, { failOn: 'error' }).rotate();
  const meta = await image.metadata();

  const fullBuffer = await image
    .clone()
    .resize({ width: 1200, withoutEnlargement: true })
    .webp({ quality: 84 })
    .toBuffer();

  const thumbBuffer = await image
    .clone()
    .resize({ width: 480, withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer();

  return {
    fullBuffer,
    thumbBuffer,
    width: meta.width ?? 0,
    height: meta.height ?? 0,
  };
}

export async function storeCompressedImage(
  client: PoolClient,
  inputBuffer: Buffer,
  sourceUrl?: string
): Promise<number> {
  const { fullBuffer, thumbBuffer, width, height } = await compressImageToWebp(inputBuffer);
  const result = await client.query<{ id: number }>(
    `INSERT INTO stored_images (mime_type, data_full, data_thumb, width, height, source_url)
     VALUES ('image/webp', $1, $2, $3, $4, $5)
     RETURNING id`,
    [fullBuffer, thumbBuffer, width, height, sourceUrl ?? null]
  );
  return result.rows[0].id;
}

export async function downloadAndStoreImage(
  client: PoolClient,
  rawUrl: string
): Promise<number | null> {
  const parsed = validateSafeExternalUrl(rawUrl);
  if (!parsed) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(parsed.toString(), {
      signal: controller.signal,
      redirect: 'follow',
    });
    if (!res.ok) return null;

    const contentType = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (contentType && !ALLOWED_IMAGE_MIME.has(contentType) && !contentType.startsWith('image/')) {
      return null;
    }

    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > 10 * 1024 * 1024) {
      return null;
    }

    return await storeCompressedImage(client, Buffer.from(arrayBuf), parsed.toString());
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
