import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'مطبخ الشيف عبدالرحمن — كورسات الطهي والمدونة',
  description:
    'أكاديمية مطبخ الشيف عبدالرحمن لتعليم فنون الطهي أونلاين وأوفلاين، مع مدونة وصفات الشيف وبوابة الأعضاء والشهادات المعتمدة.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@600;700;800&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="bg-surface text-on-surface font-body antialiased selection:bg-primary selection:text-on-primary">
        {children}
      </body>
    </html>
  );
}
