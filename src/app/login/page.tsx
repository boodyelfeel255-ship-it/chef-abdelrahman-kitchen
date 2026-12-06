'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

function MemberLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get('next');

  const [mode, setMode] = useState<'login' | 'signup'>(
    searchParams.get('mode') === 'signup' ? 'signup' : 'login'
  );
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [verificationInfo, setVerificationInfo] = useState<{
    email: string;
    message: string;
    verifyUrl?: string;
    sentViaSmtp?: boolean;
  } | null>(null);

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);

  // Signup fields
  const [name, setName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('القاهرة');
  const [signupPassword, setSignupPassword] = useState('');

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setVerificationInfo(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password, remember, mode: 'member' }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.needsVerification && data.email) {
          setVerificationInfo({
            email: data.email,
            message: data.error,
          });
        } else {
          setError(data.error || 'تعذر تسجيل الدخول.');
        }
      } else {
        const fallback = data.user.role === 'member' ? '/profile' : '/admin';
        router.push(nextUrl && nextUrl.startsWith('/') ? nextUrl : fallback);
        router.refresh();
      }
    } catch {
      setError('تعذر الاتصال بالخادم.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setVerificationInfo(null);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email: signupEmail,
          phone,
          city,
          password: signupPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'تعذر إنشاء الحساب.');
      } else if (data.requiresVerification) {
        setVerificationInfo({
          email: signupEmail,
          message: data.message,
          verifyUrl: data.verifyUrl,
          sentViaSmtp: data.sentViaSmtp,
        });
      }
    } catch {
      setError('تعذر الاتصال بالخادم.');
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (!verificationInfo?.email) return;
    setLoading(true);
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: verificationInfo.email }),
      });
      const data = await res.json();
      if (res.ok) {
        setVerificationInfo({
          email: verificationInfo.email,
          message: data.message,
          verifyUrl: data.verifyUrl,
          sentViaSmtp: data.sentViaSmtp,
        });
      } else {
        setError(data.error || 'تعذر إعادة الإرسال.');
      }
    } finally {
      setLoading(false);
    }
  }

  function fillDemoMember() {
    setMode('login');
    setIdentifier('member@chefabdelrahman.com');
    setPassword('Member@2026');
    setError('');
    setVerificationInfo(null);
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
          <span className="font-label text-label-lg">العودة للرئيسية</span>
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
            <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-md">
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                person
              </span>
              بوابة الأعضاء والمتدربين
            </span>
            <h1 className="font-headline text-headline-md text-on-surface">
              {mode === 'login' ? 'تسجيل دخول الأعضاء' : 'إنشاء حساب عضو جديد'}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant text-balance">
              {nextUrl
                ? 'سجّل دخولك أولاً للوصول إلى الكورسات وقراءة مقالات المدونة كاملة.'
                : 'ادخل إلى حسابك لمتابعة دورات الطهي، قراءة المدونة، واستعراض الشهادات.'}
            </p>
          </div>

          {/* Auth Mode Tabs */}
          <div
            role="tablist"
            aria-label="وضع الحساب"
            className="grid grid-cols-2 gap-gutter-xs p-gutter-xs rounded-md bg-surface-container-low border border-outline-variant"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setError('');
                setVerificationInfo(null);
              }}
              className={`py-gutter-sm rounded-sm font-label text-label-md transition-colors duration-state-change ${
                mode === 'login'
                  ? 'bg-gradient-to-l from-primary-start to-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              تسجيل الدخول
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => {
                setMode('signup');
                setError('');
                setVerificationInfo(null);
              }}
              className={`py-gutter-sm rounded-sm font-label text-label-md transition-colors duration-state-change ${
                mode === 'signup'
                  ? 'bg-gradient-to-l from-primary-start to-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              إنشاء حساب جديد
            </button>
          </div>

          {error && (
            <div className="p-gutter-sm rounded-md bg-error/15 border border-error text-error font-body text-body-md text-center">
              {error}
            </div>
          )}

          {verificationInfo && (
            <div className="p-gutter-md rounded-lg bg-secondary-container/40 border border-secondary flex flex-col gap-gutter-sm text-center">
              <div className="flex items-center justify-center gap-gutter-xs text-on-secondary-container">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  mark_email_unread
                </span>
                <span className="font-headline text-title-md">تفعيل البريد الإلكتروني</span>
              </div>
              <p className="font-body text-body-md text-on-surface">{verificationInfo.message}</p>
              {verificationInfo.verifyUrl && (
                <Link
                  href={verificationInfo.verifyUrl.replace(/^https?:\/\/[^/]+/, '')}
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-secondary text-on-secondary font-label text-label-md hover:opacity-90"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    verified
                  </span>
                  <span>اضغط هنا لتفعيل الحساب الآن</span>
                </Link>
              )}
              <button
                type="button"
                disabled={loading}
                onClick={handleResend}
                className="font-label text-label-md text-on-secondary-container underline hover:opacity-80"
              >
                إعادة إرسال رسالة التفعيل
              </button>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">البريد الإلكتروني أو رقم الجوال</span>
                <div className="relative flex items-center">
                  <span
                    className="material-symbols-outlined absolute right-3 text-on-surface-variant text-title-lg pointer-events-none"
                    aria-hidden="true"
                  >
                    mail
                  </span>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="member@chefabdelrahman.com"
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
                  <span className="font-body text-body-md text-on-surface-variant">تذكرني</span>
                </label>
                <a
                  href="https://wa.me/201000000000"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-label text-label-md text-on-surface-variant hover:text-on-surface"
                >
                  نسيت كلمة المرور؟
                </a>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-gutter-xs inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-gradient-to-l from-primary-start to-primary text-on-primary font-label text-label-lg transition-opacity duration-state-change hover:opacity-90 disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  login
                </span>
                <span>{loading ? 'جاري الدخول...' : 'دخول لحسابي'}</span>
              </button>

              <button
                type="button"
                onClick={fillDemoMember}
                className="w-full py-gutter-xs rounded-md bg-surface-container-low border border-outline-variant text-on-surface-variant hover:text-on-surface font-label text-label-md transition-colors"
              >
                تعبئة بيانات عضو تجريبي (خالد عبد الله)
              </button>
            </form>
          ) : (
            <form onSubmit={handleSignup} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">الاسم الكامل</span>
                <div className="relative flex items-center">
                  <span
                    className="material-symbols-outlined absolute right-3 text-on-surface-variant text-title-lg pointer-events-none"
                    aria-hidden="true"
                  >
                    person
                  </span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="محمد أحمد علي"
                    className="w-full pr-10 pl-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface placeholder-on-surface-variant font-body text-body-md focus:outline-none focus:border-primary"
                  />
                </div>
              </label>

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
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    placeholder="chef@example.com"
                    className="w-full pr-10 pl-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface placeholder-on-surface-variant font-body text-body-md focus:outline-none focus:border-primary"
                  />
                </div>
              </label>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">رقم الواتساب</span>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01000000000"
                    className="w-full px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface placeholder-on-surface-variant font-body text-body-md focus:outline-none focus:border-primary"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">المدينة</span>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="القاهرة"
                    className="w-full px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface placeholder-on-surface-variant font-body text-body-md focus:outline-none focus:border-primary"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">كلمة المرور (6 أحرف على الأقل)</span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface placeholder-on-surface-variant font-body text-body-md focus:outline-none focus:border-primary"
                />
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-gutter-xs inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  person_add
                </span>
                <span>{loading ? 'جاري التسجيل...' : 'إنشاء حساب وإرسال التفعيل'}</span>
              </button>
            </form>
          )}

          <div className="pt-gutter-md border-t border-outline-variant flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-md text-on-surface-variant">من فريق الإدارة أو المشرفين؟</span>
            <Link href="/admin/login" className="font-label text-label-md text-primary hover:underline">
              دخول لوحة الإدارة
            </Link>
          </div>
        </div>
      </main>

      <footer className="text-center">
        <p className="font-body text-label-md text-on-surface-variant">
          مطبخ الشيف عبدالرحمن • بوابة المتدربين والشهادات
        </p>
      </footer>
    </div>
  );
}

export default function MemberLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-surface" />}>
      <MemberLoginContent />
    </Suspense>
  );
}
