import * as OTPAuth from 'otpauth';
import { randomBytes } from 'crypto';

export function generarSecreto2FA(email: string) {
  const secret = new OTPAuth.Secret({ size: 20 });
  const totp   = new OTPAuth.TOTP({
    issuer:    process.env.TOTP_ISSUER ?? 'Clinix',
    label:     email,
    algorithm: 'SHA1',
    digits:    6,
    period:    30,
    secret,
  });
  return {
    secretoBase32: secret.base32,
    urlQR:         totp.toString(),
  };
}

export function verificarCodigo(secretoBase32: string, codigo: string): boolean {
  const totp = new OTPAuth.TOTP({
    algorithm: 'SHA1',
    digits:    6,
    period:    30,
    secret:    OTPAuth.Secret.fromBase32(secretoBase32),
  });
  return totp.validate({ token: codigo, window: 1 }) !== null;
}

export function generarBackupCodes(): string[] {
  return Array.from({ length: 10 }, () => randomBytes(4).toString('hex'));
}
