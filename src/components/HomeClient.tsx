'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { CourseRecord, PostRecord } from '@/lib/types';
import type { SessionUser } from '@/lib/auth';
import BookingModal from './BookingModal';

interface HomeClientProps {
  courses: CourseRecord[];
  initialPosts: PostRecord[];
  settings: Record<string, string>;
  user: SessionUser | null;
}

export default function HomeClient({ courses, initialPosts, settings, user }: HomeClientProps) {
  const [filter, setFilter] = useState<'all' | 'online' | 'offline'>('all');
  const [search, setSearch] = useState('');
  const [posts, setPosts] = useState<PostRecord[]>(initialPosts);
  const [bookingCourse, setBookingCourse] = useState<CourseRecord | null>(null);
  const [loginPrompt, setLoginPrompt] = useState<{ title: string; nextUrl: string } | null>(null);

  const currency = settings.currency || 'ج.م';
  const filteredCourses = courses.filter((c) => {
    const typeMatch = filter === 'all' || c.type === filter;
    const query = search.trim().toLowerCase();
    const textMatch =
      !query ||
      c.title.toLowerCase().includes(query) ||
      c.short_desc.toLowerCase().includes(query) ||
      c.location.toLowerCase().includes(query);
    return typeMatch && textMatch;
  });

  async function handleToggleLike(postId: number) {
    if (!user) {
      setLoginPrompt({
        title: 'سجّل دخولك أولاً للتفاعل مع مقالات المدونة',
        nextUrl: '/#feed',
      });
      return;
    }
    try {
      const res = await fetch(`/api/posts/${postId}/like`, { method: 'POST' });
      if (!res.ok) return;
      const data = await res.json();
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, likes_count: data.likes_count, liked_by_me: data.liked } : p
        )
      );
    } catch {
      // ignore transient error
    }
  }

  function handleGuestPostClick(e: React.MouseEvent, post: PostRecord) {
    if (!user) {
      e.preventDefault();
      setLoginPrompt({
        title: `سجّل دخولك أولاً لقراءة مقال "${post.title}"`,
        nextUrl: `/blog/${post.slug}`,
      });
    }
  }

  const blogSection = (
    <section id="feed" className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl pb-section">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-gutter-xl">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-md sm:text-headline-lg text-on-surface">
            المدونة وأحدث بوستات الإدارة
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            {user
              ? 'وصفات حصرية، أسرار المطبخ، وتحديثات الدورات ينشرها الشيف المالك والمشرفون فقط.'
              : 'استعرض أحدث مقالات ووصفات الشيف عبدالرحمن — اضغط على أي مقال وسجّل دخولك لقراءته كاملاً.'}
          </p>
        </div>
        <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-surface-container border border-outline-variant text-on-surface-variant font-label text-label-md self-start md:self-auto">
          <span className="material-symbols-outlined text-body-md text-primary" aria-hidden="true">
            verified_user
          </span>
          النشر متاح للمالك والمشرفين فقط
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
        {posts.map((post) => {
          const isOwner = post.author_role === 'owner';
          return (
            <article
              key={post.id}
              onClick={(e) => {
                if (!user) handleGuestPostClick(e, post);
              }}
              className={`h-full flex flex-col justify-between gap-gutter-md p-gutter-lg rounded-lg bg-surface-container border border-outline-variant transition-colors ${
                !user ? 'cursor-pointer hover:border-primary/60' : ''
              }`}
            >
              <div className="flex flex-col gap-gutter-md">
                <header className="flex items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-headline text-title-md ${
                        isOwner
                          ? 'bg-primary-container text-on-primary-container'
                          : 'bg-secondary-container text-on-secondary-container'
                      }`}
                    >
                      {post.author_name.slice(0, 1)}
                    </div>
                    <div>
                      <h3 className="font-title text-title-md text-on-surface">{post.author_name}</h3>
                      <p className="font-body text-label-md text-on-surface-variant">
                        {post.created_at} • {post.category}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-md ${
                      isOwner
                        ? 'bg-primary-container text-on-primary-container'
                        : 'bg-secondary-container text-on-secondary-container'
                    }`}
                  >
                    {isOwner ? 'Owner' : 'Moderator'}
                  </span>
                </header>

                {post.image_url && (
                  <Link
                    href={`/blog/${post.slug}`}
                    onClick={(e) => handleGuestPostClick(e, post)}
                    className="block rounded-md overflow-hidden border border-outline-variant relative"
                  >
                    <img src={post.image_url} alt={post.title} className="w-full h-40 object-cover" />
                    {!user && (
                      <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-surface/85 text-on-surface font-label text-label-sm">
                        <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                          lock
                        </span>
                        للمشتركين
                      </span>
                    )}
                  </Link>
                )}

                <Link
                  href={`/blog/${post.slug}`}
                  onClick={(e) => handleGuestPostClick(e, post)}
                  className="group"
                >
                  <h4 className="font-headline text-title-lg text-on-surface group-hover:text-primary transition-colors">
                    {post.title}
                  </h4>
                </Link>

                <p className="font-body text-body-md text-on-surface-variant text-pretty">{post.excerpt}</p>
              </div>

              <footer className="flex items-center justify-between pt-gutter-md border-t border-outline-variant">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleLike(post.id);
                  }}
                  className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-md bg-surface-container-low border transition-colors duration-state-change ${
                    post.liked_by_me
                      ? 'text-secondary border-secondary'
                      : 'text-on-surface-variant border-outline-variant hover:text-on-surface'
                  }`}
                >
                  <span
                    className="material-symbols-outlined text-title-md"
                    style={{ fontVariationSettings: post.liked_by_me ? "'FILL' 1" : "'FILL' 0" }}
                    aria-hidden="true"
                  >
                    favorite
                  </span>
                  <span className="font-label text-label-md tabular-nums">{post.likes_count}</span>
                </button>

                <div className="flex items-center gap-gutter-md">
                  <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                    {post.views_count.toLocaleString('ar-EG')} قراءة
                  </span>
                  <Link
                    href={`/blog/${post.slug}`}
                    onClick={(e) => handleGuestPostClick(e, post)}
                    className="font-label text-label-md text-primary hover:underline"
                  >
                    {user ? 'اقرأ المزيد' : 'سجّل للقراءة'}
                  </Link>
                </div>
              </footer>
            </article>
          );
        })}
      </div>
    </section>
  );

  const coursesSection = user ? (
    <section id="courses" className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl pb-section">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-lg mb-gutter-xl">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-md sm:text-headline-lg text-on-surface">
            الكورسات التدريبية
          </h2>
          <p className="font-body text-body-md text-on-surface-variant text-balance">
            اختر مسارك في الطهي سواء أونلاين من منزلك أو بالحضور العملي في مطابخنا المجهزة.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm">
          <div className="relative flex items-center">
            <span
              className="material-symbols-outlined absolute right-3 text-on-surface-variant text-title-md pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث عن كورس طهي..."
              className="w-full sm:w-56 pr-10 pl-gutter-md py-gutter-sm rounded-md bg-surface-container border border-outline-variant text-on-surface placeholder-on-surface-variant font-body text-body-md focus:outline-none focus:border-primary"
            />
          </div>

          <div
            role="tablist"
            aria-label="تصفية الكورسات"
            className="inline-flex items-center gap-gutter-xs p-gutter-xs rounded-md bg-surface-container border border-outline-variant self-start sm:self-auto"
          >
            {[
              { id: 'all' as const, label: 'الكل' },
              { id: 'online' as const, label: 'أونلاين' },
              { id: 'offline' as const, label: 'أوفلاين' },
            ].map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={`px-gutter-md py-gutter-sm rounded-sm font-label text-label-lg transition-colors duration-state-change ${
                    active
                      ? 'bg-gradient-to-l from-primary-start to-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {filteredCourses.length === 0 ? (
        <div className="p-gutter-xl rounded-xl bg-surface-container border border-outline-variant text-center text-on-surface-variant">
          لا توجد دورات مطابقة لبحثك حالياً.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
          {filteredCourses.map((course) => {
            const seatsLeft = Math.max(0, course.seats_total - course.seats_booked);
            return (
              <article
                key={course.id}
                className="h-full flex flex-col justify-between gap-gutter-md p-gutter-lg rounded-lg bg-surface-container border border-outline-variant transition-colors duration-state-change hover:border-outline"
              >
                <div className="flex flex-col gap-gutter-md">
                  <Link
                    href={`/courses/${course.slug}`}
                    className="block rounded-md overflow-hidden border border-outline-variant"
                  >
                    <img
                      src={course.image_url}
                      alt={course.title}
                      className="w-full h-44 object-cover hover:scale-[1.02] transition-transform duration-surface-enter"
                    />
                  </Link>

                  <header className="flex items-center justify-between gap-gutter-sm flex-wrap">
                    {course.type === 'online' ? (
                      <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-md">
                        <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                          videocam
                        </span>
                        أونلاين
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-tertiary-container text-on-tertiary-container font-label text-label-md">
                        <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                          location_on
                        </span>
                        أوفلاين • {course.location}
                      </span>
                    )}
                    <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                      {course.duration}
                    </span>
                  </header>

                  <Link href={`/courses/${course.slug}`} className="group">
                    <h3 className="font-headline text-title-lg text-on-surface text-balance group-hover:text-primary transition-colors">
                      {course.title}
                    </h3>
                  </Link>

                  <p className="font-body text-body-md text-on-surface-variant text-pretty">{course.short_desc}</p>

                  <div className="flex items-center justify-between text-label-md text-on-surface-variant">
                    <span>{course.instructor}</span>
                    <span className="tabular-nums">{seatsLeft > 0 ? `متبقي ${seatsLeft} مقعد` : 'مكتمل العدد'}</span>
                  </div>
                </div>

                <footer className="flex items-center justify-between gap-gutter-sm pt-gutter-md border-t border-outline-variant">
                  <div className="flex flex-col">
                    <span className="font-label text-label-md text-on-surface-variant">رسوم الدورة</span>
                    <span className="font-headline text-title-lg text-on-surface tabular-nums">
                      {course.price.toLocaleString('ar-EG')} {currency}
                    </span>
                  </div>
                  <div className="flex items-center gap-gutter-xs">
                    <Link
                      href={`/courses/${course.slug}`}
                      className="inline-flex items-center justify-center px-gutter-md py-gutter-sm rounded-md bg-surface-container-high border border-outline text-on-surface font-label text-label-md hover:bg-surface-container transition-colors"
                    >
                      التفاصيل
                    </Link>
                    <button
                      type="button"
                      onClick={() => setBookingCourse(course)}
                      className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90 transition-opacity duration-state-change"
                    >
                      <span>احجز وادفع</span>
                    </button>
                  </div>
                </footer>
              </article>
            );
          })}
        </div>
      )}
    </section>
  ) : (
    <section id="courses" className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl pb-section">
      <div className="p-gutter-xl rounded-xl bg-surface-container border border-outline-variant flex flex-col md:flex-row items-center justify-between gap-gutter-lg text-center md:text-right">
        <div className="flex flex-col sm:flex-row items-center gap-gutter-md">
          <div className="w-14 h-14 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              lock
            </span>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-title-lg text-on-surface">
              الكورسات التدريبية (أونلاين وأوفلاين) متاحة للأعضاء المسجلين
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              سجّل دخولك أو أنشئ حساباً جديداً وفعلّه عبر البريد الإلكتروني لعرض جميع كورسات الطهي والحجز والدفع.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-gutter-sm shrink-0">
          <Link
            href="/login?next=/#courses"
            className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-md rounded-md bg-gradient-to-l from-primary-start to-primary text-on-primary font-label text-label-lg hover:opacity-90"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              login
            </span>
            <span>تسجيل الدخول</span>
          </Link>
          <Link
            href="/login?mode=signup"
            className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-md rounded-md bg-surface-container-high border border-outline text-on-surface font-label text-label-lg hover:bg-surface-container"
          >
            <span>إنشاء حساب</span>
          </Link>
        </div>
      </div>
    </section>
  );

  return (
    <>
      <main id="top" className="flex-1 pb-24">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl py-gutter-xl sm:py-section">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div className="lg:col-span-7 flex flex-col items-start gap-gutter-lg">
              <span
                role="status"
                className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-md"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  bolt
                </span>
                <span>{user ? 'أهلاً بك • الكورسات والمدونة متاحة لك' : 'المدونة مفتوحة للتصفح • سجّل دخولك للكورسات'}</span>
              </span>

              <h1 className="font-display text-display-lg-mobile sm:text-display-lg text-on-surface text-balance">
                {settings.hero_title || 'طوّر مهاراتك العملية في مجال الطهي'}
              </h1>

              <p className="font-body text-body-lg text-on-surface-variant text-pretty max-w-prose">
                {settings.hero_subtitle ||
                  'دورات تدريبية مكثفة أونلاين وورش عمل حضورية في مطابخ مجهزة، مع متابعة مباشرة من الشيف عبدالرحمن وتحديثات مستمرة في المدونة.'}
              </p>

              <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
                <a
                  href="#feed"
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-md bg-gradient-to-l from-primary-start to-primary text-on-primary font-label text-label-lg transition-opacity duration-state-change hover:opacity-90"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    article
                  </span>
                  <span>تصفح المدونة</span>
                </a>

                {user ? (
                  <a
                    href="#courses"
                    className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-md bg-surface-container border border-outline text-on-surface font-label text-label-lg transition-colors duration-state-change hover:bg-surface-container-high"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      explore
                    </span>
                    <span>استكشف الكورسات</span>
                  </a>
                ) : (
                  <Link
                    href="/login?next=/#courses"
                    className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-md bg-surface-container border border-outline text-on-surface font-label text-label-lg transition-colors duration-state-change hover:bg-surface-container-high"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      lock_open
                    </span>
                    <span>سجّل دخولك للكورسات</span>
                  </Link>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-gutter-md">
              <div className="col-span-2 rounded-lg overflow-hidden border border-outline-variant bg-surface-container">
                <img
                  src="/images/hero-kitchen.jpg"
                  alt="مطبخ الشيف عبدالرحمن لتدريب فنون الطهي"
                  className="w-full h-56 sm:h-64 object-cover"
                />
              </div>
              <div className="p-gutter-lg rounded-lg bg-surface-container border border-outline-variant flex flex-col gap-gutter-xs">
                <span className="font-headline text-headline-md text-secondary tabular-nums">+2,400</span>
                <span className="font-body text-body-md text-on-surface-variant">متدرب أتموا مسارات الطهي</span>
              </div>
              <div className="p-gutter-lg rounded-lg bg-surface-container border border-outline-variant flex flex-col gap-gutter-xs">
                <span className="font-headline text-headline-md text-on-surface tabular-nums">أونلاين وحضوري</span>
                <span className="font-body text-body-md text-on-surface-variant">كورسات معتمدة ودفع آمن</span>
              </div>
            </div>
          </div>
        </section>

        {/* When logged out: show Blog FIRST, then locked Courses gate; when logged in: Courses + Blog */}
        {user ? (
          <>
            {coursesSection}
            {blogSection}
          </>
        ) : (
          <>
            {blogSection}
            {coursesSection}
          </>
        )}
      </main>

      {/* Login Required Modal for Guests */}
      {loginPrompt && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-gutter-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md p-gutter-xl rounded-xl bg-surface-container border border-outline flex flex-col gap-gutter-lg text-center">
            <div className="w-14 h-14 mx-auto rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                lock
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <h3 className="font-headline text-title-lg text-on-surface">تسجيل الدخول مطلوب</h3>
              <p className="font-body text-body-md text-on-surface-variant">{loginPrompt.title}</p>
            </div>
            <div className="flex flex-col gap-gutter-sm">
              <Link
                href={`/login?next=${encodeURIComponent(loginPrompt.nextUrl)}`}
                className="w-full py-gutter-md rounded-md bg-gradient-to-l from-primary-start to-primary text-on-primary font-label text-label-lg hover:opacity-90"
              >
                تسجيل الدخول الآن
              </Link>
              <Link
                href={`/login?mode=signup&next=${encodeURIComponent(loginPrompt.nextUrl)}`}
                className="w-full py-gutter-md rounded-md bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90"
              >
                إنشاء حساب جديد وتفعيله
              </Link>
              <button
                type="button"
                onClick={() => setLoginPrompt(null)}
                className="w-full py-gutter-sm rounded-md bg-surface-container-high border border-outline text-on-surface-variant font-label text-label-md"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      <BookingModal
        course={bookingCourse}
        currency={currency}
        user={user}
        vodafoneCashNumber={settings.vodafone_cash_number || '01206199678'}
        instapayHandle={settings.instapay_handle || 'abdelrahmanelfeel255@instapay'}
        onClose={() => setBookingCourse(null)}
      />
    </>
  );
}
