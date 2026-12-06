export interface CourseCurriculumModule {
  title: string;
  duration: string;
  lessons: string[];
  isFreePreview?: boolean;
}

export interface CourseRecord {
  id: number;
  slug: string;
  title: string;
  type: 'online' | 'offline';
  location: string;
  duration: string;
  price: number;
  short_desc: string;
  full_desc: string;
  image_url: string;
  instructor: string;
  level: string;
  seats_total: number;
  seats_booked: number;
  schedule_text: string;
  curriculum_json: string;
  is_published: number;
  created_at: string;
}

export interface PostRecord {
  id: number;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  content: string;
  image_url: string;
  author_id: number;
  author_name: string;
  author_role: 'owner' | 'moderator';
  likes_count: number;
  views_count: number;
  created_at: string;
  liked_by_me?: boolean;
}

export interface BookingRecord {
  id: number;
  course_id: number;
  course_title?: string;
  course_type?: string;
  course_price?: number;
  user_id: number | null;
  student_name: string;
  phone: string;
  email: string;
  notes: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  created_at: string;
}

export interface BadgeRecord {
  id: number;
  user_id: number;
  title: string;
  description: string;
  icon: string;
  tone: 'primary' | 'secondary' | 'tertiary';
  status: 'earned' | 'in_progress';
  progress_text: string;
}

export interface CertificateRecord {
  id: number;
  user_id: number;
  course_title: string;
  course_type_label: string;
  serial_number: string;
  grade_text: string;
  issued_at: string;
}

export interface PaymentRecord {
  id: number;
  booking_id: number;
  user_id: number | null;
  amount: number;
  currency: string;
  method: 'card' | 'vodafone_cash' | 'instapay' | 'cash_on_arrival';
  status: 'paid' | 'pending_review' | 'failed';
  transaction_ref: string;
  payer_phone: string;
  created_at: string;
  course_title?: string;
  student_name?: string;
}

export function slugifyArabicOrLatin(input: string): string {
  const base = input
    .trim()
    .toLowerCase()
    .replace(/[^\u0600-\u06FFa-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 48);
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${base || 'item'}-${rand}`;
}
