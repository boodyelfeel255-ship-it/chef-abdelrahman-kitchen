import Link from 'next/link';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const db = getDb();

  let status: 'success' | 'expired' | 'invalid' = 'invalid';
  let userName = '';

  if (token) {
    const user = db
      .prepare('SELECT id, name, verification_expires_at FROM users WHERE verification_token = ?')
      .get(token) as { id: number; name: string; verification_expires_at: string } | undefined;

    if (user) {
      const expired = user.verification_expires_at && new Date(user.verification_expires_at).getTime() < Date.now();
      if (expired) {
        status = 'expired';
      } else {
        db.prepare(
          "UPDATE users SET email_verified = 1, verification_token = '', verification_expires_at = '' WHERE id = ?"
        ).run(user.id);
        status = 'success';
        userName = user.name;
      }
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-gutter-xl">
      <div className="w-full max-w-md p-gutter-xl rounded-xl bg-surface-container border border-outline-variant flex flex-col gap-gutter-lg text-center">
        {status === 'success' ? (
          <>
            <div className="w-16 h-16 mx-auto rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
                mark_email_read
              </span>
            </div>
            <h1 className="font-headline text-headline-md text-on-surface">تم تفعيل حسابك بنجاح!</h1>
            <p className="font-body text-body-md text-on-surface-variant">
              أهلاً بك يا <strong className="text-on-surface">{userName}</strong> في مطبخ الشيف عبدالرحمن. يمكنك الآن تسجيل الدخول وتصفح الكورسات والمقالات كاملة.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-md rounded-md bg-gradient-to-l from-primary-start to-primary text-on-primary font-label text-label-lg hover:opacity-90"
            >
              <span>تسجيل الدخول الآن</span>
            </Link>
          </>
        ) : (
          <>
            <div className="w-16 h-16 mx-auto rounded-full bg-error/15 text-error flex items-center justify-center">
              <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
                {status === 'expired' ? 'schedule' : 'error'}
              </span>
            </div>
            <h1 className="font-headline text-headline-md text-on-surface">
              {status === 'expired' ? 'انتهت صلاحية رابط التفعيل' : 'رابط التفعيل غير صالح'}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              {status === 'expired'
                ? 'يمكنك طلب إعادة إرسال رابط تفعيل جديد من صفحة تسجيل الدخول.'
                : 'تأكد من نسخ الرابط كاملاً من رسالة البريد الإلكتروني.'}
            </p>
            <Link
              href="/login"
              className="inline-flex items-center justify-center px-gutter-lg py-gutter-md rounded-md bg-surface-container-high border border-outline text-on-surface font-label text-label-lg"
            >
              العودة لتسجيل الدخول
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
