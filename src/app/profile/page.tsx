import { redirect } from 'next/navigation';
import { getDb, getSettingsMap, toPlain } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import type { BadgeRecord, BookingRecord, CertificateRecord } from '@/lib/types';
import Navbar from '@/components/Navbar';
import ProfileClient from '@/components/ProfileClient';

export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.role === 'owner' || user.role === 'moderator') redirect('/admin');

  const db = getDb();
  const settings = getSettingsMap();

  const badges = toPlain(
    db.prepare('SELECT * FROM badges WHERE user_id = ? ORDER BY id ASC').all(user.id) as unknown as BadgeRecord[]
  );

  const certificates = toPlain(
    db.prepare('SELECT * FROM certificates WHERE user_id = ? ORDER BY id DESC').all(user.id) as unknown as CertificateRecord[]
  );

  const bookings = toPlain(
    db
      .prepare(
        `SELECT b.*, c.title as course_title, c.type as course_type, c.price as course_price
         FROM bookings b JOIN courses c ON b.course_id = c.id
         WHERE b.user_id = ? ORDER BY b.id DESC`
      )
      .all(user.id) as unknown as BookingRecord[]
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        brandName={settings.brand_name || 'مطبخ الشيف عبدالرحمن'}
        brandSubtitle={settings.brand_subtitle || 'أكاديمية الطهي الاحترافي'}
        whatsappNumber={settings.whatsapp_number || '201000000000'}
        user={user}
        activePath="profile"
      />
      <ProfileClient
        initialUser={user}
        badges={badges}
        certificates={certificates}
        bookings={bookings}
        currency={settings.currency || 'ج.م'}
      />
    </div>
  );
}
