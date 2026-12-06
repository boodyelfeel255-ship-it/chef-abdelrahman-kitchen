'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { SessionUser } from '@/lib/auth';
import type { BookingRecord, CourseRecord, PaymentRecord, PostRecord } from '@/lib/types';

interface MemberRow {
  id: number;
  name: string;
  email: string;
  phone: string;
  city: string;
  membership_code: string;
  training_hours: number;
}

interface AdminDashboardClientProps {
  user: SessionUser;
  initialCourses: CourseRecord[];
  initialPosts: PostRecord[];
  initialBookings: BookingRecord[];
  initialPayments: PaymentRecord[];
  initialMembers: MemberRow[];
  initialSettings: Record<string, string>;
}

export default function AdminDashboardClient({
  user,
  initialCourses,
  initialPosts,
  initialBookings,
  initialPayments,
  initialMembers,
  initialSettings,
}: AdminDashboardClientProps) {
  const [tab, setTab] = useState<'courses' | 'posts' | 'bookings' | 'payments' | 'awards' | 'settings'>('courses');
  const [courses, setCourses] = useState(initialCourses);
  const [posts, setPosts] = useState(initialPosts);
  const [bookings, setBookings] = useState(initialBookings);
  const [payments, setPayments] = useState(initialPayments);
  const [settings, setSettings] = useState(initialSettings);
  const [toast, setToast] = useState('');

  // Course creation state
  const [cTitle, setCTitle] = useState('');
  const [cType, setCType] = useState<'online' | 'offline'>('online');
  const [cLocation, setCLocation] = useState('القاهرة — استوديو المعادي');
  const [cDuration, setCDuration] = useState('4 أسابيع');
  const [cPrice, setCPrice] = useState('1500');
  const [cSeats, setCSeats] = useState('15');
  const [cImage, setCImage] = useState('/images/course-oriental.jpg');
  const [cDesc, setCDesc] = useState('');

  // Blog post state
  const [pTitle, setPTitle] = useState('');
  const [pCategory, setPCategory] = useState('وصفات الشيف');
  const [pImage, setPImage] = useState('/images/hero-kitchen.jpg');
  const [pContent, setPContent] = useState('');

  // Awards state
  const [selectedMemberId, setSelectedMemberId] = useState<string>(
    initialMembers[0] ? String(initialMembers[0].id) : ''
  );
  const [awardMode, setAwardMode] = useState<'badge' | 'certificate'>('badge');
  const [badgeTitle, setBadgeTitle] = useState('');
  const [badgeDesc, setBadgeDesc] = useState('');
  const [certCourseTitle, setCertCourseTitle] = useState(initialCourses[0]?.title || '');
  const [certGrade, setCertGrade] = useState('بتقدير امتياز (96%)');
  const [certHours, setCertHours] = useState('24');

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  }

  async function handleCreateCourse(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/courses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: cTitle,
        type: cType,
        location: cLocation,
        duration: cDuration,
        price: Number(cPrice),
        seats_total: Number(cSeats),
        image_url: cImage,
        short_desc: cDesc,
        full_desc: cDesc,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setCourses([data.course, ...courses]);
      setCTitle('');
      setCDesc('');
      showToast('تمت إضافة الدورة بنجاح!');
    } else {
      showToast(data.error || 'تعذر إضافة الدورة.');
    }
  }

  async function handleDeleteCourse(id: number) {
    const res = await fetch(`/api/courses/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setCourses(courses.filter((c) => c.id !== id));
      showToast('تم حذف الدورة.');
    }
  }

  async function handleCreatePost(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: pTitle,
        category: pCategory,
        image_url: pImage,
        content: pContent,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setPosts([data.post, ...posts]);
      setPTitle('');
      setPContent('');
      showToast('تم نشر المقال في المدونة بنجاح!');
    } else {
      showToast(data.error || 'تعذر نشر المقال.');
    }
  }

  async function handleDeletePost(id: number) {
    const res = await fetch(`/api/posts/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setPosts(posts.filter((p) => p.id !== id));
      showToast('تم حذف المقال.');
    }
  }

  async function handleBookingStatus(id: number, status: 'pending' | 'confirmed' | 'cancelled') {
    const res = await fetch(`/api/bookings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setBookings(bookings.map((b) => (b.id === id ? { ...b, status } : b)));
      showToast('تم تحديث حالة الحجز.');
    }
  }

  async function handlePaymentStatus(paymentId: number, status: 'paid' | 'pending_review' | 'failed') {
    const res = await fetch('/api/payments', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payment_id: paymentId, status }),
    });
    if (res.ok) {
      setPayments(payments.map((p) => (p.id === paymentId ? { ...p, status } : p)));
      showToast('تم تحديث حالة الدفع.');
    }
  }

  async function handleGrantAward(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMemberId) return;
    const payload =
      awardMode === 'badge'
        ? {
            kind: 'badge',
            user_id: Number(selectedMemberId),
            title: badgeTitle,
            description: badgeDesc,
            tone: 'secondary',
            icon: 'workspace_premium',
          }
        : {
            kind: 'certificate',
            user_id: Number(selectedMemberId),
            course_title: certCourseTitle,
            grade_text: certGrade,
            add_hours: Number(certHours),
          };
    const res = await fetch('/api/admin/awards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      setBadgeTitle('');
      setBadgeDesc('');
      showToast(
        awardMode === 'badge'
          ? 'تم منح الشارة للعضو بنجاح!'
          : `تم إصدار الشهادة برقم ${data.serial_number}`
      );
    } else {
      showToast(data.error || 'تعذر تنفيذ الإجراء.');
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/admin/awards', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
    const data = await res.json();
    if (res.ok) {
      setSettings(data.settings);
      showToast('تم تحديث إعدادات المنصة بنجاح.');
    } else {
      showToast(data.error || 'تعذر حفظ الإعدادات.');
    }
  }

  const currency = settings.currency || 'ج.م';
  const pendingBookingsCount = bookings.filter((b) => b.status === 'pending').length;

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md sm:px-gutter-xl py-gutter-xl pb-24 flex flex-col gap-gutter-xl">
      {/* Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <span
              className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-md ${
                user.role === 'owner'
                  ? 'bg-primary-container text-on-primary-container'
                  : 'bg-secondary-container text-on-secondary-container'
              }`}
            >
              {user.role === 'owner' ? 'Owner (المالك)' : 'Moderator (مشرف)'}
            </span>
            <h1 className="font-headline text-headline-md sm:text-headline-lg text-on-surface">
              لوحة تحكم الإدارة
            </h1>
          </div>
          <p className="font-body text-body-md text-on-surface-variant">
            مرحباً {user.name} — يمكنك إدارة كورسات الطهي، نشر مقالات المدونة، مراجعة الحجوزات، ومنح الشهادات.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-surface-container border border-outline text-on-surface font-label text-label-md hover:bg-surface-container-high self-start sm:self-auto"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            visibility
          </span>
          <span>معاينة الموقع</span>
        </Link>
      </div>

      {/* KPI Bento Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <div className="p-gutter-lg rounded-xl bg-surface-container border border-outline-variant flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface-variant">الكورسات النشطة</span>
          <span className="font-headline text-headline-md text-on-surface tabular-nums">{courses.length}</span>
        </div>
        <div className="p-gutter-lg rounded-xl bg-surface-container border border-outline-variant flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface-variant">حجوزات قيد المراجعة</span>
          <span className="font-headline text-headline-md text-tertiary tabular-nums">{pendingBookingsCount}</span>
        </div>
        <div className="p-gutter-lg rounded-xl bg-surface-container border border-outline-variant flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface-variant">مقالات المدونة</span>
          <span className="font-headline text-headline-md text-secondary tabular-nums">{posts.length}</span>
        </div>
        <div className="p-gutter-lg rounded-xl bg-surface-container border border-outline-variant flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface-variant">الأعضاء المسجلين</span>
          <span className="font-headline text-headline-md text-primary tabular-nums">{initialMembers.length}</span>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap items-center gap-gutter-xs p-gutter-xs rounded-lg bg-surface-container border border-outline-variant self-start">
        {[
          { id: 'courses' as const, label: 'إدارة الكورسات', icon: 'menu_book' },
          { id: 'posts' as const, label: 'المدونة والبوستات', icon: 'article' },
          { id: 'bookings' as const, label: `الحجوزات (${bookings.length})`, icon: 'event_available' },
          { id: 'payments' as const, label: `المدفوعات (${payments.length})`, icon: 'payments' },
          { id: 'awards' as const, label: 'الشارات والشهادات', icon: 'workspace_premium' },
          ...(user.role === 'owner'
            ? [{ id: 'settings' as const, label: 'إعدادات المنصة', icon: 'tune' }]
            : []),
        ].map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md font-label text-label-md transition-colors ${
                active
                  ? 'bg-gradient-to-l from-primary-start to-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Courses Management */}
      {tab === 'courses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <form
            onSubmit={handleCreateCourse}
            className="lg:col-span-5 p-gutter-lg rounded-xl bg-surface-container border border-outline-variant flex flex-col gap-gutter-md"
          >
            <h2 className="font-headline text-title-lg text-on-surface">إضافة كورس طهي جديد</h2>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">عنوان الدورة</span>
              <input
                type="text"
                required
                value={cTitle}
                onChange={(e) => setCTitle(e.target.value)}
                placeholder="مثال: أساسيات المخبوزات والساوردو"
                className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
              />
            </label>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">نوع الحضور</span>
                <select
                  value={cType}
                  onChange={(e) => setCType(e.target.value as 'online' | 'offline')}
                  className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
                >
                  <option value="online">أونلاين</option>
                  <option value="offline">أوفلاين (حضوري)</option>
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">المدة</span>
                <input
                  type="text"
                  required
                  value={cDuration}
                  onChange={(e) => setCDuration(e.target.value)}
                  className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
                />
              </label>
            </div>

            {cType === 'offline' && (
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">عنوان المطبخ / القاعة</span>
                <input
                  type="text"
                  required
                  value={cLocation}
                  onChange={(e) => setCLocation(e.target.value)}
                  className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
                />
              </label>
            )}

            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">السعر ({currency})</span>
                <input
                  type="number"
                  required
                  min={1}
                  value={cPrice}
                  onChange={(e) => setCPrice(e.target.value)}
                  className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">عدد المقاعد</span>
                <input
                  type="number"
                  required
                  min={1}
                  value={cSeats}
                  onChange={(e) => setCSeats(e.target.value)}
                  className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
                />
              </label>
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">صورة الكورس</span>
              <select
                value={cImage}
                onChange={(e) => setCImage(e.target.value)}
                className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
              >
                <option value="/images/course-oriental.jpg">مطبخ شرقي وولائم</option>
                <option value="/images/course-pastry.jpg">حلويات ومخبوزات</option>
                <option value="/images/course-grill.jpg">مشويات وستيك</option>
                <option value="/images/hero-kitchen.jpg">استوديو الشيف</option>
              </select>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">وصف مختصر</span>
              <textarea
                rows={3}
                required
                value={cDesc}
                onChange={(e) => setCDesc(e.target.value)}
                placeholder="اشرح ماذا سيتعلم المتدرب في هذه الدورة..."
                className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
              />
            </label>

            <button
              type="submit"
              className="w-full py-gutter-md rounded-md bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90"
            >
              نشر الدورة الآن
            </button>
          </form>

          <div className="lg:col-span-7 flex flex-col gap-gutter-md">
            {courses.map((c) => (
              <div
                key={c.id}
                className="p-gutter-lg rounded-xl bg-surface-container border border-outline-variant flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-md"
              >
                <div className="flex items-center gap-gutter-md">
                  <img src={c.image_url} alt={c.title} className="w-20 h-16 rounded-md object-cover shrink-0" />
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-secondary">
                      {c.type === 'online' ? 'أونلاين' : `أوفلاين • ${c.location}`} • {c.duration}
                    </span>
                    <h3 className="font-headline text-title-md text-on-surface">{c.title}</h3>
                    <span className="font-body text-body-md text-on-surface-variant tabular-nums">
                      {c.price.toLocaleString('ar-EG')} {currency} • محجوز {c.seats_booked}/{c.seats_total}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-gutter-xs self-end sm:self-center">
                  <Link
                    href={`/courses/${c.slug}`}
                    className="px-gutter-md py-gutter-xs rounded-md bg-surface-container-high border border-outline text-on-surface font-label text-label-md"
                  >
                    عرض
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDeleteCourse(c.id)}
                    className="px-gutter-md py-gutter-xs rounded-md bg-error/15 border border-error/40 text-error font-label text-label-md hover:bg-error/25"
                  >
                    حذف
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Blog Posts Management */}
      {tab === 'posts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <form
            onSubmit={handleCreatePost}
            className="lg:col-span-5 p-gutter-lg rounded-xl bg-surface-container border border-outline-variant flex flex-col gap-gutter-md"
          >
            <h2 className="font-headline text-title-lg text-on-surface">نشر مقال / وصفة جديدة</h2>
            <p className="font-body text-body-md text-on-surface-variant">
              سيظهر المنشور باسمك ({user.name}) مع شارة {user.role === 'owner' ? 'Owner' : 'Moderator'}.
            </p>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">عنوان المقال</span>
              <input
                type="text"
                required
                value={pTitle}
                onChange={(e) => setPTitle(e.target.value)}
                placeholder="مثال: أسرار تتبيلة المشويات على الفحم"
                className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
              />
            </label>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">التصنيف</span>
                <select
                  value={pCategory}
                  onChange={(e) => setPCategory(e.target.value)}
                  className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
                >
                  <option value="وصفات الشيف">وصفات الشيف</option>
                  <option value="نصائح المطبخ">نصائح المطبخ</option>
                  <option value="إعلان رسمي">إعلان رسمي</option>
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">صورة المقال</span>
                <select
                  value={pImage}
                  onChange={(e) => setPImage(e.target.value)}
                  className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
                >
                  <option value="/images/hero-kitchen.jpg">استوديو المطبخ</option>
                  <option value="/images/course-oriental.jpg">أطباق شرقية</option>
                  <option value="/images/course-pastry.jpg">حلويات ومعجنات</option>
                  <option value="/images/course-grill.jpg">ستيك ومشويات</option>
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">محتوى المقال أو خطوات الوصفة</span>
              <textarea
                rows={6}
                required
                value={pContent}
                onChange={(e) => setPContent(e.target.value)}
                placeholder="اكتب المقال بالكامل هنا..."
                className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
              />
            </label>

            <button
              type="submit"
              className="w-full py-gutter-md rounded-md bg-gradient-to-l from-primary-start to-primary text-on-primary font-label text-label-lg hover:opacity-90"
            >
              نشر في المدونة
            </button>
          </form>

          <div className="lg:col-span-7 flex flex-col gap-gutter-md">
            {posts.map((p) => (
              <div
                key={p.id}
                className="p-gutter-lg rounded-xl bg-surface-container border border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-variant">
                    {p.author_name} ({p.author_role}) • {p.category} • {p.likes_count} إعجاب
                  </span>
                  <h3 className="font-headline text-title-md text-on-surface">{p.title}</h3>
                  <p className="font-body text-body-md text-on-surface-variant line-clamp-2">{p.excerpt}</p>
                </div>
                <div className="flex items-center gap-gutter-xs shrink-0">
                  <Link
                    href={`/blog/${p.slug}`}
                    className="px-gutter-md py-gutter-xs rounded-md bg-surface-container-high border border-outline text-on-surface font-label text-label-md"
                  >
                    قراءة
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDeletePost(p.id)}
                    className="px-gutter-md py-gutter-xs rounded-md bg-error/15 border border-error/40 text-error font-label text-label-md"
                  >
                    حذف
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Bookings Management */}
      {tab === 'bookings' && (
        <div className="flex flex-col gap-gutter-md">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="p-gutter-lg rounded-xl bg-surface-container border border-outline-variant flex flex-col md:flex-row md:items-center justify-between gap-gutter-md"
            >
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center gap-gutter-sm flex-wrap">
                  <span className="font-label text-label-md text-primary tabular-nums">طلب #{b.id}</span>
                  <h3 className="font-headline text-title-md text-on-surface">{b.student_name}</h3>
                  <span className="font-body text-body-md text-on-surface-variant tabular-nums" dir="ltr">
                    {b.phone}
                  </span>
                </div>
                <p className="font-body text-body-md text-on-surface-variant">
                  الدورة: <strong className="text-on-surface">{b.course_title}</strong> •{' '}
                  {(b.course_price ?? 0).toLocaleString('ar-EG')} {currency} • {b.created_at}
                </p>
                {b.notes && <p className="font-body text-label-md text-on-surface-variant">ملاحظات: {b.notes}</p>}
              </div>

              <div className="flex items-center gap-gutter-xs flex-wrap">
                <button
                  type="button"
                  onClick={() => handleBookingStatus(b.id, 'confirmed')}
                  className={`px-gutter-md py-gutter-xs rounded-md font-label text-label-md border ${
                    b.status === 'confirmed'
                      ? 'bg-secondary text-on-secondary border-secondary'
                      : 'bg-surface-container-low text-on-surface-variant border-outline hover:text-on-surface'
                  }`}
                >
                  تأكيد الحجز
                </button>
                <button
                  type="button"
                  onClick={() => handleBookingStatus(b.id, 'pending')}
                  className={`px-gutter-md py-gutter-xs rounded-md font-label text-label-md border ${
                    b.status === 'pending'
                      ? 'bg-tertiary text-on-tertiary border-tertiary'
                      : 'bg-surface-container-low text-on-surface-variant border-outline hover:text-on-surface'
                  }`}
                >
                  مراجعة
                </button>
                <button
                  type="button"
                  onClick={() => handleBookingStatus(b.id, 'cancelled')}
                  className={`px-gutter-md py-gutter-xs rounded-md font-label text-label-md border ${
                    b.status === 'cancelled'
                      ? 'bg-error text-on-primary border-error'
                      : 'bg-surface-container-low text-on-surface-variant border-outline hover:text-error'
                  }`}
                >
                  إلغاء
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab: Payments Management */}
      {tab === 'payments' && (
        <div className="flex flex-col gap-gutter-md">
          {payments.length === 0 ? (
            <div className="p-gutter-lg rounded-xl bg-surface-container border border-outline-variant text-on-surface-variant">
              لا توجد عمليات دفع مسجلة حتى الآن.
            </div>
          ) : (
            payments.map((p) => (
              <div
                key={p.id}
                className="p-gutter-lg rounded-xl bg-surface-container border border-outline-variant flex flex-col md:flex-row md:items-center justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center gap-gutter-sm flex-wrap">
                    <span className="font-label text-label-md text-secondary tabular-nums">
                      {p.amount.toLocaleString('ar-EG')} {p.currency}
                    </span>
                    <h3 className="font-headline text-title-md text-on-surface">{p.student_name}</h3>
                    <span className="px-gutter-sm py-gutter-xs rounded-full bg-surface-container-high font-label text-label-sm text-on-surface-variant">
                      {p.method === 'card'
                        ? 'بطاقة بنكية'
                        : p.method === 'vodafone_cash'
                          ? 'فودافون كاش'
                          : p.method === 'instapay'
                            ? 'انستاباي'
                            : 'دفع بالمقر'}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-on-surface-variant">
                    الدورة: <strong className="text-on-surface">{p.course_title}</strong> • مرجع:{' '}
                    <span className="tabular-nums">{p.transaction_ref}</span> • {p.created_at}
                  </p>
                </div>

                <div className="flex items-center gap-gutter-xs">
                  <button
                    type="button"
                    onClick={() => handlePaymentStatus(p.id, 'paid')}
                    className={`px-gutter-md py-gutter-xs rounded-md font-label text-label-md border ${
                      p.status === 'paid'
                        ? 'bg-secondary text-on-secondary border-secondary'
                        : 'bg-surface-container-low text-on-surface-variant border-outline hover:text-on-surface'
                    }`}
                  >
                    مدفوع ومؤكد
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePaymentStatus(p.id, 'pending_review')}
                    className={`px-gutter-md py-gutter-xs rounded-md font-label text-label-md border ${
                      p.status === 'pending_review'
                        ? 'bg-tertiary text-on-tertiary border-tertiary'
                        : 'bg-surface-container-low text-on-surface-variant border-outline hover:text-on-surface'
                    }`}
                  >
                    مراجعة
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePaymentStatus(p.id, 'failed')}
                    className={`px-gutter-md py-gutter-xs rounded-md font-label text-label-md border ${
                      p.status === 'failed'
                        ? 'bg-error text-on-primary border-error'
                        : 'bg-surface-container-low text-on-surface-variant border-outline hover:text-error'
                    }`}
                  >
                    مرفوض
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 4: Member Badges & Certificates */}
      {tab === 'awards' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <form
            onSubmit={handleGrantAward}
            className="lg:col-span-6 p-gutter-lg rounded-xl bg-surface-container border border-outline-variant flex flex-col gap-gutter-md"
          >
            <h2 className="font-headline text-title-lg text-on-surface">منح شارة أو شهادة لعضو</h2>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">اختر العضو</span>
              <select
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
              >
                {initialMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.membership_code})
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-gutter-xs p-gutter-xs rounded-md bg-surface-container-low border border-outline-variant">
              <button
                type="button"
                onClick={() => setAwardMode('badge')}
                className={`py-gutter-sm rounded-sm font-label text-label-md ${
                  awardMode === 'badge' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
                }`}
              >
                منح شارة (Badge)
              </button>
              <button
                type="button"
                onClick={() => setAwardMode('certificate')}
                className={`py-gutter-sm rounded-sm font-label text-label-md ${
                  awardMode === 'certificate' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
                }`}
              >
                إصدار شهادة معتمدة
              </button>
            </div>

            {awardMode === 'badge' ? (
              <>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">اسم الشارة</span>
                  <input
                    type="text"
                    required
                    value={badgeTitle}
                    onChange={(e) => setBadgeTitle(e.target.value)}
                    placeholder="مثال: بطل معسكر الحلويات"
                    className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">سبب المنح</span>
                  <input
                    type="text"
                    required
                    value={badgeDesc}
                    onChange={(e) => setBadgeDesc(e.target.value)}
                    placeholder="مثال: تنفيذ تارت الشوكولاتة باحترافية كاملة."
                    className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
                  />
                </label>
              </>
            ) : (
              <>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">اسم الدورة</span>
                  <input
                    type="text"
                    required
                    value={certCourseTitle}
                    onChange={(e) => setCertCourseTitle(e.target.value)}
                    className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
                  />
                </label>
                <div className="grid grid-cols-2 gap-gutter-sm">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface">التقدير</span>
                    <input
                      type="text"
                      required
                      value={certGrade}
                      onChange={(e) => setCertGrade(e.target.value)}
                      className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface">إضافة ساعات تدريبية</span>
                    <input
                      type="number"
                      min={0}
                      value={certHours}
                      onChange={(e) => setCertHours(e.target.value)}
                      className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
                    />
                  </label>
                </div>
              </>
            )}

            <button
              type="submit"
              className="w-full py-gutter-md rounded-md bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90"
            >
              {awardMode === 'badge' ? 'منح الشارة للعضو' : 'إصدار الشهادة برقم تسلسلي'}
            </button>
          </form>

          <div className="lg:col-span-6 flex flex-col gap-gutter-md">
            <h2 className="font-headline text-title-lg text-on-surface">قائمة الأعضاء</h2>
            {initialMembers.map((m) => (
              <div
                key={m.id}
                className="p-gutter-md rounded-lg bg-surface-container border border-outline-variant flex items-center justify-between gap-gutter-md"
              >
                <div>
                  <h3 className="font-headline text-title-md text-on-surface">{m.name}</h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {m.email} • {m.city} • {m.membership_code}
                  </p>
                </div>
                <span className="font-label text-label-md text-secondary tabular-nums">
                  {m.training_hours} ساعة
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 5: Owner Settings */}
      {tab === 'settings' && user.role === 'owner' && (
        <form
          onSubmit={handleSaveSettings}
          className="max-w-2xl p-gutter-xl rounded-xl bg-surface-container border border-outline-variant flex flex-col gap-gutter-md"
        >
          <h2 className="font-headline text-title-lg text-on-surface">إعدادات مطبخ الشيف عبدالرحمن (Owner فقط)</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">اسم المنصة</span>
              <input
                type="text"
                value={settings.brand_name || ''}
                onChange={(e) => setSettings({ ...settings, brand_name: e.target.value })}
                className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">العملة</span>
              <input
                type="text"
                value={settings.currency || ''}
                onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
              />
            </label>
          </div>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">رقم الواتساب (بدون +، مثال: 201000000000)</span>
            <input
              type="text"
              value={settings.whatsapp_number || ''}
              onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })}
              className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">رقم فودافون كاش</span>
              <input
                type="text"
                value={settings.vodafone_cash_number || ''}
                onChange={(e) => setSettings({ ...settings, vodafone_cash_number: e.target.value })}
                className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">حساب انستاباي (InstaPay)</span>
              <input
                type="text"
                value={settings.instapay_handle || ''}
                onChange={(e) => setSettings({ ...settings, instapay_handle: e.target.value })}
                className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
              />
            </label>
          </div>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">عنوان الهيرو الرئيسي</span>
            <input
              type="text"
              value={settings.hero_title || ''}
              onChange={(e) => setSettings({ ...settings, hero_title: e.target.value })}
              className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">الوصف التعريفي أسفل العنوان</span>
            <textarea
              rows={3}
              value={settings.hero_subtitle || ''}
              onChange={(e) => setSettings({ ...settings, hero_subtitle: e.target.value })}
              className="px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline text-on-surface font-body text-body-md"
            />
          </label>

          <button
            type="submit"
            className="self-start px-gutter-xl py-gutter-md rounded-md bg-gradient-to-l from-primary-start to-primary text-on-primary font-label text-label-lg hover:opacity-90"
          >
            حفظ الإعدادات
          </button>
        </form>
      )}

      {toast && (
        <div
          className="fixed bottom-20 md:bottom-6 right-6 z-50 max-w-sm p-gutter-md rounded-lg bg-surface-container border border-secondary text-on-surface flex items-center gap-gutter-sm"
          role="status"
        >
          <span className="material-symbols-outlined text-secondary text-title-lg" aria-hidden="true">
            check_circle
          </span>
          <span className="font-body text-body-md">{toast}</span>
        </div>
      )}
    </main>
  );
}
