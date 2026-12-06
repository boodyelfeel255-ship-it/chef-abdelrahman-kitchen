import Link from 'next/link';
import { getDb, getSettingsMap, toPlain } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import type { CourseRecord, PostRecord } from '@/lib/types';
import Navbar from '@/components/Navbar';
import HomeClient from '@/components/HomeClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const db = getDb();
  const settings = getSettingsMap();
  const user = await getCurrentUser();

  const courses = user
    ? toPlain(
        db.prepare('SELECT * FROM courses WHERE is_published = 1 ORDER BY id ASC').all() as unknown as CourseRecord[]
      )
    : [];

  const postsRaw = toPlain(
    db.prepare('SELECT * FROM posts ORDER BY id DESC').all() as unknown as PostRecord[]
  );
  const visitorKey = user ? `user:${user.id}` : '';
  const likedIds = visitorKey
    ? new Set(
        (
          db.prepare('SELECT post_id FROM post_likes WHERE visitor_key = ?').all(visitorKey) as {
            post_id: number;
          }[]
        ).map((r) => r.post_id)
      )
    : new Set<number>();

  const posts = postsRaw.map((p) => ({ ...p, liked_by_me: likedIds.has(p.id) }));

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        brandName={settings.brand_name || 'مطبخ الشيف عبدالرحمن'}
        brandSubtitle={settings.brand_subtitle || 'أكاديمية الطهي الاحترافي'}
        whatsappNumber={settings.whatsapp_number || '201000000000'}
        user={user}
        activePath="home"
      />

      <HomeClient courses={courses} initialPosts={posts} settings={settings} user={user} />

      <footer className="border-t border-outline-variant bg-surface-container-low pb-20 md:pb-0">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl py-gutter-xl flex flex-col sm:flex-row items-center justify-between gap-gutter-md">
          <p className="font-body text-body-md text-on-surface-variant">
            © 2026 {settings.brand_name || 'مطبخ الشيف عبدالرحمن'}. جميع الحقوق محفوظة.
          </p>
          <div className="flex items-center gap-gutter-lg">
            <Link href="/#courses" className="font-label text-label-md text-on-surface-variant hover:text-on-surface">
              الكورسات
            </Link>
            <Link href="/#feed" className="font-label text-label-md text-on-surface-variant hover:text-on-surface">
              المدونة
            </Link>
            <Link href="/login" className="font-label text-label-md text-on-surface-variant hover:text-on-surface">
              دخول الأعضاء
            </Link>
            <Link href="/admin/login" className="font-label text-label-md text-on-surface-variant hover:text-on-surface">
              دخول الإدارة
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
