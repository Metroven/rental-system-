'use client';
import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useLang } from '@/lib/i18n';
import { shrink, sized } from '@/lib/image';
import { PropertyDetail } from '@/lib/types';

type Photo = PropertyDetail['images'][number];
const MAX_PHOTOS = 8;

interface Props {
  propertyId: string;
  images: Photo[];
  onChange: (images: Photo[]) => void;
}

export default function PhotoManager({ propertyId, images, onChange }: Props) {
  const { t } = useLang();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const add = async (input: HTMLInputElement) => {
    const files = Array.from(input.files ?? []);
    input.value = ''; // so the same file can be picked again
    if (files.length === 0) return;
    if (images.length + files.length > MAX_PHOTOS) return setError(t('maxPhotos'));
    setBusy(true); setError('');
    try {
      const small = await Promise.all(files.map((f) => shrink(f)));
      if (small.some((f) => f.size > 5 * 1024 * 1024)) return setError(t('photoTooBig'));
      const fd = new FormData();
      small.forEach((f) => fd.append('images', f));
      const r = await api<{ images: Photo[] }>(`/properties/${propertyId}/images`, { form: fd });
      onChange(r.images);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (imageId: string) => {
    if (!window.confirm(t('confirmDeletePhoto'))) return;
    setBusy(true); setError('');
    try {
      await api(`/properties/${propertyId}/images/${imageId}`, { method: 'DELETE' });
      // reload so the new cover photo (chosen by the server) comes first
      const r = await api<{ property: PropertyDetail }>('/properties/' + propertyId);
      onChange(r.property.images);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h2 className="mb-2 font-semibold">{t('managePhotos')} ({images.length}/{MAX_PHOTOS})</h2>
      <div className="flex flex-wrap gap-3">
        {images.map((im) => (
          <div key={im.id} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={sized(im.url, 200)} alt="" className="h-20 w-20 rounded-lg object-cover" />
            <button type="button" disabled={busy} onClick={() => remove(im.id)} aria-label={t('deletePhoto')}
              className="absolute -right-2 -top-2 h-6 w-6 rounded-full bg-black text-sm text-white disabled:opacity-50">×</button>
          </div>
        ))}
        {images.length < MAX_PHOTOS && (
          <label className="flex h-20 w-20 cursor-pointer items-center justify-center rounded-lg border border-dashed border-neutral-300 bg-neutral-50 text-center text-xs text-neutral-600">
            {busy ? t('saving') : '+ ' + t('addPhotos')}
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} className="hidden"
              onChange={(e) => add(e.target)} />
          </label>
        )}
      </div>
      {error && <p className="mt-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    </div>
  );
}
