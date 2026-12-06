import { NextResponse } from 'next/server';
import { getDb, getSettingsMap } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user || (user.role !== 'owner' && user.role !== 'moderator')) {
    return NextResponse.json({ error: 'صلاحية الإدارة مطلوبة.' }, { status: 403 });
  }

  const db = getDb();
  const members = db
    .prepare(
      `SELECT id, name, email, phone, city, specialty, membership_code, role, training_hours, joined_at
       FROM users WHERE role = 'member' ORDER BY id DESC`
    )
    .all();
  const badges = db.prepare('SELECT * FROM badges ORDER BY id DESC').all();
  const certificates = db.prepare('SELECT * FROM certificates ORDER BY id DESC').all();
  const settings = getSettingsMap();

  return NextResponse.json({ members, badges, certificates, settings });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || (user.role !== 'owner' && user.role !== 'moderator')) {
    return NextResponse.json({ error: 'صلاحية الإدارة مطلوبة.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const kind = body.kind as 'badge' | 'certificate';
    const userId = Number(body.user_id);
    const db = getDb();

    const target = db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
    if (!target) return NextResponse.json({ error: 'العضو غير موجود.' }, { status: 404 });

    const nowArabic = new Intl.DateTimeFormat('ar-EG', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());

    if (kind === 'badge') {
      const title = String(body.title || '').trim();
      const description = String(body.description || '').trim();
      const icon = String(body.icon || 'workspace_premium').trim();
      const tone = ['primary', 'secondary', 'tertiary'].includes(body.tone) ? body.tone : 'secondary';
      if (!title || !description) {
        return NextResponse.json({ error: 'يرجى إدخال عنوان الشارة ووصفها.' }, { status: 400 });
      }
      db.prepare(
        `INSERT INTO badges (user_id, title, description, icon, tone, status, progress_text)
         VALUES (?, ?, ?, ?, ?, 'earned', ?)`
      ).run(userId, title, description, icon, tone, `مُنحت في ${nowArabic}`);
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    if (kind === 'certificate') {
      const courseTitle = String(body.course_title || '').trim();
      const courseTypeLabel = String(body.course_type_label || 'أونلاين • معتمدة').trim();
      const gradeText = String(body.grade_text || 'بتقدير امتياز (95%)').trim();
      const addHours = Math.max(0, Number(body.add_hours || 24));
      if (!courseTitle) {
        return NextResponse.json({ error: 'يرجى إدخال اسم الدورة للشهادة.' }, { status: 400 });
      }
      const serial = `CERT-${Math.floor(10000 + Math.random() * 89999)}`;
      db.prepare(
        `INSERT INTO certificates (user_id, course_title, course_type_label, serial_number, grade_text, issued_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(userId, courseTitle, courseTypeLabel, serial, gradeText, nowArabic);

      if (addHours > 0) {
        db.prepare('UPDATE users SET training_hours = training_hours + ? WHERE id = ?').run(addHours, userId);
      }

      return NextResponse.json({ ok: true, serial_number: serial }, { status: 201 });
    }

    return NextResponse.json({ error: 'نوع الإجراء غير معروف.' }, { status: 400 });
  } catch (err) {
    console.error('Admin awards error:', err);
    return NextResponse.json({ error: 'تعذر حفظ المنح.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'owner') {
    return NextResponse.json({ error: 'تعديل إعدادات المنصة متاح للمالك (Owner) فقط.' }, { status: 403 });
  }

  const body = await req.json();
  const db = getDb();
  const stmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
  const allowed = [
    'brand_name',
    'brand_subtitle',
    'whatsapp_number',
    'currency',
    'hero_title',
    'hero_subtitle',
    'vodafone_cash_number',
    'instapay_handle',
  ];
  for (const key of allowed) {
    if (typeof body[key] === 'string') {
      stmt.run(key, body[key].trim());
    }
  }
  return NextResponse.json({ settings: getSettingsMap() });
}
