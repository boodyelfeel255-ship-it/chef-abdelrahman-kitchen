import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || (user.role !== 'owner' && user.role !== 'moderator')) {
    return NextResponse.json({ error: 'صلاحية الإدارة مطلوبة.' }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const newStatus = body.status as 'pending' | 'confirmed' | 'cancelled';
  if (!['pending', 'confirmed', 'cancelled'].includes(newStatus)) {
    return NextResponse.json({ error: 'حالة غير صالحة.' }, { status: 400 });
  }

  const db = getDb();
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(Number(id)) as
    | { id: number; course_id: number; status: string }
    | undefined;

  if (!booking) return NextResponse.json({ error: 'الحجز غير موجود.' }, { status: 404 });

  if (booking.status !== 'confirmed' && newStatus === 'confirmed') {
    db.prepare('UPDATE courses SET seats_booked = MIN(seats_total, seats_booked + 1) WHERE id = ?').run(booking.course_id);
  } else if (booking.status === 'confirmed' && newStatus !== 'confirmed') {
    db.prepare('UPDATE courses SET seats_booked = MAX(0, seats_booked - 1) WHERE id = ?').run(booking.course_id);
  }

  db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run(newStatus, Number(id));
  return NextResponse.json({ ok: true, status: newStatus });
}
