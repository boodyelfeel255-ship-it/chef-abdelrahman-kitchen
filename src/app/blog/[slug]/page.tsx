import { notFound, redirect } from 'next/navigation';
import { getDb, getSettingsMap, toPlain } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import type { PostRecord } from '@/lib/types';
import Navbar from '@/components/Navbar';
import BlogDetailClient from '@/components/BlogDetailClient';

export const dynamic = 'force-dynamic';

export default async function BlogDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const db = getDb();
  const settings = getSettingsMap();
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/blog/${slug}`)}`);
  }

  const post = toPlain(
    db
      .prepare('SELECT * FROM posts WHERE slug = ? OR id = ?')
      .get(decodedSlug, Number(decodedSlug) || -1) as unknown as PostRecord | undefined
  );

  if (!post) notFound();

  db.prepare('UPDATE posts SET views_count = views_count + 1 WHERE id = ?').run(post.id);
  const liked = user
    ? Boolean(
        db
          .prepare('SELECT id FROM post_likes WHERE post_id = ? AND visitor_key = ?')
          .get(post.id, `user:${user.id}`)
      )
    : false;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        brandName={settings.brand_name || 'مطبخ الشيف عبدالرحمن'}
        brandSubtitle={settings.brand_subtitle || 'أكاديمية الطهي الاحترافي'}
        whatsappNumber={settings.whatsapp_number || '201000000000'}
        user={user}
        activePath="blog"
      />
      <BlogDetailClient initialPost={{ ...post, views_count: post.views_count + 1, liked_by_me: liked }} />
    </div>
  );
}
