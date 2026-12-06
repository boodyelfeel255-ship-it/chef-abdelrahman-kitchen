'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function AdminLoginPage() {
  const router = useRouter();
  const [role, setRole] = useState<'owner' | 'moderator'>('owner');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: email,
          password,
          remember,
          mode: 'admin',
          expectedRole: role,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'تعذر تسجيل الدخول للوحة الإدارة.');
      } else {
        setSuccess(true);
        setTimeout(() => {
          router.push('/admin');
          router.refresh();
        }, 450);
      }
    } catch {
      setError('تعذر الاتصال بالخادم.');
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(targetRole: 'owner' | 'moderator') {
    setRole(targetRole);
    setError('');
    if (targetRole === 'owner') {
      setEmail('owner@chefabdelrahman.com');
      setPassword('Owner@2026');
    } else {
      setEmail('mod@chefabdelrahman.com');
      setPassword('Mod@2026');
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-between p-gutter-md sm:p-gutter-xl">
      <header className="max-w-7xl w-full mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-gutter-sm text-on-surface-variant hover:text-on-surface transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            arrow_forward
          </span>
          <span className="font-label text-label-lg">العودة للمنصة</span>
        </Link>

        <Link href="/" className="flex items-center gap-gutter-sm">
          <div className="w-9 h-9 rounded-md bg-gradient-to-l from-primary-start to-primary flex items-center justify-center text-on-primary">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              restaurant_menu
            </span>
          </div>
          <span className="font-headline text-title-lg text-on-surface">مطبخ الشيف عبدالرحمن</span>
        </Link>
      </header>

      <main className="w-full max-w-md mx-auto my-gutter-xl">
        <div className="p-gutter-lg sm:p-gutter-xl rounded-xl bg-surface-container border border-outline-variant flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-sm text-center items-center">
            <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-md">
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                shield_person
              </span>
              بوابة الإدارة والمشرفين
            </span>
            <h1 className="font-headline text-headline-md text-on-surface">تسجيل الدخول للوحة الإدارة</h1>
            <p className="font-body text-body-md text-on-surface-variant text-pretty">
              مخصص للمالك (Owner) والمشرفين (Moderators) لإدارة كورسات الطهي، الحجوزات، ونشر بوستات المدونة.
            </p>
          </div>

          {/* Role Selector */}
          <div className="grid grid-cols-2 gap-gutter-xs p-gutter-xs rounded-md bg-surface-container-low border border-outline-variant">
            <button
              type="button"
              onClick={() => setRole('owner')}
              className={`py-gutter-sm rounded-sm font-label text-label-md transition-colors duration-state-change ${
                role === 'owner'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Owner (المالك)
            </button>
            <button
              type="button"
              onClick={() => setRole('moderator')}
              className={`py-gutter-sm rounded-sm font-label text-label-md transition-colors duration-state-change ${
                role === 'moderator'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Moderator (مشرف)
            </button>
          </div>

          {error && (
            <div className="p-gutter-sm rounded-md bg-error/15 border border-error text-error font-body text-body-md text-center">
              {error}
            </div>
          )}

          {success && (
            <div className="p-gutter-md rounded-md bg-secondary-container text-on-secondary-container font-body text-body-md text-center">
              تم التحقق بنجاح! جاري تحويلك إلى لوحة تحكم الإدارة...
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">البريد الإلكتروني</span>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined absolute right-3 text-on-surface-variant text-title-lg pointer-events-none"
                  aria-hidden="true"
                >
                  mail
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@chefabdelrahman.com"
                  className="w-full pr-10 pl-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface placeholder-on-surface-variant font-body text-body-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">كلمة المرور</span>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined absolute right-3 text-on-surface-variant text-title-lg pointer-events-none"
                  aria-hidden="true"
                >
                  lock
                </span>
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pr-10 pl-10 py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface placeholder-on-surface-variant font-body text-body-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  aria-label="إظهار أو إخفاء كلمة المرور"
                  className="absolute left-3 text-on-surface-variant hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    {showPw ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </label>

            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-gutter-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="rounded-sm bg-surface-container-low border-outline text-primary focus:ring-primary"
                />
                <span className="font-body text-body-md text-on-surface-variant">تذكر الجلسة</span>
              </label>
              <Link href="/login" className="font-label text-label-md text-primary hover:underline">
                دخول الأعضاء؟
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-gutter-xs inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-gradient-to-l from-primary-start to-primary text-on-primary font-label text-label-lg transition-opacity duration-state-change hover:opacity-90 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                login
              </span>
              <span>{loading ? 'جاري التحقق...' : 'تسجيل الدخول'}</span>
            </button>

            <div className="grid grid-cols-2 gap-gutter-xs">
              <button
                type="button"
                onClick={() => fillDemo('owner')}
                className="py-gutter-xs rounded-md bg-surface-container-low border border-outline-variant text-on-surface-variant hover:text-on-surface font-label text-label-md"
              >
                تجربة: المالك (Owner)
              </button>
              <button
                type="button"
                onClick={() => fillDemo('moderator')}
                className="py-gutter-xs rounded-md bg-surface-container-low border border-outline-variant text-on-surface-variant hover:text-on-surface font-label text-label-md"
              >
                تجربة: مشرف (Mod)
              </button>
            </div>
          </form>

          <div className="pt-gutter-md border-t border-outline-variant flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-md text-on-surface-variant">تواجه مشكلة في الدخول؟</span>
            <a
              href="https://wa.me/201000000000"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-whatsapp text-on-whatsapp font-label text-label-md hover:opacity-90 transition-opacity"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                chat
              </span>
              <span>دعم واتساب</span>
            </a>
          </div>
        </div>
      </main>

      <footer className="text-center">
        <p className="font-body text-label-md text-on-surface-variant">
          مطبخ الشيف عبدالرحمن • دخول محمي للمالك والمشرفين
        </p>
      </footer>
    </div>
  );
}
