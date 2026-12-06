import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || (user.role !== 'owner' && user.role !== 'moderator')) {
    return NextResponse.json({ error: 'صلاحية الإدارة مطلوبة.' }, { status: 403 });
  }
  const { id } = await context.params;
  const db = getDb();
  db.prepare('DELETE FROM posts WHERE id = ?').run(Number(id));
  return NextResponse.json({ ok: true });
}
