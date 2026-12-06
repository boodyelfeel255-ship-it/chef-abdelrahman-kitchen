import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { slugifyArabicOrLatin } from '@/lib/types';

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'يرجى تسجيل الدخول لعرض الكورسات.' }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type');
  const db = getDb();

  const rows =
    type === 'online' || type === 'offline'
      ? db.prepare('SELECT * FROM courses WHERE is_published = 1 AND type = ? ORDER BY id DESC').all(type)
      : db.prepare('SELECT * FROM courses WHERE is_published = 1 ORDER BY id DESC').all();

  return NextResponse.json({ courses: rows });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || (user.role !== 'owner' && user.role !== 'moderator')) {
    return NextResponse.json({ error: 'صلاحية الإدارة مطلوبة.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const title = String(body.title || '').trim();
    const type = body.type === 'offline' ? 'offline' : 'online';
    const location = type === 'offline' ? String(body.location || 'القاهرة — استوديو الشيف').trim() : '';
    const duration = String(body.duration || '4 أسابيع').trim();
    const price = Number(body.price || 0);
    const short_desc = String(body.short_desc || '').trim();
    const full_desc = String(body.full_desc || short_desc).trim();
    const image_url = String(body.image_url || (type === 'offline' ? '/images/course-pastry.jpg' : '/images/course-oriental.jpg')).trim();
    const instructor = String(body.instructor || user.name).trim();
    const level = String(body.level || 'مبتدئ إلى محترف').trim();
    const seats_total = Math.max(1, Number(body.seats_total || (type === 'offline' ? 14 : 50)));
    const schedule_text = String(
      body.schedule_text || (type === 'offline' ? 'حضوري عملي بالأدوات والخامات' : 'أونلاين + متابعة أسبوعية')
    ).trim();

    if (!title || !short_desc || price <= 0) {
      return NextResponse.json({ error: 'يرجى إدخال عنوان الدورة والوصف والسعر.' }, { status: 400 });
    }

    const curriculum = Array.isArray(body.curriculum) && body.curriculum.length > 0
      ? body.curriculum
      : [
          {
            title: 'الوحدة 1: التأسيس وتجهيز الخامات',
            duration: 'الأسبوع الأول',
            lessons: ['اختيار المكونات الطازجة', 'أسرار التحضير والتتبيل', 'تطبيق عملي أول'],
            isFreePreview: true,
          },
          {
            title: 'الوحدة 2: التطبيق الاحترافي والتقديم',
            duration: 'الأسبوع الثاني - النهاية',
            lessons: ['ضبط درجات الحرارة والتسوية', 'تنسيق الأطباق الفندقي', 'تقييم مشروع التخرج'],
          },
        ];

    const slug = slugifyArabicOrLatin(title);
    const today = new Date().toISOString().slice(0, 10);
    const db = getDb();

    const res = db
      .prepare(
        `INSERT INTO courses (
          slug, title, type, location, duration, price, short_desc, full_desc,
          image_url, instructor, level, seats_total, seats_booked, schedule_text, curriculum_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`
      )
      .run(
        slug,
        title,
        type,
        location,
        duration,
        price,
        short_desc,
        full_desc,
        image_url,
        instructor,
        level,
        seats_total,
        schedule_text,
        JSON.stringify(curriculum),
        today
      );

    const created = db.prepare('SELECT * FROM courses WHERE id = ?').get(Number(res.lastInsertRowid));
    return NextResponse.json({ course: created }, { status: 201 });
  } catch (err) {
    console.error('Create course error:', err);
    return NextResponse.json({ error: 'تعذر إضافة الدورة.' }, { status: 500 });
  }
}
