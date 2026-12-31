'use client';
import Loader from '@/components/Loader';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import HouseForm from '@/components/HouseForm';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useLang } from '@/lib/i18n';
import { PropertyDetail } from '@/lib/types';

export default function EditHousePage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useLang();
  const { user, loading } = useAuth();
  const [house, setHouse] = useState<PropertyDetail | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (loading) return;
    api<{ property: PropertyDetail }>('/properties/' + id)
      .then((r) => setHouse(r.property))
      .catch((e) => setError(errorMessage(e)));
  }, [id, loading, user?.id]);

  if (error) return <main className="p-6 text-center text-red-600">{error}</main>;
  if (!house) return <main className="p-6 text-center text-neutral-400"><Loader /></main>;
  if (user && user.role !== 'ADMIN' && user.id !== house.owner.id) {
    return <main className="p-6 text-center text-neutral-600">{t('ownersOnly')}</main>;
  }
  return <HouseForm house={house} />;
}
