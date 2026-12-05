import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Insani · إنساني | Human Dignity, Mutual Aid & Well-Being',
  description: 'A unified platform bridging humanitarian relief, mindful inner peace, and community mutual aid.',
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className="min-h-screen flex flex-col bg-zinc-50 text-zinc-900 selection:bg-emerald-100 selection:text-emerald-900">
        {children}
      </body>
    </html>
  );
}
