import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getDb, getSettingsMap, toPlain } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'غير مصرح.' }, { status: 401 });

  const db = getDb();
  const rows =
    user.role === 'owner' || user.role === 'moderator'
      ? db
          .prepare(
            `SELECT p.*, b.student_name, c.title as course_title
             FROM payments p
             JOIN bookings b ON p.booking_id = b.id
             JOIN courses c ON b.course_id = c.id
             ORDER BY p.id DESC`
          )
          .all()
      : db
          .prepare(
            `SELECT p.*, b.student_name, c.title as course_title
             FROM payments p
             JOIN bookings b ON p.booking_id = b.id
             JOIN courses c ON b.course_id = c.id
             WHERE p.user_id = ?
             ORDER BY p.id DESC`
          )
          .all(user.id);

  return NextResponse.json({ payments: toPlain(rows) });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'يرجى تسجيل الدخول لإتمام الدفع.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const bookingId = Number(body.booking_id);
    const method = body.method as 'card' | 'vodafone_cash' | 'instapay' | 'cash_on_arrival';
    const payerPhone = String(body.payer_phone || user.phone || '').trim();
    const rawRef = String(body.transaction_ref || '').trim();

    if (!bookingId || !['card', 'vodafone_cash', 'instapay', 'cash_on_arrival'].includes(method)) {
      return NextResponse.json({ error: 'بيانات الدفع غير مكتملة.' }, { status: 400 });
    }

    const db = getDb();
    const booking = db
      .prepare(
        `SELECT b.*, c.price, c.type as course_type, c.title as course_title
         FROM bookings b JOIN courses c ON b.course_id = c.id
         WHERE b.id = ?`
      )
      .get(bookingId) as
      | {
          id: number;
          course_id: number;
          user_id: number | null;
          price: number;
          course_type: string;
          course_title: string;
          status: string;
        }
      | undefined;

    if (!booking) {
      return NextResponse.json({ error: 'الحجز غير موجود.' }, { status: 404 });
    }

    if (method === 'cash_on_arrival' && booking.course_type !== 'offline') {
      return NextResponse.json({ error: 'الدفع عند الحضور متاح للكورسات الأوفلاين فقط.' }, { status: 400 });
    }

    let status: 'paid' | 'pending_review' = 'pending_review';
    let transactionRef = rawRef;

    if (method === 'card') {
      const cardDigits = String(body.card_number || '').replace(/\D/g, '');
      const expiry = String(body.card_expiry || '').trim();
      const cvv = String(body.card_cvv || '').replace(/\D/g, '');
      if (cardDigits.length < 12 || !expiry || cvv.length < 3) {
        return NextResponse.json({ error: 'يرجى إدخال بيانات البطاقة البنكية بشكل صحيح.' }, { status: 400 });
      }
      status = 'paid';
      transactionRef = `CARD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    } else if (method === 'vodafone_cash' || method === 'instapay') {
      if (!transactionRef) {
        return NextResponse.json({ error: 'يرجى إدخال رقم العملية / المرجع للتحويل.' }, { status: 400 });
      }
    } else {
      transactionRef = `CASH-${bookingId}`;
    }

    const settings = getSettingsMap();
    const currency = settings.currency || 'ج.م';
    const today = new Date().toISOString().slice(0, 10);

    const res = db
      .prepare(
        `INSERT INTO payments (booking_id, user_id, amount, currency, method, status, transaction_ref, payer_phone, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(bookingId, user.id, booking.price, currency, method, status, transactionRef, payerPhone, today);

    if (status === 'paid' && booking.status !== 'confirmed') {
      db.prepare("UPDATE bookings SET status = 'confirmed' WHERE id = ?").run(bookingId);
      db.prepare('UPDATE courses SET seats_booked = MIN(seats_total, seats_booked + 1) WHERE id = ?').run(
        booking.course_id
      );
    }

    return NextResponse.json(
      {
        payment: {
          id: Number(res.lastInsertRowid),
          booking_id: bookingId,
          amount: booking.price,
          currency,
          method,
          status,
          transaction_ref: transactionRef,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Payment error:', err);
    return NextResponse.json({ error: 'حدث خطأ أثناء معالجة الدفع.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || (user.role !== 'owner' && user.role !== 'moderator')) {
    return NextResponse.json({ error: 'صلاحية الإدارة مطلوبة.' }, { status: 403 });
  }

  const body = await req.json();
  const paymentId = Number(body.payment_id);
  const newStatus = body.status as 'paid' | 'pending_review' | 'failed';
  if (!paymentId || !['paid', 'pending_review', 'failed'].includes(newStatus)) {
    return NextResponse.json({ error: 'بيانات غير صالحة.' }, { status: 400 });
  }

  const db = getDb();
  const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId) as
    | { id: number; booking_id: number; status: string }
    | undefined;
  if (!payment) return NextResponse.json({ error: 'عملية الدفع غير موجودة.' }, { status: 404 });

  db.prepare('UPDATE payments SET status = ? WHERE id = ?').run(newStatus, paymentId);

  const booking = db.prepare('SELECT id, course_id, status FROM bookings WHERE id = ?').get(payment.booking_id) as
    | { id: number; course_id: number; status: string }
    | undefined;

  if (booking && newStatus === 'paid' && booking.status !== 'confirmed') {
    db.prepare("UPDATE bookings SET status = 'confirmed' WHERE id = ?").run(booking.id);
    db.prepare('UPDATE courses SET seats_booked = MIN(seats_total, seats_booked + 1) WHERE id = ?').run(
      booking.course_id
    );
  } else if (booking && newStatus === 'failed' && booking.status === 'confirmed') {
    db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(booking.id);
    db.prepare('UPDATE courses SET seats_booked = MAX(0, seats_booked - 1) WHERE id = ?').run(booking.course_id);
  }

  return NextResponse.json({ ok: true, status: newStatus });
}
