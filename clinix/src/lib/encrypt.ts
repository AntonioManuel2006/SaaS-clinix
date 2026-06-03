import { createCipheriv, createDecipheriv, randomBytes, createHash } from 'crypto';

const ALGORITHM = 'aes-256-gcm';

function getKey(version: string): Buffer {
  const keyHex = process.env[`ENCRYPTION_KEY_${version.toUpperCase()}`];
  if (!keyHex) throw new Error(`Clave de cifrado no encontrada: ${version}`);
  return Buffer.from(keyHex, 'hex');
}

function currentVersion(): string {
  return process.env.ENCRYPTION_KEY_CURRENT_VERSION ?? 'v1';
}

export function encrypt(text: string): string {
  if (!text) return '';
  const version = currentVersion();
  const key = getKey(version);
  const iv = randomBytes(16);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(text, 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  const payload = Buffer.concat([iv, tag, encrypted]);
  return `${version}:${payload.toString('base64')}`;
}

export function decrypt(encoded: string): string {
  if (!encoded) return '';
  const colonIdx = encoded.indexOf(':');
  if (colonIdx < 0) throw new Error('Formato de cifrado inválido');
  const version = encoded.slice(0, colonIdx);
  const key = getKey(version);
  const buf = Buffer.from(encoded.slice(colonIdx + 1), 'base64');
  const iv = buf.subarray(0, 16);
  const tag = buf.subarray(16, 32);
  const ciphertext = buf.subarray(32);
  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  return decipher.update(ciphertext) + decipher.final('utf8');
}

export function hashForSearch(text: string): string {
  const salt = process.env.ENCRYPTION_KEY_V1!.slice(0, 32);
  return createHash('sha256').update(salt + text.toLowerCase().trim()).digest('hex');
}
