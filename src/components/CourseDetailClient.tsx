'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { CourseCurriculumModule, CourseRecord } from '@/lib/types';
import type { SessionUser } from '@/lib/auth';
import BookingModal from './BookingModal';

interface CourseDetailClientProps {
  course: CourseRecord;
  curriculum: CourseCurriculumModule[];
  currency: string;
  user: SessionUser | null;
  isEnrolled: boolean;
  vodafoneCashNumber: string;
  instapayHandle: string;
}

export default function CourseDetailClient({
  course,
  curriculum,
  currency,
  user,
  isEnrolled,
  vodafoneCashNumber,
  instapayHandle,
}: CourseDetailClientProps) {
  const [openModule, setOpenModule] = useState<number>(0);
  const [showBooking, setShowBooking] = useState(false);

  const seatsLeft = Math.max(0, course.seats_total - course.seats_booked);

  return (
    <>
      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md sm:px-gutter-xl py-gutter-xl pb-24 flex flex-col gap-gutter-xl">
        <div className="flex items-center gap-gutter-sm text-on-surface-variant">
          <Link href="/#courses" className="inline-flex items-center gap-gutter-xs hover:text-on-surface font-label text-label-md">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_forward
            </span>
            <span>العودة لجميع الكورسات</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          {/* Course Info & Curriculum */}
          <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
            <div className="rounded-xl overflow-hidden border border-outline-variant bg-surface-container">
              <img src={course.image_url} alt={course.title} className="w-full h-64 sm:h-80 object-cover" />
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              {course.type === 'online' ? (
                <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-md">
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    videocam
                  </span>
                  دورة أونلاين
                </span>
              ) : (
                <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-tertiary-container text-on-tertiary-container font-label text-label-md">
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    location_on
                  </span>
                  حضوري • {course.location}
                </span>
              )}
              <span className="px-gutter-md py-gutter-xs rounded-full bg-surface-container border border-outline-variant text-on-surface-variant font-label text-label-md">
                {course.level}
              </span>
              <span className="px-gutter-md py-gutter-xs rounded-full bg-surface-container border border-outline-variant text-on-surface-variant font-label text-label-md tabular-nums">
                {course.duration}
              </span>
            </div>

            <h1 className="font-headline text-headline-md sm:text-headline-lg text-on-surface">{course.title}</h1>
            <p className="font-body text-body-lg text-on-surface-variant leading-relaxed">{course.full_desc}</p>

            {/* Curriculum Section */}
            <section className="flex flex-col gap-gutter-md pt-gutter-md border-t border-outline-variant">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-title-lg text-on-surface">المنهج التدريبي</h2>
                <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                  {curriculum.length} وحدات عملية
                </span>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                {curriculum.map((mod, idx) => {
                  const isOpen = openModule === idx;
                  const unlocked = isEnrolled || mod.isFreePreview || user?.role === 'owner' || user?.role === 'moderator';
                  return (
                    <div key={idx} className="rounded-lg bg-surface-container border border-outline-variant overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setOpenModule(isOpen ? -1 : idx)}
                        className="w-full p-gutter-md flex items-center justify-between gap-gutter-md text-right hover:bg-surface-container-high transition-colors"
                      >
                        <div className="flex items-center gap-gutter-sm">
                          <span className="material-symbols-outlined text-primary text-title-lg" aria-hidden="true">
                            {unlocked ? 'lock_open' : 'lock'}
                          </span>
                          <div>
                            <h3 className="font-headline text-title-md text-on-surface">{mod.title}</h3>
                            <p className="font-body text-label-md text-on-surface-variant">{mod.duration}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-gutter-sm">
                          {mod.isFreePreview && (
                            <span className="px-gutter-sm py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm">
                              معاينة مجانية
                            </span>
                          )}
                          <span className="material-symbols-outlined text-on-surface-variant" aria-hidden="true">
                            {isOpen ? 'expand_less' : 'expand_more'}
                          </span>
                        </div>
                      </button>

                      {isOpen && (
                        <ul className="px-gutter-md pb-gutter-md pt-gutter-xs border-t border-outline-variant flex flex-col gap-gutter-xs">
                          {mod.lessons.map((lesson, lIdx) => (
                            <li key={lIdx} className="flex items-center justify-between py-gutter-xs text-body-md text-on-surface-variant">
                              <span className="inline-flex items-center gap-gutter-xs">
                                <span className="material-symbols-outlined text-body-md text-secondary" aria-hidden="true">
                                  {course.type === 'online' ? 'play_circle' : 'skillet'}
                                </span>
                                {lesson}
                              </span>
                              <span className="font-label text-label-sm">
                                {unlocked ? 'متاح' : 'بعد التسجيل'}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Sticky Booking Card */}
          <aside className="lg:col-span-4 p-gutter-lg rounded-xl bg-surface-container border border-outline-variant flex flex-col gap-gutter-lg lg:sticky lg:top-24">
            <div className="flex items-baseline justify-between">
              <span className="font-label text-label-lg text-on-surface-variant">رسوم الاشتراك</span>
              <span className="font-headline text-headline-md text-secondary tabular-nums">
                {course.price.toLocaleString('ar-EG')} {currency}
              </span>
            </div>

            <div className="flex flex-col gap-gutter-sm py-gutter-md border-y border-outline-variant">
              <div className="flex items-center justify-between text-body-md">
                <span className="text-on-surface-variant">المدرب</span>
                <span className="text-on-surface font-medium">{course.instructor}</span>
              </div>
              <div className="flex items-center justify-between text-body-md">
                <span className="text-on-surface-variant">المواعيد</span>
                <span className="text-on-surface font-medium text-left">{course.schedule_text}</span>
              </div>
              <div className="flex items-center justify-between text-body-md">
                <span className="text-on-surface-variant">المقاعد المتاحة</span>
                <span className="text-tertiary font-medium tabular-nums">
                  {seatsLeft} من {course.seats_total}
                </span>
              </div>
              <div className="flex items-center justify-between text-body-md">
                <span className="text-on-surface-variant">الشهادة</span>
                <span className="text-on-surface font-medium">شهادة إتمام معتمدة</span>
              </div>
            </div>

            {isEnrolled ? (
              <div className="p-gutter-md rounded-lg bg-secondary-container text-on-secondary-container flex items-center gap-gutter-sm font-label text-label-lg">
                <span className="material-symbols-outlined" aria-hidden="true">
                  verified
                </span>
                <span>أنت مشترك ومؤكد في هذه الدورة!</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowBooking(true)}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-gradient-to-l from-primary-start to-primary text-on-primary font-label text-label-lg hover:opacity-90 transition-opacity"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  event_available
                </span>
                <span>احجز مقعدك الآن</span>
              </button>
            )}
          </aside>
        </div>
      </main>

      {showBooking && (
        <BookingModal
          course={course}
          currency={currency}
          user={user}
          vodafoneCashNumber={vodafoneCashNumber}
          instapayHandle={instapayHandle}
          onClose={() => setShowBooking(false)}
        />
      )}
    </>
  );
}
