import { SignJWT, jwtVerify, importPKCS8, importSPKI } from 'jose';
import { createHash, randomBytes } from 'crypto';

export interface JWTPayload {
  sub: string;
  tenant_id: string;
  tenant_schema: string;
  email: string;
  rol: string;
  jti?: string;
}

async function getPrivateKey() {
  const pem = process.env.JWT_PRIVATE_KEY!.replace(/\\n/g, '\n');
  return importPKCS8(pem, 'RS256');
}

async function getPublicKey() {
  const pem = process.env.JWT_PUBLIC_KEY!.replace(/\\n/g, '\n');
  return importSPKI(pem, 'RS256');
}

export async function signAccessToken(payload: JWTPayload): Promise<string> {
  const key = await getPrivateKey();
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuedAt()
    .setExpirationTime(process.env.JWT_ACCESS_EXPIRES ?? '15m')
    .setJti(randomBytes(16).toString('hex'))
    .sign(key);
}

export async function signRefreshToken(payload: JWTPayload): Promise<string> {
  const key = await getPrivateKey();
  return new SignJWT({ ...payload, type: 'refresh' })
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuedAt()
    .setExpirationTime(process.env.JWT_REFRESH_EXPIRES ?? '7d')
    .sign(key);
}

export async function verifyToken(token: string): Promise<JWTPayload> {
  const key = await getPublicKey();
  const { payload } = await jwtVerify(token, key);
  return payload as unknown as JWTPayload;
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
