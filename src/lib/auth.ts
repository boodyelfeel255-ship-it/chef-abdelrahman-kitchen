import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { getDb } from './db';

const SESSION_COOKIE = 'chef_session';
const VISITOR_COOKIE = 'chef_visitor';

// Deterministic per-process fallback if env var not set; persists via data/.secret
import fs from 'node:fs';
import path from 'node:path';

function getSecret(): string {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  const dataDir = process.env.VERCEL ? path.join('/tmp', 'chef_data') : path.join(process.cwd(), 'data');
  const secretFile = path.join(dataDir, '.auth_secret');
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (fs.existsSync(secretFile)) return fs.readFileSync(secretFile, 'utf8').trim();
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(secretFile, generated, 'utf8');
  return generated;
}

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  phone: string;
  city: string;
  specialty: string;
  membership_code: string;
  role: 'member' | 'moderator' | 'owner';
  training_hours: number;
  joined_at: string;
}

function signPayload(payloadB64: string): string {
  return crypto.createHmac('sha256', getSecret()).update(payloadB64).digest('base64url');
}

export function createSessionToken(userId: number, role: string, remember = true): string {
  const exp = Date.now() + (remember ? 30 : 1) * 24 * 60 * 60 * 1000;
  const payloadB64 = Buffer.from(JSON.stringify({ uid: userId, role, exp })).toString('base64url');
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token: string | undefined): { uid: number; role: string } | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  const expectedSig = signPayload(payloadB64);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      uid: number;
      role: string;
      exp: number;
    };
    if (!parsed.uid || Date.now() > parsed.exp) return null;
    return { uid: parsed.uid, role: parsed.role };
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const verified = verifySessionToken(token);
  if (!verified) return null;
  const db = getDb();
  const user = db
    .prepare(
      'SELECT id, name, email, phone, city, specialty, membership_code, role, training_hours, joined_at FROM users WHERE id = ?'
    )
    .get(verified.uid) as SessionUser | undefined;
  return user ? { ...user } : null;
}

export async function setSessionCookie(token: string, remember = true) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: remember ? 30 * 24 * 60 * 60 : 24 * 60 * 60,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getOrCreateVisitorKey(): Promise<string> {
  const user = await getCurrentUser();
  if (user) return `user:${user.id}`;
  const cookieStore = await cookies();
  const existing = cookieStore.get(VISITOR_COOKIE)?.value;
  if (existing) return existing;
  const generated = `anon:${crypto.randomUUID()}`;
  cookieStore.set(VISITOR_COOKIE, generated, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 365 * 24 * 60 * 60,
  });
  return generated;
}
