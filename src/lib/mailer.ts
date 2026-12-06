import nodemailer from 'nodemailer';

export interface SendVerificationResult {
  sentViaSmtp: boolean;
  verifyUrl: string;
}

export async function sendVerificationEmail(
  toEmail: string,
  userName: string,
  token: string,
  baseUrl?: string
): Promise<SendVerificationResult> {
  const origin = baseUrl || process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
  const verifyUrl = `${origin}/verify-email?token=${encodeURIComponent(token)}`;

  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    console.log(`[Email Verification - Local Mode] To: ${toEmail} | Link: ${verifyUrl}`);
    return { sentViaSmtp: false, verifyUrl };
  }

  const port = Number(process.env.SMTP_PORT || 587);
  const from = process.env.SMTP_FROM || `"مطبخ الشيف عبدالرحمن" <${user}>`;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  await transporter.sendMail({
    from,
    to: toEmail,
    subject: 'تفعيل حسابك في مطبخ الشيف عبدالرحمن',
    html: `
      <div dir="rtl" style="font-family: Arial, sans-serif; background:#090D16; color:#F8FAFC; padding:32px; border-radius:12px;">
        <h2 style="color:#7C3AED;">أهلاً بك ${userName} في مطبخ الشيف عبدالرحمن</h2>
        <p style="color:#94A3B8; font-size:15px;">شكراً لتسجيلك معنا. لتفعيل حسابك والوصول إلى الكورسات ومقالات المدونة، اضغط على الزر التالي:</p>
        <p style="margin:24px 0;">
          <a href="${verifyUrl}" style="background:#10B981; color:#090D16; padding:12px 24px; border-radius:8px; text-decoration:none; font-weight:bold;">
            تفعيل الحساب الآن
          </a>
        </p>
        <p style="color:#64748B; font-size:13px;">الرابط صالح لمدة 24 ساعة. إذا لم تقم بالتسجيل، يمكنك تجاهل هذه الرسالة.</p>
      </div>
    `,
  });

  return { sentViaSmtp: true, verifyUrl };
}
