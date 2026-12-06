import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser, getOrCreateVisitorKey } from '@/lib/auth';
import { slugifyArabicOrLatin } from '@/lib/types';

export async function GET() {
  const db = getDb();
  const visitorKey = await getOrCreateVisitorKey();
  const posts = db.prepare('SELECT * FROM posts ORDER BY id DESC').all() as Array<Record<string, unknown>>;
  const likedRows = db.prepare('SELECT post_id FROM post_likes WHERE visitor_key = ?').all(visitorKey) as {
    post_id: number;
  }[];
  const likedSet = new Set(likedRows.map((r) => r.post_id));

  return NextResponse.json({
    posts: posts.map((p) => ({ ...p, liked_by_me: likedSet.has(Number(p.id)) })),
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || (user.role !== 'owner' && user.role !== 'moderator')) {
    return NextResponse.json({ error: 'النشر متاح للمالك والمشرفين فقط.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const title = String(body.title || '').trim();
    const category = String(body.category || 'نصائح المطبخ').trim();
    const content = String(body.content || '').trim();
    const excerpt = String(body.excerpt || content.slice(0, 150)).trim();
    const image_url = String(body.image_url || '/images/hero-kitchen.jpg').trim();

    if (!title || !content) {
      return NextResponse.json({ error: 'يرجى كتابة عنوان المقال والمحتوى.' }, { status: 400 });
    }

    const slug = slugifyArabicOrLatin(title);
    const db = getDb();
    const res = db
      .prepare(
        `INSERT INTO posts (slug, title, category, excerpt, content, image_url, author_id, author_name, author_role, likes_count, views_count, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, 'الآن')`
      )
      .run(slug, title, category, excerpt, content, image_url, user.id, user.name, user.role);

    const created = db.prepare('SELECT * FROM posts WHERE id = ?').get(Number(res.lastInsertRowid));
    return NextResponse.json({ post: created }, { status: 201 });
  } catch (err) {
    console.error('Create post error:', err);
    return NextResponse.json({ error: 'تعذر نشر المقال.' }, { status: 500 });
  }
}
