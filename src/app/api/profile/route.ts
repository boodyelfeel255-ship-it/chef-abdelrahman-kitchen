import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'غير مصرح.' }, { status: 401 });
  const db = getDb();
  const badges = db.prepare('SELECT * FROM badges WHERE user_id = ? ORDER BY id ASC').all(user.id);
  const certificates = db.prepare('SELECT * FROM certificates WHERE user_id = ? ORDER BY id DESC').all(user.id);
  const bookings = db
    .prepare(
      `SELECT b.*, c.title as course_title, c.type as course_type, c.price as course_price
       FROM bookings b JOIN courses c ON b.course_id = c.id
       WHERE b.user_id = ? ORDER BY b.id DESC`
    )
    .all(user.id);

  return NextResponse.json({ user, badges, certificates, bookings });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'غير مصرح.' }, { status: 401 });
  try {
    const body = await req.json();
    const name = String(body.name || user.name).trim();
    const phone = String(body.phone || user.phone).trim();
    const city = String(body.city || user.city).trim();
    const specialty = String(body.specialty || user.specialty).trim();

    const db = getDb();
    db.prepare('UPDATE users SET name = ?, phone = ?, city = ?, specialty = ? WHERE id = ?').run(
      name,
      phone,
      city,
      specialty,
      user.id
    );

    return NextResponse.json({
      user: { ...user, name, phone, city, specialty },
    });
  } catch (err) {
    console.error('Profile update error:', err);
    return NextResponse.json({ error: 'تعذر تحديث البيانات.' }, { status: 500 });
  }
}
