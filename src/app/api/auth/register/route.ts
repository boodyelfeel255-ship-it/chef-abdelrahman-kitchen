import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getDb, hashPassword } from '@/lib/db';
import { sendVerificationEmail } from '@/lib/mailer';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim();
    const city = String(body.city || 'القاهرة').trim();
    const specialty = String(body.specialty || 'فنون الطهي المتكاملة').trim();
    const password = String(body.password || '');

    if (!name || !email || !phone || password.length < 6) {
      return NextResponse.json(
        { error: 'يرجى إدخال الاسم والبريد ورقم الجوال وكلمة مرور لا تقل عن 6 أحرف.' },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = db.prepare('SELECT id, email_verified FROM users WHERE LOWER(email) = ?').get(email) as
      | { id: number; email_verified: number }
      | undefined;

    if (existing) {
      return NextResponse.json({ error: 'هذا البريد الإلكتروني مسجل بالفعل.' }, { status: 409 });
    }

    const membershipCode = `CHF-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const nowArabic = new Intl.DateTimeFormat('ar-EG', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const res = db
      .prepare(
        `INSERT INTO users (
          name, email, phone, city, specialty, membership_code, role,
          password_hash, email_verified, verification_token, verification_expires_at,
          training_hours, joined_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'member', ?, 0, ?, ?, 0, ?)`
      )
      .run(name, email, phone, city, specialty, membershipCode, hashPassword(password), token, expiresAt, nowArabic);

    const userId = Number(res.lastInsertRowid);

    db.prepare(
      `INSERT INTO badges (user_id, title, description, icon, tone, status, progress_text)
       VALUES (?, 'عضو جديد في المطبخ', 'الانضمام الرسمي لأكاديمية الشيف عبدالرحمن.', 'restaurant_menu', 'secondary', 'earned', ?)`
    ).run(userId, `مُنحت في ${nowArabic}`);

    const origin = req.headers.get('origin') || undefined;
    const mailResult = await sendVerificationEmail(email, name, token, origin);

    return NextResponse.json({
      requiresVerification: true,
      sentViaSmtp: mailResult.sentViaSmtp,
      verifyUrl: mailResult.sentViaSmtp ? undefined : mailResult.verifyUrl,
      message: mailResult.sentViaSmtp
        ? 'تم إنشاء الحساب وإرسال رسالة التفعيل إلى بريدك الإلكتروني.'
        : 'تم إنشاء الحساب! فعّل حسابك عبر رابط التفعيل (أو اضبط SMTP في .env.local لإرسال الإيميل تلقائياً).',
    });
  } catch (err) {
    console.error('Register error:', err);
    return NextResponse.json({ error: 'تعذر إنشاء الحساب.' }, { status: 500 });
  }
}
