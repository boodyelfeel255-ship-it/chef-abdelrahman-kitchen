'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { SessionUser } from '@/lib/auth';

interface NavbarProps {
  brandName: string;
  brandSubtitle: string;
  whatsappNumber: string;
  user: SessionUser | null;
  activePath?: 'home' | 'courses' | 'blog' | 'profile' | 'admin';
}

export default function Navbar({
  brandName,
  brandSubtitle,
  whatsappNumber,
  user,
  activePath = 'home',
}: NavbarProps) {
  const router = useRouter();
  const waUrl = `https://wa.me/${whatsappNumber}`;

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  }

  return (
    <>
      <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-xl h-20 flex items-center justify-between gap-gutter-md">
          <Link href="/" className="flex items-center gap-gutter-sm group">
            <div className="w-10 h-10 rounded-md bg-gradient-to-l from-primary-start to-primary flex items-center justify-center text-on-primary shrink-0">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                restaurant_menu
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-title-md sm:text-title-lg text-on-surface leading-none">
                {brandName}
              </span>
              <span className="font-label text-label-md text-on-surface-variant hidden sm:block">
                {brandSubtitle}
              </span>
            </div>
          </Link>

          <nav aria-label="التنقل الرئيسي" className="hidden md:flex items-center gap-gutter-xl">
            <Link
              href="/"
              className={`font-label text-label-lg transition-colors duration-state-change ${
                activePath === 'home' ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              الرئيسية
            </Link>
            <Link
              href="/#courses"
              className={`font-label text-label-lg transition-colors duration-state-change ${
                activePath === 'courses' ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              الكورسات
            </Link>
            <Link
              href="/#feed"
              className={`font-label text-label-lg transition-colors duration-state-change ${
                activePath === 'blog' ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              المدونة
            </Link>
            {user && user.role === 'member' && (
              <Link
                href="/profile"
                className={`font-label text-label-lg transition-colors duration-state-change ${
                  activePath === 'profile' ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                الملف الشخصي
              </Link>
            )}
            {user && (user.role === 'owner' || user.role === 'moderator') && (
              <Link
                href="/admin"
                className={`font-label text-label-lg transition-colors duration-state-change ${
                  activePath === 'admin' ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                لوحة الإدارة
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-gutter-sm">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-surface-container border border-outline-variant text-on-surface font-label text-label-lg transition-colors duration-state-change hover:bg-surface-container-high"
            >
              <span className="w-2 h-2 rounded-full bg-whatsapp" aria-hidden="true" />
              <span>واتساب</span>
            </a>

            {user ? (
              <div className="flex items-center gap-gutter-sm">
                <Link
                  href={user.role === 'member' ? '/profile' : '/admin'}
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-gradient-to-l from-primary-start to-primary text-on-primary font-label text-label-md sm:text-label-lg hover:opacity-90 transition-opacity"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {user.role === 'member' ? 'person' : 'admin_panel_settings'}
                  </span>
                  <span className="hidden sm:inline">
                    {user.role === 'member' ? 'حسابي' : 'لوحة الإدارة'}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="تسجيل الخروج"
                  className="inline-flex items-center gap-gutter-xs px-gutter-sm sm:px-gutter-md py-gutter-sm rounded-md bg-surface-container border border-outline text-on-surface font-label text-label-md hover:bg-surface-container-high transition-colors"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    logout
                  </span>
                  <span className="hidden lg:inline">خروج</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-gutter-xs sm:gap-gutter-sm">
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-gradient-to-l from-primary-start to-primary text-on-primary font-label text-label-md sm:text-label-lg transition-opacity duration-state-change hover:opacity-90"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    person
                  </span>
                  <span>دخول الأعضاء</span>
                </Link>
                <Link
                  href="/admin/login"
                  className="hidden sm:inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-surface-container border border-outline text-on-surface-variant hover:text-on-surface font-label text-label-md transition-colors"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    shield_person
                  </span>
                  <span>الإدارة</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Floating WhatsApp Direct Contact (Desktop) */}
      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="hidden md:inline-flex fixed bottom-6 left-6 z-40 items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-whatsapp text-on-whatsapp font-label text-label-lg transition-opacity duration-state-change hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-whatsapp"
      >
        <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
          chat
        </span>
        <span>تواصل عبر واتساب</span>
      </a>

      {/* Mobile Bottom Navigation Dock (Matches Stitch code7.html) */}
      <nav
        aria-label="التنقل السفلي"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface-container/95 backdrop-blur border-t border-outline-variant px-gutter-md h-16 flex items-center justify-between gap-gutter-sm"
      >
        <Link
          href="/"
          className={`flex flex-col items-center gap-gutter-xs ${
            activePath === 'home' ? 'text-on-primary-container' : 'text-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            home
          </span>
          <span className="font-label text-label-sm">الرئيسية</span>
        </Link>
        <Link
          href="/#courses"
          className={`flex flex-col items-center gap-gutter-xs ${
            activePath === 'courses' ? 'text-on-primary-container' : 'text-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            menu_book
          </span>
          <span className="font-label text-label-sm">الكورسات</span>
        </Link>
        <Link
          href="/#feed"
          className={`flex flex-col items-center gap-gutter-xs ${
            activePath === 'blog' ? 'text-on-primary-container' : 'text-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            feed
          </span>
          <span className="font-label text-label-sm">المدونة</span>
        </Link>
        <Link
          href={user ? (user.role === 'member' ? '/profile' : '/admin') : '/login'}
          className={`flex flex-col items-center gap-gutter-xs ${
            activePath === 'profile' || activePath === 'admin'
              ? 'text-on-primary-container'
              : 'text-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            person
          </span>
          <span className="font-label text-label-sm">حسابي</span>
        </Link>
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-whatsapp text-on-whatsapp font-label text-label-md"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            chat
          </span>
          <span>واتساب</span>
        </a>
      </nav>
    </>
  );
}
