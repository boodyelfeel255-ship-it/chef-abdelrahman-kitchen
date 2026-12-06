import Link from 'next/link';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function VerifyCertificatePage({ params }: { params: Promise<{ serial: string }> }) {
  const { serial } = await params;
  const db = getDb();
  const cert = db
    .prepare(
      `SELECT cert.*, u.name as student_name, u.membership_code
       FROM certificates cert JOIN users u ON cert.user_id = u.id
       WHERE cert.serial_number = ?`
    )
    .get(serial) as
    | {
        serial_number: string;
        course_title: string;
        course_type_label: string;
        grade_text: string;
        issued_at: string;
        student_name: string;
        membership_code: string;
      }
    | undefined;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-gutter-xl">
      <div className="w-full max-w-lg p-gutter-xl rounded-xl bg-surface-container border border-outline-variant flex flex-col gap-gutter-lg text-center">
        {cert ? (
          <>
            <div className="w-16 h-16 mx-auto rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
                verified
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-secondary">شهادة معتمدة وصالحة</span>
              <h1 className="font-headline text-headline-md text-on-surface">{cert.student_name}</h1>
              <p className="font-body text-body-md text-on-surface-variant tabular-nums">
                رقم العضوية: {cert.membership_code} • الرقم التسلسلي: {cert.serial_number}
              </p>
            </div>
            <div className="p-gutter-md rounded-lg bg-surface-container-low border border-outline-variant flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-title-md text-on-surface">{cert.course_title}</h2>
              <p className="font-body text-body-md text-on-surface-variant">
                {cert.course_type_label} • {cert.grade_text}
              </p>
              <span className="font-label text-label-md text-on-surface-variant">تاريخ الإصدار: {cert.issued_at}</span>
            </div>
          </>
        ) : (
          <>
            <div className="w-16 h-16 mx-auto rounded-full bg-error/15 text-error flex items-center justify-center">
              <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
                error
              </span>
            </div>
            <h1 className="font-headline text-headline-md text-on-surface">رقم شهادة غير موجود</h1>
            <p className="font-body text-body-md text-on-surface-variant">
              لم يتم العثور على شهادة مطابقة للرقم التسلسلي ({serial}).
            </p>
          </>
        )}

        <Link
          href="/"
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-md bg-gradient-to-l from-primary-start to-primary text-on-primary font-label text-label-lg"
        >
          العودة لمطبخ الشيف عبدالرحمن
        </Link>
      </div>
    </div>
  );
}
