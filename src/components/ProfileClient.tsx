'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { SessionUser } from '@/lib/auth';
import type { BadgeRecord, BookingRecord, CertificateRecord } from '@/lib/types';

interface ProfileClientProps {
  initialUser: SessionUser;
  badges: BadgeRecord[];
  certificates: CertificateRecord[];
  bookings: BookingRecord[];
  currency: string;
}

export default function ProfileClient({
  initialUser,
  badges,
  certificates,
  bookings,
  currency,
}: ProfileClientProps) {
  const [user, setUser] = useState(initialUser);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone);
  const [city, setCity] = useState(user.city);
  const [specialty, setSpecialty] = useState(user.specialty);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [activeCert, setActiveCert] = useState<CertificateRecord | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, city, specialty }),
      });
      const data = await res.json();
      if (res.ok) {
        setUser(data.user);
        setEditing(false);
        showToast('تم حفظ البيانات الشخصية بنجاح.');
      }
    } finally {
      setSaving(false);
    }
  }

  async function copyVerifyLink(serial: string) {
    const url = `${window.location.origin}/verify/${serial}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`تم نسخ رابط التحقق للشهادة ${serial}`);
    } catch {
      showToast(`رابط التحقق: /verify/${serial}`);
    }
  }

  const earnedCount = badges.filter((b) => b.status === 'earned').length;

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md sm:px-gutter-xl py-gutter-xl pb-24 flex flex-col gap-section">
      {/* Section 1: Personal Information */}
      <section id="personal-info" className="flex flex-col gap-gutter-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-md sm:text-headline-lg text-on-surface">
              المعلومات الشخصية
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              بيانات العضوية المسجلة والتي تظهر في شهادات الطهي المعتمدة.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEditing(!editing)}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-md bg-gradient-to-l from-primary-start to-primary text-on-primary font-label text-label-lg hover:opacity-90 transition-opacity self-start sm:self-auto"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {editing ? 'close' : 'edit'}
            </span>
            <span>{editing ? 'إلغاء التعديل' : 'تعديل البيانات'}</span>
          </button>
        </div>

        {editing && (
          <form
            onSubmit={saveProfile}
            className="p-gutter-lg rounded-xl bg-surface-container border border-primary grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-end"
          >
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">الاسم الكامل</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">رقم الجوال</span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">المدينة</span>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
              />
            </label>
            <div className="flex gap-gutter-sm">
              <label className="flex-1 flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">المسار / التخصص</span>
                <input
                  type="text"
                  required
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
                />
              </label>
              <button
                type="submit"
                disabled={saving}
                className="px-gutter-lg py-gutter-sm rounded-md bg-secondary text-on-secondary font-label text-label-lg self-end hover:opacity-90"
              >
                {saving ? '...' : 'حفظ'}
              </button>
            </div>
          </form>
        )}

        {/* Bento Grid for Personal Info */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          <div className="lg:col-span-4 p-gutter-lg rounded-xl bg-surface-container border border-outline-variant flex flex-col justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-md">
              <div className="w-16 h-16 rounded-xl bg-gradient-to-l from-primary-start to-primary text-on-primary flex items-center justify-center font-headline text-headline-md shrink-0">
                {user.name.slice(0, 1)}
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-title-lg text-on-surface">{user.name}</h2>
                <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-md self-start">
                  عضو نشط • {user.specialty}
                </span>
              </div>
            </div>
            <div className="pt-gutter-md border-t border-outline-variant flex items-center justify-between">
              <span className="font-body text-body-md text-on-surface-variant">رقم العضوية</span>
              <span className="font-label text-label-lg text-on-surface tabular-nums">{user.membership_code}</span>
            </div>
          </div>

          <div className="lg:col-span-8 p-gutter-lg rounded-xl bg-surface-container border border-outline-variant grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant">البريد الإلكتروني</span>
              <span className="font-body text-body-lg text-on-surface break-all">{user.email}</span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant">رقم الجوال</span>
              <span className="font-body text-body-lg text-on-surface tabular-nums" dir="ltr">
                {user.phone}
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant">المدينة</span>
              <span className="font-body text-body-lg text-on-surface">{user.city}</span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant">مسار الطهي</span>
              <span className="font-body text-body-lg text-on-surface">{user.specialty}</span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant">تاريخ الانضمام</span>
              <span className="font-body text-body-lg text-on-surface tabular-nums">{user.joined_at}</span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant">الساعات التدريبية</span>
              <span className="font-body text-body-lg text-secondary tabular-nums">
                {user.training_hours} ساعة مكتملة
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Badges Section */}
      <section id="badges" className="flex flex-col gap-gutter-lg pt-gutter-lg border-t border-outline-variant">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md sm:text-headline-lg text-on-surface">
              قسم البادج والشارات
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              شارات الإنجاز التي حصلت عليها بناءً على تفاعلك وإتمام أطباقك وورش الطهي.
            </p>
          </div>
          <span className="px-gutter-md py-gutter-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-lg tabular-nums">
            {earnedCount} شارات مكتسبة
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
          {badges.map((badge) => {
            const isEarned = badge.status === 'earned';
            const toneClasses =
              badge.tone === 'secondary'
                ? 'bg-secondary-container text-on-secondary-container'
                : badge.tone === 'tertiary'
                  ? 'bg-tertiary-container text-on-tertiary-container'
                  : 'bg-primary-container text-on-primary-container';
            return (
              <article
                key={badge.id}
                className={`h-full p-gutter-lg rounded-lg border border-outline-variant flex flex-col justify-between gap-gutter-md ${
                  isEarned ? 'bg-surface-container' : 'bg-surface-container-low'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                      isEarned ? toneClasses : 'bg-surface-container-high text-on-surface-variant'
                    }`}
                  >
                    <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                      {badge.icon}
                    </span>
                  </div>
                  <span
                    className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-md ${
                      isEarned
                        ? 'bg-secondary-container text-on-secondary-container'
                        : 'bg-surface-container-high text-on-surface-variant'
                    }`}
                  >
                    {isEarned ? 'مكتسبة' : 'قيد التقدم'}
                  </span>
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <h3 className="font-headline text-title-md text-on-surface">{badge.title}</h3>
                  <p className="font-body text-body-md text-on-surface-variant">{badge.description}</p>
                </div>
                <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                  {badge.progress_text}
                </span>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 3: Certificates Section */}
      <section id="certificates" className="flex flex-col gap-gutter-lg pt-gutter-lg border-t border-outline-variant">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md sm:text-headline-lg text-on-surface">
              قسم الشهادات المعتمدة
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              شهادات إتمام دورات الطهي الخاصة بك مع أرقام التحقق التسلسلية.
            </p>
          </div>
          <span className="px-gutter-md py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-lg tabular-nums">
            {certificates.length} شهادات صادرة
          </span>
        </div>

        {certificates.length === 0 ? (
          <div className="p-gutter-lg rounded-xl bg-surface-container border border-outline-variant text-on-surface-variant">
            لم تصدر لك شهادات بعد. أكمل إحدى الدورات التدريبية لإصدار شهادتك المعتمدة.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
            {certificates.map((cert) => (
              <article
                key={cert.id}
                className="h-full p-gutter-lg rounded-xl bg-surface-container border border-outline-variant flex flex-col justify-between gap-gutter-lg"
              >
                <div className="flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-md">
                      {cert.course_type_label}
                    </span>
                    <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                      رقم: {cert.serial_number}
                    </span>
                  </div>
                  <h3 className="font-headline text-title-lg text-on-surface">شهادة إتمام: {cert.course_title}</h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    صادرة بتاريخ {cert.issued_at} {cert.grade_text}.
                  </p>
                </div>
                <footer className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-md border-t border-outline-variant">
                  <button
                    type="button"
                    onClick={() => setActiveCert(cert)}
                    className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90 transition-opacity"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      verified
                    </span>
                    عرض الشهادة
                  </button>
                  <button
                    type="button"
                    onClick={() => copyVerifyLink(cert.serial_number)}
                    className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-surface-container-high border border-outline text-on-surface font-label text-label-md hover:bg-surface-container transition-colors"
                  >
                    نسخ رابط التحقق
                  </button>
                </footer>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Section 4: My Bookings */}
      <section className="flex flex-col gap-gutter-lg pt-gutter-lg border-t border-outline-variant">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-headline-md text-on-surface">حجوزات الدورات</h2>
          <Link href="/#courses" className="font-label text-label-lg text-primary hover:underline">
            تصفح المزيد من الكورسات
          </Link>
        </div>

        {bookings.length === 0 ? (
          <div className="p-gutter-lg rounded-xl bg-surface-container border border-outline-variant text-on-surface-variant">
            لا توجد حجوزات مسجلة حالياً.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="p-gutter-lg rounded-lg bg-surface-container border border-outline-variant flex items-center justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-gutter-xs">
                  <h3 className="font-headline text-title-md text-on-surface">{b.course_title}</h3>
                  <span className="font-body text-body-md text-on-surface-variant tabular-nums">
                    طلب #{b.id} • {b.created_at} • {(b.course_price ?? 0).toLocaleString('ar-EG')} {currency}
                  </span>
                </div>
                <span
                  className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-md shrink-0 ${
                    b.status === 'confirmed'
                      ? 'bg-secondary-container text-on-secondary-container'
                      : b.status === 'cancelled'
                        ? 'bg-error/20 text-error'
                        : 'bg-tertiary-container text-on-tertiary-container'
                  }`}
                >
                  {b.status === 'confirmed' ? 'مؤكد' : b.status === 'cancelled' ? 'ملغي' : 'قيد المراجعة'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Certificate Modal */}
      {activeCert && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-gutter-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl p-gutter-xl rounded-xl bg-surface-container border-2 border-tertiary/60 flex flex-col gap-gutter-lg text-center relative">
            <button
              type="button"
              onClick={() => setActiveCert(null)}
              aria-label="إغلاق"
              className="absolute top-4 left-4 text-on-surface-variant hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                close
              </span>
            </button>
            <div className="w-16 h-16 mx-auto rounded-full bg-tertiary-container text-on-tertiary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-display-lg-mobile" aria-hidden="true">
                workspace_premium
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-tertiary">مطبخ الشيف عبدالرحمن • شهادة إتمام معتمدة</span>
              <h3 className="font-headline text-headline-md text-on-surface">تشهد الأكاديمية بأن المتدرب</h3>
              <p className="font-display text-headline-lg text-primary">{user.name}</p>
            </div>
            <p className="font-body text-body-lg text-on-surface-variant">
              قد أتم بنجاح متطلبات الدورة التدريبية:{' '}
              <strong className="text-on-surface">{activeCert.course_title}</strong> ({activeCert.course_type_label})
              ، وذلك {activeCert.grade_text}.
            </p>
            <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-md border-t border-outline-variant text-label-md text-on-surface-variant">
              <span>تاريخ الإصدار: {activeCert.issued_at}</span>
              <span className="tabular-nums">الرقم التسلسلي: {activeCert.serial_number}</span>
              <Link href={`/verify/${activeCert.serial_number}`} className="text-secondary hover:underline">
                صفحة التحقق الرسمية
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className="fixed bottom-20 md:bottom-6 right-6 z-50 max-w-sm p-gutter-md rounded-lg bg-surface-container border border-secondary text-on-surface flex items-center gap-gutter-sm"
          role="status"
        >
          <span className="material-symbols-outlined text-secondary text-title-lg" aria-hidden="true">
            check_circle
          </span>
          <span className="font-body text-body-md">{toast}</span>
        </div>
      )}
    </main>
  );
}
