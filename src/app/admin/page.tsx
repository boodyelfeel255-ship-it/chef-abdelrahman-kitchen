import { redirect } from 'next/navigation';
import { getDb, getSettingsMap, toPlain } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import type { BookingRecord, CourseRecord, PaymentRecord, PostRecord } from '@/lib/types';
import Navbar from '@/components/Navbar';
import AdminDashboardClient from '@/components/AdminDashboardClient';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/admin/login');
  if (user.role !== 'owner' && user.role !== 'moderator') redirect('/profile');

  const db = getDb();
  const settings = getSettingsMap();

  const courses = toPlain(db.prepare('SELECT * FROM courses ORDER BY id DESC').all() as unknown as CourseRecord[]);
  const posts = toPlain(db.prepare('SELECT * FROM posts ORDER BY id DESC').all() as unknown as PostRecord[]);
  const bookings = toPlain(
    db
      .prepare(
        `SELECT b.*, c.title as course_title, c.type as course_type, c.price as course_price
         FROM bookings b JOIN courses c ON b.course_id = c.id
         ORDER BY b.id DESC`
      )
      .all() as unknown as BookingRecord[]
  );
  const payments = toPlain(
    db
      .prepare(
        `SELECT p.*, b.student_name, c.title as course_title
         FROM payments p
         JOIN bookings b ON p.booking_id = b.id
         JOIN courses c ON b.course_id = c.id
         ORDER BY p.id DESC`
      )
      .all() as unknown as PaymentRecord[]
  );
  const members = toPlain(
    db
      .prepare(
        `SELECT id, name, email, phone, city, membership_code, training_hours
         FROM users WHERE role = 'member' ORDER BY id DESC`
      )
      .all() as Array<{
      id: number;
      name: string;
      email: string;
      phone: string;
      city: string;
      membership_code: string;
      training_hours: number;
    }>
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        brandName={settings.brand_name || 'مطبخ الشيف عبدالرحمن'}
        brandSubtitle={settings.brand_subtitle || 'أكاديمية الطهي الاحترافي'}
        whatsappNumber={settings.whatsapp_number || '201000000000'}
        user={user}
        activePath="admin"
      />
      <AdminDashboardClient
        user={user}
        initialCourses={courses}
        initialPosts={posts}
        initialBookings={bookings}
        initialPayments={payments}
        initialMembers={members}
        initialSettings={settings}
      />
    </div>
  );
}
