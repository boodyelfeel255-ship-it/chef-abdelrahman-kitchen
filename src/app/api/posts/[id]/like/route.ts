import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getOrCreateVisitorKey } from '@/lib/auth';

export async function POST(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const postId = Number(id);
  const db = getDb();
  const post = db.prepare('SELECT id, likes_count FROM posts WHERE id = ?').get(postId) as
    | { id: number; likes_count: number }
    | undefined;
  if (!post) return NextResponse.json({ error: 'المقال غير موجود.' }, { status: 404 });

  const visitorKey = await getOrCreateVisitorKey();
  const existing = db
    .prepare('SELECT id FROM post_likes WHERE post_id = ? AND visitor_key = ?')
    .get(postId, visitorKey) as { id: number } | undefined;

  let liked = false;
  if (existing) {
    db.prepare('DELETE FROM post_likes WHERE id = ?').run(existing.id);
    db.prepare('UPDATE posts SET likes_count = MAX(0, likes_count - 1) WHERE id = ?').run(postId);
    liked = false;
  } else {
    db.prepare('INSERT INTO post_likes (post_id, visitor_key) VALUES (?, ?)').run(postId, visitorKey);
    db.prepare('UPDATE posts SET likes_count = likes_count + 1 WHERE id = ?').run(postId);
    liked = true;
  }

  const updated = db.prepare('SELECT likes_count FROM posts WHERE id = ?').get(postId) as { likes_count: number };
  return NextResponse.json({ liked, likes_count: updated.likes_count });
}
