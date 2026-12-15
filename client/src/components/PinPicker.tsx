'use client';
import { useEffect, useRef } from 'react';
import { GoogleMap, MarkerF, useJsApiLoader } from '@react-google-maps/api';
import { useLang } from '@/lib/i18n';
import { MapPlaceholder } from './PropertyMap';

const KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;

export interface LatLng { lat: number; lng: number }
interface Props { value: LatLng; onChange: (v: LatLng) => void; height?: number }

function Inner({ value, onChange, height = 260 }: Props) {
  const { isLoaded } = useJsApiLoader({ id: 'taggi-maps', googleMapsApiKey: KEY as string });
  const { t } = useLang();
  const mapRef = useRef<google.maps.Map | null>(null);

  // When the chosen area changes, move the map to the new position.
  useEffect(() => { mapRef.current?.panTo(value); }, [value]);

  if (!isLoaded) return <div style={{ height }} className="flex items-center justify-center rounded-2xl bg-neutral-100 text-sm text-neutral-500">{t('loading')}</div>;

  const pick = (e: google.maps.MapMouseEvent) => {
    if (e.latLng) onChange({ lat: e.latLng.lat(), lng: e.latLng.lng() });
  };

  return (
    <GoogleMap
      mapContainerStyle={{ width: '100%', height, borderRadius: 16 }}
      center={value}
      zoom={14}
      onLoad={(m) => { mapRef.current = m; }}
      onClick={pick}
      options={{ streetViewControl: false, mapTypeControl: false, fullscreenControl: false }}
    >
      <MarkerF position={value} draggable onDragEnd={pick} />
    </GoogleMap>
  );
}

export default function PinPicker(props: Props) {
  if (!KEY) return <MapPlaceholder height={props.height ?? 260} />;
  return <Inner {...props} />;
}
