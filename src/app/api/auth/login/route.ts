import { NextResponse } from 'next/server';
import { getDb, verifyPassword } from '@/lib/db';
import { createSessionToken, setSessionCookie } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const identifier = String(body.identifier || body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const mode = body.mode === 'admin' ? 'admin' : 'member';
    const expectedRole = body.expectedRole as string | undefined;
    const remember = body.remember !== false;

    if (!identifier || !password) {
      return NextResponse.json({ error: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.' }, { status: 400 });
    }

    const db = getDb();
    const user = db
      .prepare("SELECT * FROM users WHERE LOWER(email) = ? OR REPLACE(phone, ' ', '') = ?")
      .get(identifier, identifier.replace(/\s+/g, '')) as
      | {
          id: number;
          name: string;
          email: string;
          role: 'member' | 'moderator' | 'owner';
          password_hash: string;
          email_verified: number;
        }
      | undefined;

    if (!user || !verifyPassword(password, user.password_hash)) {
      return NextResponse.json({ error: 'بيانات الدخول غير صحيحة.' }, { status: 401 });
    }

    if (!user.email_verified) {
      return NextResponse.json(
        {
          error: 'حسابك غير مفعّل بعد. يرجى فتح رابط التفعيل المرسل إلى بريدك الإلكتروني.',
          needsVerification: true,
          email: user.email,
        },
        { status: 403 }
      );
    }

    if (mode === 'admin') {
      if (user.role !== 'owner' && user.role !== 'moderator') {
        return NextResponse.json({ error: 'هذا الحساب لا يملك صلاحيات الإدارة.' }, { status: 403 });
      }
      if (expectedRole && user.role !== expectedRole) {
        return NextResponse.json(
          { error: `الدور المحدد لا يطابق صلاحية الحساب (${user.role === 'owner' ? 'Owner' : 'Moderator'}).` },
          { status: 403 }
        );
      }
    }

    const token = createSessionToken(user.id, user.role, remember);
    await setSessionCookie(token, remember);

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'حدث خطأ أثناء تسجيل الدخول.' }, { status: 500 });
  }
}
