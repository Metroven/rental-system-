import type { Metadata, Viewport } from 'next';
import './globals.css';
import Providers from '@/components/Providers';
import BottomNav from '@/components/BottomNav';

export const metadata: Metadata = { title: 'Dalali Rentals', description: 'Tafuta na panga nyumba kwa urahisi',
  appleWebApp: { capable: true, title: 'Dalali' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f5f5f7', viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sw">
      <body className="min-h-screen bg-[#f5f5f7] pb-28 text-[#1d1d1f]">
        <Providers>
          {children}
          <BottomNav />
        </Providers>
      </body>
    </html>
  );
}
