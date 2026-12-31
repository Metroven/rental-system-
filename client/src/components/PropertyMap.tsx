'use client';
import Loader from '@/components/Loader';
import { GoogleMap, MarkerF, useJsApiLoader } from '@react-google-maps/api';
import { useLang } from '@/lib/i18n';
import { DAR_CENTER } from '@/lib/areas';

export interface MapItem { id: string; title: string; lat: number; lng: number }

const KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;

export function MapPlaceholder({ height }: { height: number }) {
  const { t } = useLang();
  return (
    <div style={{ height }} className="flex items-center justify-center rounded-2xl bg-neutral-100 px-6 text-center text-sm text-neutral-500">
      {t('mapUnavailable')}
    </div>
  );
}

function Inner({ items, height, zoom, onMarkerClick }: Props & { zoom: number }) {
  const { isLoaded } = useJsApiLoader({ id: 'taggi-maps', googleMapsApiKey: KEY as string });
  const { t } = useLang();
  if (!isLoaded) return <div style={{ height }} className="flex items-center justify-center rounded-2xl bg-neutral-100 text-sm text-neutral-500"><Loader /></div>;
  const center = items.length === 1 ? { lat: items[0].lat, lng: items[0].lng } : items.length > 1 ? { lat: items[0].lat, lng: items[0].lng } : DAR_CENTER;
  return (
    <GoogleMap
      mapContainerStyle={{ width: '100%', height, borderRadius: 16 }}
      center={center}
      zoom={zoom}
      options={{ streetViewControl: false, mapTypeControl: false, fullscreenControl: false }}
    >
      {items.map((p) => (
        <MarkerF key={p.id} position={{ lat: p.lat, lng: p.lng }} title={p.title} onClick={onMarkerClick ? () => onMarkerClick(p.id) : undefined} />
      ))}
    </GoogleMap>
  );
}

interface Props {
  items: MapItem[];
  height?: number;
  zoom?: number;
  onMarkerClick?: (id: string) => void;
}

export default function PropertyMap({ items, height = 260, zoom, onMarkerClick }: Props) {
  if (!KEY) return <MapPlaceholder height={height} />;
  return <Inner items={items} height={height} zoom={zoom ?? (items.length === 1 ? 15 : 11)} onMarkerClick={onMarkerClick} />;
}
