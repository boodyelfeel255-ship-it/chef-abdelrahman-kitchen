import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DATA_DIR = process.env.VERCEL ? path.join('/tmp', 'chef_data') : path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'chef_kitchen.db');

declare global {
  // eslint-disable-next-line no-var
  var __chefDb: DatabaseSync | undefined;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, originalHash] = stored.split(':');
  if (!salt || !originalHash) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHash, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

function initSchemaAndSeed(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT NOT NULL,
      city TEXT NOT NULL DEFAULT 'القاهرة',
      specialty TEXT NOT NULL DEFAULT 'فنون الطهي المتكاملة',
      membership_code TEXT UNIQUE NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('member', 'moderator', 'owner')) DEFAULT 'member',
      password_hash TEXT NOT NULL,
      email_verified INTEGER NOT NULL DEFAULT 0,
      verification_token TEXT NOT NULL DEFAULT '',
      verification_expires_at TEXT NOT NULL DEFAULT '',
      training_hours INTEGER NOT NULL DEFAULT 0,
      joined_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('online', 'offline')),
      location TEXT NOT NULL DEFAULT '',
      duration TEXT NOT NULL,
      price INTEGER NOT NULL,
      short_desc TEXT NOT NULL,
      full_desc TEXT NOT NULL,
      image_url TEXT NOT NULL,
      instructor TEXT NOT NULL DEFAULT 'الشيف عبدالرحمن',
      level TEXT NOT NULL DEFAULT 'مبتدئ إلى محترف',
      seats_total INTEGER NOT NULL DEFAULT 16,
      seats_booked INTEGER NOT NULL DEFAULT 4,
      schedule_text TEXT NOT NULL,
      curriculum_json TEXT NOT NULL,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      content TEXT NOT NULL,
      image_url TEXT NOT NULL DEFAULT '',
      author_id INTEGER NOT NULL REFERENCES users(id),
      author_name TEXT NOT NULL,
      author_role TEXT NOT NULL CHECK (author_role IN ('owner', 'moderator')),
      likes_count INTEGER NOT NULL DEFAULT 0,
      views_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS post_likes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      visitor_key TEXT NOT NULL,
      UNIQUE(post_id, visitor_key)
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      student_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL CHECK (status IN ('pending', 'confirmed', 'cancelled')) DEFAULT 'pending',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS badges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      icon TEXT NOT NULL DEFAULT 'workspace_premium',
      tone TEXT NOT NULL DEFAULT 'primary',
      status TEXT NOT NULL CHECK (status IN ('earned', 'in_progress')) DEFAULT 'earned',
      progress_text TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS certificates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_title TEXT NOT NULL,
      course_type_label TEXT NOT NULL,
      serial_number TEXT UNIQUE NOT NULL,
      grade_text TEXT NOT NULL,
      issued_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      amount INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'ج.م',
      method TEXT NOT NULL CHECK (method IN ('card', 'vodafone_cash', 'instapay', 'cash_on_arrival')),
      status TEXT NOT NULL CHECK (status IN ('paid', 'pending_review', 'failed')) DEFAULT 'pending_review',
      transaction_ref TEXT NOT NULL,
      payer_phone TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  // Safe migrations for existing SQLite databases
  const userCols = db.prepare('PRAGMA table_info(users)').all() as { name: string }[];
  const colNames = new Set(userCols.map((c) => c.name));
  if (!colNames.has('email_verified')) {
    db.exec("ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 1;");
  }
  if (!colNames.has('verification_token')) {
    db.exec("ALTER TABLE users ADD COLUMN verification_token TEXT NOT NULL DEFAULT '';");
  }
  if (!colNames.has('verification_expires_at')) {
    db.exec("ALTER TABLE users ADD COLUMN verification_expires_at TEXT NOT NULL DEFAULT '';");
  }

  db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('vodafone_cash_number', '01206199678')").run();
  db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('instapay_handle', 'abdelrahmanelfeel255@instapay')").run();

  const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number };
  if (userCount.c > 0) return;

  // Seed default settings
  const insertSetting = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
  const defaultSettings: [string, string][] = [
    ['brand_name', 'مطبخ الشيف عبدالرحمن'],
    ['brand_subtitle', 'أكاديمية الطهي الاحترافي'],
    ['whatsapp_number', '201000000000'],
    ['currency', 'ج.م'],
    ['hero_title', 'طوّر مهاراتك العملية في مجال الطهي'],
    [
      'hero_subtitle',
      'دورات تدريبية مكثفة أونلاين وورش عمل حضورية في مطابخ مجهزة بالكامل، مع إشراف مباشر من الشيف عبدالرحمن وفريق الطهاة المحترفين.',
    ],
  ];
  for (const [k, v] of defaultSettings) insertSetting.run(k, v);

  // Seed Users
  const insertUser = db.prepare(`
    INSERT INTO users (name, email, phone, city, specialty, membership_code, role, password_hash, email_verified, training_hours, joined_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);

  const ownerRes = insertUser.run(
    'الشيف عبدالرحمن',
    'owner@chefabdelrahman.com',
    '+20 100 000 0001',
    'القاهرة',
    'المطبخ الشرقي والعالمي',
    'CHF-OWNER-01',
    'owner',
    hashPassword('Owner@2026'),
    0,
    '1 يناير 2026'
  );
  const ownerId = Number(ownerRes.lastInsertRowid);

  const modRes = insertUser.run(
    'الشيف سارة محمود',
    'mod@chefabdelrahman.com',
    '+20 100 000 0002',
    'الجيزة',
    'الحلويات والمخبوزات الفرنسية',
    'CHF-MOD-02',
    'moderator',
    hashPassword('Mod@2026'),
    0,
    '5 يناير 2026'
  );
  const modId = Number(modRes.lastInsertRowid);

  const memberRes = insertUser.run(
    'خالد عبد الله',
    'member@chefabdelrahman.com',
    '+20 101 234 5678',
    'القاهرة',
    'المشويات والمطبخ الشرقي',
    'CHF-2026-4812',
    'member',
    hashPassword('Member@2026'),
    84,
    '15 يناير 2026'
  );
  const memberId = Number(memberRes.lastInsertRowid);

  // Seed 6 Culinary Courses (3 Online, 3 Offline)
  const insertCourse = db.prepare(`
    INSERT INTO courses (
      slug, title, type, location, duration, price, short_desc, full_desc,
      image_url, instructor, level, seats_total, seats_booked, schedule_text, curriculum_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const coursesData = [
    {
      slug: 'oriental-grills-feasts',
      title: 'أسرار المطبخ الشرقي والولائم الكبرى',
      type: 'online',
      location: '',
      duration: '6 أسابيع',
      price: 1650,
      short_desc: 'إتقان تتبيلات اللحوم، الأرز البخاري والمندي، والصوصات الشرقية الأصيلة مع متابعة أسبوعية لأطباقك.',
      full_desc:
        'دبلومة شاملة عن بُعد تضعك على طريق الاحتراف في إعداد الولائم الشرقية والمصرية والشامية بمقادير موزونة بالجرام، مع أسرار التسوية البطيئة وتوازن البهارات وتقديم الأطباق بشكل فندقي.',
      image_url: '/images/course-oriental.jpg',
      instructor: 'الشيف عبدالرحمن',
      level: 'مبتدئ إلى محترف',
      seats_total: 60,
      seats_booked: 38,
      schedule_text: 'دروس مسجلة 4K + بث مباشر أسبوعي كل جمعة 8 م',
      curriculum: [
        {
          title: 'الوحدة 1: علم البهارات وتوازن النكهات الشرقية',
          duration: 'الأسبوع الأول',
          lessons: ['تحميص وطحن الخلطات السرية', 'أساسيات المرقة الغنية والصوصات', 'تجهيز محطة العمل (Mise en place)'],
          isFreePreview: true,
        },
        {
          title: 'الوحدة 2: اللحوم البطيئة والولائم',
          duration: 'الأسبوع الثاني - الرابع',
          lessons: ['كتف الضاني المشوي بالزعفران', 'المندي والكبسة بأسرار الفحم', 'طواجن العزومات الفاخرة'],
        },
        {
          title: 'الوحدة 3: التقديم الفندقي ومشروع التخرج',
          duration: 'الأسبوع الخامس - السادس',
          lessons: ['تنسيق السرفيس والـ Plating', 'حساب تكاليف الولائم والمشاريع المنزلية', 'تقييم مشروع التخرج ومنح الشهادة'],
        },
      ],
    },
    {
      slug: 'artisan-pastry-workshop',
      title: 'معسكر الحلويات الفرنسية والمخبوزات',
      type: 'offline',
      location: 'القاهرة — مطبخ المعادي التعليمي',
      duration: '4 أسابيع',
      price: 3200,
      short_desc: 'تدريب عملي حضوري خطوة بخطوة على الكرواسون، التارت الفرنسي، والجاناش مع خامات وأدوات كاملة.',
      full_desc:
        'ورشة عمل تطبيقية داخل استوديو المطبخ المجهز بأفران احترافية، يتدرب فيها كل مشترك على العجن، التوريق (Lamination)، ضبط درجات حرارة الشوكولاتة (Tempering)، والتزيين الاحترافي.',
      image_url: '/images/course-pastry.jpg',
      instructor: 'الشيف سارة محمود',
      level: 'متوسط',
      seats_total: 12,
      seats_booked: 9,
      schedule_text: 'حضوري • السبت والثلاثاء من 4 م إلى 8 م',
      curriculum: [
        {
          title: 'الأسبوع 1: عجائن التوريق والكرواسون',
          duration: 'جلستان عمليتان',
          lessons: ['اختيار الزبدة ونسبة الدهون', 'تقنية التوريق 27 طبقة', 'التخمير والخبز الذهبي'],
          isFreePreview: true,
        },
        {
          title: 'الأسبوع 2: التارت الفرنسي والكريمة',
          duration: 'جلستان عمليتان',
          lessons: ['عجينة البات سوكريه المثالية', 'كريم باتسيير والليمون ميرانج', 'تارت الشوكولاتة الداكنة'],
        },
        {
          title: 'الأسبوع 3-4: الماكارون وتجهيز منيو الكافيهات',
          duration: '4 جلسات',
          lessons: ['ضبط الميرانج الفرنسي والإيطالي', 'حشوات الجاناش والبرالين', 'اختبار عملي وشهادة حضور'],
        },
      ],
    },
    {
      slug: 'steak-sauces-mastery',
      title: 'احتراف الستيك والصوصات الكلاسيكية',
      type: 'online',
      location: '',
      duration: '5 أسابيع',
      price: 1450,
      short_desc: 'تعلّم اختيار قطعيات اللحم، درجات التسوية الدقيقة، وتحضير الصوصات الفرنسية الخمسة الأساسية.',
      full_desc:
        'مسار عملي أونلاين يركز على تقنيات الطهي بالحرارة العالية (Searing)، استخدام الكاست أيرون والـ Sous-vide المنزلي، وتحويل بواقي الطهي إلى صوصات غنية مثل الديمي جلاس والبوافر والبيرنيز.',
      image_url: '/images/course-grill.jpg',
      instructor: 'الشيف عبدالرحمن',
      level: 'جميع المستويات',
      seats_total: 50,
      seats_booked: 29,
      schedule_text: 'فيديوهات عالية الدقة + تطبيق عملي وتقييم',
      curriculum: [
        {
          title: 'الوحدة 1: تشريح قطعيات اللحم واختيارها',
          duration: 'الأسبوع الأول',
          lessons: ['الفرق بين الريب آي والفيليه والستريبلوين', 'التعتيق الجاف والرطب في المنزل', 'ضبط الملح والحرارة قبل الطهي'],
          isFreePreview: true,
        },
        {
          title: 'الوحدة 2: تقنيات التسوية والـ Pan Seared',
          duration: 'الأسبوع الثاني - الثالث',
          lessons: ['تفاعل ميلارد والقشرة المقرمشة', 'استخدام الزبدة والأعشاب (Basting)', 'درجات النضج من Rare إلى Well Done'],
        },
        {
          title: 'الوحدة 3: الصوصات الكلاسيكية والأطباق الجانبية',
          duration: 'الأسبوع الرابع - الخامس',
          lessons: ['صوص الفلفل الأسود والمشروم', 'صوص الديمي جلاس المختصر', 'البطاطس المهروسة الفاخرة والهليون المشوي'],
        },
      ],
    },
    {
      slug: 'chef-knife-foundations',
      title: 'ورشة أساسيات الشيف ومهارات السكين',
      type: 'offline',
      location: 'الإسكندرية — مركز سموحة للطهي',
      duration: '3 أسابيع',
      price: 2400,
      short_desc: 'تأسيس عملي للوقوف في المطبخ كمحترفين: مسكة السكين، التقطيع الدقيق، الشوربات، والصلصات.',
      full_desc:
        'نقطة الانطلاق المثالية لكل من يريد دخول عالم الطهي أو فتح مشروعه الخاص؛ تتعلم فيها سرعة وأمان استخدام السكين، تنظيم المطبخ، وإعداد القواعد الأساسية لكل الأطباق العالمية.',
      image_url: '/images/hero-kitchen.jpg',
      instructor: 'الشيف عبدالرحمن',
      level: 'مبتدئ',
      seats_total: 14,
      seats_booked: 11,
      schedule_text: 'حضوري • الأحد والأربعاء من 5 م إلى 9 م',
      curriculum: [
        {
          title: 'الأسبوع 1: تشريح السكاكين والتقطيعات الفرنسية',
          duration: 'جلستان عمليتان',
          lessons: ['شحذ السكاكين وصيانتها', 'تقطيع البرينواز والجيليان والشيفوناد', 'سلامة الغذاء ومنع التلوث المتبادل'],
          isFreePreview: true,
        },
        {
          title: 'الأسبوع 2-3: القواعد الخمسة والشوربات والباستا',
          duration: '4 جلسات',
          lessons: ['تحضير البويون الأبيض والبني', 'عجينة الباستا الطازجة باليد', 'تقديم طبق كامل في 45 دقيقة'],
        },
      ],
    },
    {
      slug: 'cloud-kitchen-business',
      title: 'إدارة المطابخ السحابية وتكاليف المنيو',
      type: 'online',
      location: '',
      duration: '4 أسابيع',
      price: 1200,
      short_desc: 'كيف تطلق مشروع أكل منزلي أو مطبخ سحابي ناجح: تسعير الوصفات، تقليل الهدر، والتغليف.',
      full_desc:
        'كورس عملي يجمع بين المطبخ والإدارة؛ يشرح بالأرقام والنماذج الجاهزة كيفية حساب تكلفة الطبق (Food Cost)، بناء منيو مربح، الحفاظ على جودة الأكل أثناء التوصيل، والتسويق البصري للأطباق.',
      image_url: '/images/course-oriental.jpg',
      instructor: 'الشيف عبدالرحمن',
      level: 'رواد الأعمال والطهاة',
      seats_total: 80,
      seats_booked: 44,
      schedule_text: 'أونلاين + ملفات Excel جاهزة للتسعير',
      curriculum: [
        {
          title: 'الوحدة 1: هندسة المنيو وحساب التكاليف',
          duration: 'الأسبوع 1 - 2',
          lessons: ['حساب الجرامات والهدر في الخامات', 'تحديد هامش الربح المستهدف', 'بناء وصفات معيارية (Standard Recipes)'],
          isFreePreview: true,
        },
        {
          title: 'الوحدة 2: التشغيل والتغليف والتوسع',
          duration: 'الأسبوع 3 - 4',
          lessons: ['تصميم خط التحضير السريع', 'اختيار خامات التغليف الحافظة للحرارة', 'إطلاق الحملة الأولى على السوشيال ميديا'],
        },
      ],
    },
    {
      slug: 'ramadan-italian-fusion',
      title: 'معسكر المطبخ الإيطالي والبيتزا النابوليتانا',
      type: 'offline',
      location: 'الشيخ زايد — استوديو أركان للطهي',
      duration: '3 أسابيع',
      price: 2950,
      short_desc: 'ورشة حضورية لتخمير عجينة البيتزا 48 ساعة، خبزها على حجر، وصناعة الريزوتو واللازانيا الطازجة.',
      full_desc:
        'تجربة عملية مكثفة داخل فرن البيتزا الحراري لتتعلم أسرار الدقيق الإيطالي (Tipo 00)، نسب الترطيب العالية، تحضير صوص السان مارزانو، و3 أنواع من الريزوتو والباستا اليدوية.',
      image_url: '/images/course-grill.jpg',
      instructor: 'الشيف سارة محمود',
      level: 'مبتدئ إلى متوسط',
      seats_total: 10,
      seats_booked: 7,
      schedule_text: 'حضوري • الخميس والجمعة من 3 م إلى 7 م',
      curriculum: [
        {
          title: 'الأسبوع 1: علم التخمير البطيء والبيتزا النابوليتانا',
          duration: 'جلستان عمليتان',
          lessons: ['حساب نسب الترطيب والخميرة', 'فرد العجينة باليد بدون نشابة', 'الخبز في أفران 450 درجة'],
          isFreePreview: true,
        },
        {
          title: 'الأسبوع 2-3: الباستا المحشوة والريزوتو والتيراميسو',
          duration: '4 جلسات',
          lessons: ['الرافيولي بالسبانخ والريكوتا', 'ريزوتو الفطر البري والزعفران', 'التيراميسو الكلاسيكي الأصلي'],
        },
      ],
    },
  ];

  for (const c of coursesData) {
    insertCourse.run(
      c.slug,
      c.title,
      c.type,
      c.location,
      c.duration,
      c.price,
      c.short_desc,
      c.full_desc,
      c.image_url,
      c.instructor,
      c.level,
      c.seats_total,
      c.seats_booked,
      c.schedule_text,
      JSON.stringify(c.curriculum),
      '2026-12-01'
    );
  }

  // Seed Blog Posts (Owner & Moderator only)
  const insertPost = db.prepare(`
    INSERT INTO posts (slug, title, category, excerpt, content, image_url, author_id, author_name, author_role, likes_count, views_count, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertPost.run(
    'new-cooking-studios-2026',
    'افتتاح استوديوهات التدريب الحضوري الجديدة وجدول دفعة الشتاء',
    'إعلان رسمي',
    'يسعدنا الإعلان عن تجهيز قاعتين جديدتين للتدريب العملي بالمعادي والشيخ زايد، مع توفير بث تفاعلي مسجل لجميع دورات الأونلاين.',
    `أهلاً بكل عشاق الطهي في عائلة مطبخ الشيف عبدالرحمن.\n\nبعد إقبالكم الكبير على الدورات السابقة، تم تجهيز استوديو المعادي واستوديو الشيخ زايد بأحدث محطات الطهي الفردية، بحيث يمتلك كل متدرب موقده وأدواته وخاماته الخاصة خلال الورش الحضورية.\n\nكما أضفنا في مسارات الأونلاين متابعة أسبوعية مباشرة لتصحيح تطبيقاتكم العملية ومنح شارات الإنجاز والشهادات المعتمدة فور اجتياز مشروع التخرج.\n\nيمكنكم الآن تصفح الدفعة الجديدة وحجز مقعدكم قبل اكتمال العدد.`,
    '/images/hero-kitchen.jpg',
    ownerId,
    'الشيف عبدالرحمن',
    'owner',
    148,
    1240,
    'منذ ساعتين'
  );

  insertPost.run(
    '5-secrets-crispy-croissant',
    '5 أسرار لنجاح توريق الكرواسون والحلويات الفرنسية في مطبخك',
    'نصائح المطبخ',
    'ضبط درجة حرارة الزبدة مقارنة بالعجين، وسر الراحة بين الطيّات هما الفارق الحقيقي بين معجنات عادية وكرواسون هش بطبقات ذهبية.',
    `كثير من المتدربين يسألون: لماذا تخرج الزبدة من العجين أثناء التوريق أو يصبح الكرواسون كثيفاً من الداخل؟\n\nإليك أهم 5 قواعد نطبقها في ورشتنا الحضورية:\n1. يجب أن تكون الزبدة باردة ومرنة في نفس الوقت (حوالي 14 درجة مئوية) وليست صلبة متكسرة.\n2. لا تهمل فترة راحة العجين في الثلاجة لمدة 45 دقيقة بين كل طيّة (Fold) والأخرى لتقليل توتر الجلوتين.\n3. استخدم دقيقاً قوياً بنسبة بروتين 12% فأكثر لتحمل طبقات التوريق.\n4. التخمير النهائي (Proofing) يحتاج رطوبة وحرارة معتدلة (26-27 درجة) حتى لا تذوب الزبدة قبل دخول الفرن.\n5. ادخل الصينية على فرن مسخن مسبقاً على 200 درجة مئوية أول 8 دقائق لتنفتح الطبقات فوراً.`,
    '/images/course-pastry.jpg',
    modId,
    'الشيف سارة محمود',
    'moderator',
    94,
    830,
    'أمس'
  );

  insertPost.run(
    'perfect-steak-crust-guide',
    'كيف تحصل على قشرة ستيك مقرمشة وعصارة كاملة بدون شواية؟',
    'وصفات الشيف',
    'طاسة الزهر (Cast Iron)، تجفيف سطح اللحم جيداً، وتقنية التسقية بالزبدة والثوم والروزماري في الدقائق الأخيرة.',
    `للحصول على نتيجة تضاهي مطاعم الستيك العالمية على بوتاجاز المنزل:\n\nأولاً: أخرج قطعة اللحم من الثلاجة قبل الطهي بـ 30 دقيقة وجففها تماماً بمناديل المطبخ؛ أي رطوبة على السطح تمنع التحمير وتحوّل الطهي إلى سلق بالبخار.\nثانياً: سخّن طاسة Cast Iron حتى يبدأ دخان خفيف بالظهور ثم أضف زيتاً عالي نقطة التدخين.\nثالثاً: في آخر دقيقتين، اخفض الحرارة وأضف مكعبين من الزبدة مع فصوص ثوم مهروسة وعود روزماري واسقِ اللحم باستمرار بالملعقة (Basting).\nرابعاً: اترك الستيك يرتاح 7 دقائق على شبكة قبل التقطيع للحفاظ على العصارة داخله.`,
    '/images/course-grill.jpg',
    ownerId,
    'الشيف عبدالرحمن',
    'owner',
    112,
    975,
    'منذ 3 أيام'
  );

  // Seed Badges for Member
  const insertBadge = db.prepare(`
    INSERT INTO badges (user_id, title, description, icon, tone, status, progress_text)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertBadge.run(memberId, 'شيف المسار الأول', 'إتمام أول دورة طهي بتقدير امتياز.', 'workspace_premium', 'primary', 'earned', 'مُنحت في 12 مارس 2026');
  insertBadge.run(memberId, 'متقن الصوصات والتتبيلات', 'تسليم 5 أطباق تطبيقية في مسار المطبخ الشرقي.', 'restaurant', 'secondary', 'earned', 'مُنحت في 28 مايو 2026');
  insertBadge.run(memberId, 'حضور الورش المباشرة', 'حضور معسكر الحلويات والمخبوزات بالمعادي.', 'groups', 'tertiary', 'earned', 'مُنحت في 10 أغسطس 2026');
  insertBadge.run(memberId, 'خريج الشيف المتكامل', 'أكمل دورة إضافية واحدة لفتح هذه الشارة.', 'military_tech', 'primary', 'in_progress', 'التقدم: 2 من 3 دورات');

  // Seed Certificates for Member
  const insertCert = db.prepare(`
    INSERT INTO certificates (user_id, course_title, course_type_label, serial_number, grade_text, issued_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertCert.run(memberId, 'أسرار المطبخ الشرقي والولائم الكبرى', 'أونلاين • 48 ساعة', 'CERT-90421', 'بتقدير ممتاز (96%)', '20 يونيو 2026');
  insertCert.run(memberId, 'معسكر الحلويات الفرنسية والمخبوزات', 'أوفلاين • المعادي', 'CERT-91804', 'بتقدير جيد جداً (91%)', '18 أغسطس 2026');

  // Seed sample bookings
  const insertBooking = db.prepare(`
    INSERT INTO bookings (course_id, user_id, student_name, phone, email, notes, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertBooking.run(1, memberId, 'خالد عبد الله', '+20 101 234 5678', 'member@chefabdelrahman.com', 'تم السداد والتفعيل', 'confirmed', '2026-11-28');
  insertBooking.run(2, memberId, 'خالد عبد الله', '+20 101 234 5678', 'member@chefabdelrahman.com', 'مجموعة المساء', 'pending', '2026-12-05');
}

export function getDb(): DatabaseSync {
  if (global.__chefDb) return global.__chefDb;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const db = new DatabaseSync(DB_PATH);
  initSchemaAndSeed(db);
  global.__chefDb = db;
  return db;
}

export function toPlain<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map((item) => ({ ...(item as Record<string, unknown>) })) as T;
  if (typeof value === 'object') return { ...(value as Record<string, unknown>) } as T;
  return value;
}

export function getSettingsMap(): Record<string, string> {
  const db = getDb();
  const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  return map;
}
