import type { Metadata, Viewport } from 'next';
import './globals.css';
import Providers from '@/components/Providers';
import BottomNav from '@/components/BottomNav';

export const metadata: Metadata = { title: 'Taggi', description: 'Tafuta na panga nyumba kwa urahisi' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#F9C80E' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sw">
      <body className="min-h-screen bg-white pb-20 text-neutral-900">
        <Providers>
          {children}
          <BottomNav />
        </Providers>
      </body>
    </html>
  );
}
