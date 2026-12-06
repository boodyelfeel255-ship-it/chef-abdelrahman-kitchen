import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const db = getDb();
  const course = db.prepare('SELECT * FROM courses WHERE id = ? OR slug = ?').get(id, id);
  if (!course) return NextResponse.json({ error: 'الدورة غير موجودة.' }, { status: 404 });
  return NextResponse.json({ course });
}

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || (user.role !== 'owner' && user.role !== 'moderator')) {
    return NextResponse.json({ error: 'صلاحية الإدارة مطلوبة.' }, { status: 403 });
  }

  const { id } = await context.params;
  const db = getDb();
  const existing = db.prepare('SELECT * FROM courses WHERE id = ?').get(Number(id)) as Record<string, unknown> | undefined;
  if (!existing) return NextResponse.json({ error: 'الدورة غير موجودة.' }, { status: 404 });

  const body = await req.json();
  const title = String(body.title ?? existing.title).trim();
  const type = body.type === 'offline' || body.type === 'online' ? body.type : String(existing.type);
  const location = type === 'offline' ? String(body.location ?? existing.location).trim() : '';
  const duration = String(body.duration ?? existing.duration).trim();
  const price = Number(body.price ?? existing.price);
  const short_desc = String(body.short_desc ?? existing.short_desc).trim();
  const seats_total = Number(body.seats_total ?? existing.seats_total);

  db.prepare(
    'UPDATE courses SET title = ?, type = ?, location = ?, duration = ?, price = ?, short_desc = ?, seats_total = ? WHERE id = ?'
  ).run(title, type, location, duration, price, short_desc, seats_total, Number(id));

  const updated = db.prepare('SELECT * FROM courses WHERE id = ?').get(Number(id));
  return NextResponse.json({ course: updated });
}

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || (user.role !== 'owner' && user.role !== 'moderator')) {
    return NextResponse.json({ error: 'صلاحية الإدارة مطلوبة.' }, { status: 403 });
  }

  const { id } = await context.params;
  const db = getDb();
  db.prepare('DELETE FROM courses WHERE id = ?').run(Number(id));
  return NextResponse.json({ ok: true });
}
