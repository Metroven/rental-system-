import type { Metadata } from 'next';
import { tsh } from '@/lib/format';
import { sized } from '@/lib/image';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

/** Gives WhatsApp (and other apps) a photo, title and price to show when a house link is shared. */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  try {
    const { id } = await params;
    const res = await fetch(`${API}/properties/${encodeURIComponent(id)}`, {
      next: { revalidate: 300 }, signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return {};
    const { property: p } = await res.json();
    const title = `${p.title} - ${tsh(p.rent)} ${p.rentPeriod === 'NIGHTLY' ? 'kwa usiku' : 'kwa mwezi'}`;
    const description = `${p.area}, ${p.city}. ${p.description}`.slice(0, 160);
    const cover: string | undefined = p.images?.[0]?.url;
    const images = cover ? [{ url: sized(cover, 1200, 'f_jpg,q_auto,c_fill,h_630') }] : undefined;
    return { title, description, openGraph: { title, description, siteName: 'Dalali Rentals', type: 'website', images } };
  } catch {
    return {}; // the page still works if the preview cannot be built
  }
}

export default function HouseLayout({ children }: { children: React.ReactNode }) {
  return children;
}
