import { NextResponse } from 'next/server';
import { getDb, getSettingsMap } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'غير مصرح.' }, { status: 401 });
  const db = getDb();

  const rows =
    user.role === 'owner' || user.role === 'moderator'
      ? db
          .prepare(
            `SELECT b.*, c.title as course_title, c.type as course_type, c.price as course_price
             FROM bookings b JOIN courses c ON b.course_id = c.id
             ORDER BY b.id DESC`
          )
          .all()
      : db
          .prepare(
            `SELECT b.*, c.title as course_title, c.type as course_type, c.price as course_price
             FROM bookings b JOIN courses c ON b.course_id = c.id
             WHERE b.user_id = ?
             ORDER BY b.id DESC`
          )
          .all(user.id);

  return NextResponse.json({ bookings: rows });
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    const body = await req.json();
    const courseId = Number(body.course_id);
    const studentName = String(body.student_name || user?.name || '').trim();
    const phone = String(body.phone || user?.phone || '').trim();
    const email = String(body.email || user?.email || '').trim();
    const notes = String(body.notes || '').trim();

    if (!courseId || !studentName || !phone) {
      return NextResponse.json({ error: 'يرجى إدخال الاسم ورقم الجوال لاختيار الدورة.' }, { status: 400 });
    }

    const db = getDb();
    const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId) as
      | { id: number; title: string; type: string; price: number; seats_total: number; seats_booked: number }
      | undefined;

    if (!course) {
      return NextResponse.json({ error: 'الدورة غير موجودة.' }, { status: 404 });
    }

    const today = new Date().toISOString().slice(0, 10);
    const res = db
      .prepare(
        `INSERT INTO bookings (course_id, user_id, student_name, phone, email, notes, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`
      )
      .run(courseId, user?.id ?? null, studentName, phone, email, notes, today);

    const settings = getSettingsMap();
    const whatsapp = settings.whatsapp_number || '201000000000';
    const currency = settings.currency || 'ج.م';
    const msg = encodeURIComponent(
      `أهلاً مطبخ الشيف عبدالرحمن، أرغب في تأكيد حجز دورة "${course.title}" (${course.price} ${currency}).\nالاسم: ${studentName}\nالهاتف: ${phone}\nرقم الطلب: #${res.lastInsertRowid}`
    );

    return NextResponse.json(
      {
        booking_id: Number(res.lastInsertRowid),
        whatsapp_url: `https://wa.me/${whatsapp}?text=${msg}`,
        course_title: course.title,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Create booking error:', err);
    return NextResponse.json({ error: 'تعذر تسجيل الحجز.' }, { status: 500 });
  }
}
