import crypto from 'crypto';
import { cookies } from 'next/headers';

const COOKIE_NAME = 'galpao_session';
const SECRET = process.env.AUTH_SECRET || 'chave-padrao-desenvolvimento-2026';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'OPERATOR';
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derivedKey = crypto.scryptSync(password, salt, 64);
  const keyBuffer = Buffer.from(key, 'hex');
  if (derivedKey.length !== keyBuffer.length) return false;
  return crypto.timingSafeEqual(derivedKey, keyBuffer);
}

function signPayload(payloadBase64: string): string {
  return crypto
    .createHmac('sha256', SECRET)
    .update(payloadBase64)
    .digest('hex');
}

export async function createSession(user: SessionUser) {
  const payloadBase64 = Buffer.from(JSON.stringify(user)).toString('base64url');
  const signature = signPayload(payloadBase64);
  const token = `${payloadBase64}.${signature}`;

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 dias conectado
  });
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const [payloadBase64, signature] = token.split('.');
  if (!payloadBase64 || !signature) return null;

  const expectedSignature = signPayload(payloadBase64);
  if (signature !== expectedSignature) return null;

  try {
    const json = Buffer.from(payloadBase64, 'base64url').toString('utf8');
    return JSON.parse(json) as SessionUser;
  } catch {
    return null;
  }
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}