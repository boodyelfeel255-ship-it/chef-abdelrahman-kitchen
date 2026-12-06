'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { CourseRecord } from '@/lib/types';
import type { SessionUser } from '@/lib/auth';

interface BookingModalProps {
  course: CourseRecord | null;
  currency: string;
  user: SessionUser | null;
  vodafoneCashNumber?: string;
  instapayHandle?: string;
  onClose: () => void;
}

export default function BookingModal({
  course,
  currency,
  user,
  vodafoneCashNumber = '01206199678',
  instapayHandle = 'abdelrahmanelfeel255@instapay',
  onClose,
}: BookingModalProps) {
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Step 1 -> Step 2 (Payment) -> Step 3 (Done)
  const [booking, setBooking] = useState<{ booking_id: number; whatsapp_url: string } | null>(null);
  const [method, setMethod] = useState<'card' | 'vodafone_cash' | 'instapay' | 'cash_on_arrival'>('card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [payerPhone, setPayerPhone] = useState(user?.phone ?? '');
  const [txRef, setTxRef] = useState('');
  const [paymentDone, setPaymentDone] = useState<{
    status: string;
    transaction_ref: string;
    amount: number;
    currency: string;
    method: string;
  } | null>(null);

  if (!course) return null;

  async function handleBookingSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!course) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          course_id: course.id,
          student_name: name,
          phone,
          email,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'حدث خطأ أثناء تسجيل الحجز.');
      } else {
        setBooking(data);
      }
    } catch {
      setError('تعذر الاتصال بالخادم.');
    } finally {
      setLoading(false);
    }
  }

  async function handlePaymentSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!booking) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          booking_id: booking.booking_id,
          method,
          card_number: cardNumber,
          card_expiry: cardExpiry,
          card_cvv: cardCvv,
          payer_phone: payerPhone,
          transaction_ref: txRef,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'تعذر إتمام الدفع.');
      } else {
        setPaymentDone(data.payment);
      }
    } catch {
      setError('تعذر الاتصال بالخادم.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-gutter-md overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-xl bg-surface-container border border-outline p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg my-auto">
        <div className="flex items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span
              className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full font-label text-label-md self-start ${course.type === 'online'
                ? 'bg-secondary-container text-on-secondary-container'
                : 'bg-tertiary-container text-on-tertiary-container'
                }`}
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                {course.type === 'online' ? 'videocam' : 'location_on'}
              </span>
              {course.type === 'online' ? 'أونلاين' : `أوفلاين • ${course.location}`}
            </span>
            <h2 className="font-headline text-title-lg text-on-surface">{course.title}</h2>
            <p className="font-label text-label-lg text-secondary tabular-nums">
              رسوم الدورة: {course.price.toLocaleString('ar-EG')} {currency}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-gutter-xs rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {error && (
          <div className="p-gutter-sm rounded-md bg-error/15 border border-error text-error font-body text-body-md">
            {error}
          </div>
        )}

        {paymentDone ? (
          <div className="flex flex-col gap-gutter-md p-gutter-lg rounded-lg bg-secondary-container/40 border border-secondary">
            <div className="flex items-center gap-gutter-sm text-on-secondary-container">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                {paymentDone.status === 'paid' ? 'verified' : 'schedule'}
              </span>
              <h3 className="font-headline text-title-md">
                {paymentDone.status === 'paid'
                  ? 'تم الدفع وتأكيد حجزك بنجاح!'
                  : 'تم استلام طلب الدفع وجاري المراجعة'}
              </h3>
            </div>
            <div className="text-body-md text-on-surface-variant flex flex-col gap-gutter-xs">
              <span>رقم الحجز: #{booking?.booking_id}</span>
              <span className="tabular-nums">مرجع العملية: {paymentDone.transaction_ref}</span>
              <span className="tabular-nums">
                المبلغ: {paymentDone.amount.toLocaleString('ar-EG')} {paymentDone.currency}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <Link
                href="/profile"
                onClick={onClose}
                className="flex-1 inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-md rounded-md bg-gradient-to-l from-primary-start to-primary text-on-primary font-label text-label-lg hover:opacity-90"
              >
                <span>متابعة في حسابي</span>
              </Link>
              {booking && (
                <a
                  href={booking.whatsapp_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-md rounded-md bg-whatsapp text-on-whatsapp font-label text-label-lg hover:opacity-90"
                >
                  <span>واتساب</span>
                </a>
              )}
            </div>
          </div>
        ) : booking ? (
          <form onSubmit={handlePaymentSubmit} className="flex flex-col gap-gutter-md">
            <div className="p-gutter-sm rounded-md bg-surface-container-low border border-outline-variant text-label-md text-on-surface-variant">
              الخطوة 2 من 2: اختر وسيلة الدفع لإتمام الحجز رقم #{booking.booking_id}
            </div>

            <div className="grid grid-cols-2 gap-gutter-xs">
              {[
                { id: 'card' as const, label: 'بطاقة بنكية', icon: 'credit_card' },
                { id: 'vodafone_cash' as const, label: 'فودافون كاش', icon: 'smartphone' },
                { id: 'instapay' as const, label: 'انستاباي', icon: 'account_balance' },
                ...(course.type === 'offline'
                  ? [{ id: 'cash_on_arrival' as const, label: 'دفع بالمقر', icon: 'payments' }]
                  : []),
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  className={`flex items-center justify-center gap-gutter-xs py-gutter-sm px-gutter-sm rounded-md border font-label text-label-md transition-colors ${method === m.id
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface-container-low text-on-surface-variant border-outline hover:text-on-surface'
                    }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {m.icon}
                  </span>
                  <span>{m.label}</span>
                </button>
              ))}
            </div>

            {method === 'card' && (
              <div className="flex flex-col gap-gutter-sm">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">رقم البطاقة (Visa / Mastercard)</span>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    placeholder="4242 4242 4242 4242"
                    className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
                  />
                </label>
                <div className="grid grid-cols-2 gap-gutter-sm">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface">تاريخ الانتهاء</span>
                    <input
                      type="text"
                      required
                      dir="ltr"
                      maxLength={5}
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      placeholder="12/28"
                      className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface">CVV</span>
                    <input
                      type="password"
                      required
                      dir="ltr"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      placeholder="123"
                      className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
                    />
                  </label>
                </div>
              </div>
            )}

            {method === 'vodafone_cash' && (
              <div className="flex flex-col gap-gutter-sm p-gutter-md rounded-lg bg-surface-container-low border border-outline-variant">
                <p className="font-body text-body-md text-on-surface-variant">
                  حوّل مبلغ <strong className="text-on-surface">{course.price.toLocaleString('ar-EG')} {currency}</strong> إلى رقم فودافون كاش:{' '}
                  <strong className="text-secondary tabular-nums" dir="ltr">{vodafoneCashNumber}</strong>
                </p>
                <input
                  type="tel"
                  required
                  value={payerPhone}
                  onChange={(e) => setPayerPhone(e.target.value)}
                  placeholder="الرقم المحوّل منه"
                  className="px-gutter-md py-gutter-sm rounded-md bg-surface-container border border-outline text-on-surface font-body text-body-md"
                />
                <input
                  type="text"
                  required
                  value={txRef}
                  onChange={(e) => setTxRef(e.target.value)}
                  placeholder="رقم مرجع التحويل"
                  className="px-gutter-md py-gutter-sm rounded-md bg-surface-container border border-outline text-on-surface font-body text-body-md"
                />
              </div>
            )}

            {method === 'instapay' && (
              <div className="flex flex-col gap-gutter-sm p-gutter-md rounded-lg bg-surface-container-low border border-outline-variant">
                <p className="font-body text-body-md text-on-surface-variant">
                  حوّل عبر انستاباي إلى الحساب:{' '}
                  <strong className="text-secondary" dir="ltr">{instapayHandle}</strong>
                </p>
                <input
                  type="text"
                  required
                  value={txRef}
                  onChange={(e) => setTxRef(e.target.value)}
                  placeholder="رقم مرجع عملية انستاباي"
                  className="px-gutter-md py-gutter-sm rounded-md bg-surface-container border border-outline text-on-surface font-body text-body-md"
                />
              </div>
            )}

            {method === 'cash_on_arrival' && (
              <div className="p-gutter-md rounded-lg bg-tertiary-container/40 border border-tertiary text-on-surface-variant font-body text-body-md">
                سيتم حجز مقعدك مبدئياً وتأكيده عند سداد الرسوم في مقر المطبخ: {course.location}.
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                payments
              </span>
              <span>
                {loading
                  ? 'جاري تأكيد الدفع...'
                  : method === 'card'
                    ? `ادفع ${course.price.toLocaleString('ar-EG')} ${currency} الآن`
                    : 'إرسال بيانات الدفع وتأكيد الحجز'}
              </span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleBookingSubmit} className="flex flex-col gap-gutter-md">
            <div className="p-gutter-sm rounded-md bg-surface-container-low border border-outline-variant text-label-md text-on-surface-variant">
              الخطوة 1 من 2: تأكيد بيانات المتدرب
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">الاسم الكامل</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: أحمد محمود"
                className="w-full px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface placeholder-on-surface-variant font-body text-body-md focus:outline-none focus:border-primary"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">رقم الهاتف / واتساب</span>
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
                <span className="font-label text-label-md text-on-surface">البريد الإلكتروني</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface placeholder-on-surface-variant font-body text-body-md focus:outline-none focus:border-primary"
                />
              </label>
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">ملاحظات إضافية (اختياري)</span>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="مثال: أفضّل مجموعة المساء"
                className="w-full px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface placeholder-on-surface-variant font-body text-body-md focus:outline-none focus:border-primary"
              />
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-gradient-to-l from-primary-start to-primary text-on-primary font-label text-label-lg hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_back
              </span>
              <span>{loading ? 'جاري تسجيل الحجز...' : 'المتابعة إلى الدفع'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
