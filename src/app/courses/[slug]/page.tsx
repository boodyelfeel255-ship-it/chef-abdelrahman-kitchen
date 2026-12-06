import { notFound, redirect } from 'next/navigation';
import { getDb, getSettingsMap, toPlain } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import type { CourseCurriculumModule, CourseRecord } from '@/lib/types';
import Navbar from '@/components/Navbar';
import CourseDetailClient from '@/components/CourseDetailClient';

export const dynamic = 'force-dynamic';

export default async function CourseDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const db = getDb();
  const settings = getSettingsMap();
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/courses/${slug}`)}`);
  }

  const course = toPlain(
    db
      .prepare('SELECT * FROM courses WHERE slug = ? OR id = ?')
      .get(decodedSlug, Number(decodedSlug) || -1) as unknown as CourseRecord | undefined
  );

  if (!course) notFound();

  let curriculum: CourseCurriculumModule[] = [];
  try {
    curriculum = JSON.parse(course.curriculum_json);
  } catch {
    curriculum = [];
  }

  const isEnrolled = user
    ? Boolean(
        db
          .prepare("SELECT id FROM bookings WHERE course_id = ? AND user_id = ? AND status = 'confirmed'")
          .get(course.id, user.id)
      )
    : false;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        brandName={settings.brand_name || 'مطبخ الشيف عبدالرحمن'}
        brandSubtitle={settings.brand_subtitle || 'أكاديمية الطهي الاحترافي'}
        whatsappNumber={settings.whatsapp_number || '201000000000'}
        user={user}
        activePath="courses"
      />
      <CourseDetailClient
        course={course}
        curriculum={curriculum}
        currency={settings.currency || 'ج.م'}
        user={user}
        isEnrolled={isEnrolled}
        vodafoneCashNumber={settings.vodafone_cash_number || '01206199678'}
        instapayHandle={settings.instapay_handle || 'abdelrahmanelfeel255@instapay'}
      />
    </div>
  );
}
