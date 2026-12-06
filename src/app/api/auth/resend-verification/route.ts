import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { sendVerificationEmail } from '@/lib/mailer';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: 'يرجى إدخال البريد الإلكتروني.' }, { status: 400 });
    }

    const db = getDb();
    const user = db
      .prepare('SELECT id, name, email, email_verified FROM users WHERE LOWER(email) = ?')
      .get(email) as { id: number; name: string; email: string; email_verified: number } | undefined;

    if (!user) {
      return NextResponse.json({ error: 'لا يوجد حساب مسجل بهذا البريد.' }, { status: 404 });
    }
    if (user.email_verified) {
      return NextResponse.json({ error: 'هذا الحساب مفعّل بالفعل، يمكنك تسجيل الدخول.' }, { status: 400 });
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    db.prepare('UPDATE users SET verification_token = ?, verification_expires_at = ? WHERE id = ?').run(
      token,
      expiresAt,
      user.id
    );

    const origin = req.headers.get('origin') || undefined;
    const mailResult = await sendVerificationEmail(user.email, user.name, token, origin);

    return NextResponse.json({
      sentViaSmtp: mailResult.sentViaSmtp,
      verifyUrl: mailResult.sentViaSmtp ? undefined : mailResult.verifyUrl,
      message: mailResult.sentViaSmtp
        ? 'تمت إعادة إرسال رسالة التفعيل إلى بريدك الإلكتروني.'
        : 'تم تجهيز رابط تفعيل جديد لحسابك.',
    });
  } catch (err) {
    console.error('Resend verification error:', err);
    return NextResponse.json({ error: 'تعذر إرسال رسالة التفعيل.' }, { status: 500 });
  }
}
