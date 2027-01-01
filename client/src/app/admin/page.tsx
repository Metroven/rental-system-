'use client';
import Loader from '@/components/Loader';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { isFeatured, tsh } from '@/lib/format';
import { Key, useLang } from '@/lib/i18n';
import { AQUA, BarList, BLUE, ChartCard, ColumnChart, lastMonths, ORANGE, SplitBar, YELLOW } from '@/components/Charts';
import { sized } from '@/lib/image';
import { AdminProperty, AdminStats, AdminUser, Role } from '@/lib/types';
import { inputCls } from '@/lib/ui';

type Tab = 'overview' | 'listings' | 'users' | 'log';
const STATUSES = ['PENDING', 'AVAILABLE', 'RENTED', 'HIDDEN'] as const;
const ALL_STATUSES = [...STATUSES, 'BANNED'] as const;
const ROLES: Role[] = ['ADMIN', 'OWNER', 'CLIENT'];

const statusColor: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  AVAILABLE: 'bg-green-100 text-green-800',
  RENTED: 'bg-blue-100 text-blue-800',
  HIDDEN: 'bg-neutral-200 text-neutral-700',
  BANNED: 'bg-red-100 text-red-800',
};

export default function AdminPage() {
  const { t } = useLang();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('overview');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && !user) router.replace('/login?next=/admin');
  }, [loading, user, router]);

  if (loading || !user) return <main className="p-6 text-center text-neutral-400"><Loader /></main>;
  if (user.role !== 'ADMIN') return <main className="mx-auto max-w-sm px-6 pt-16 text-center text-neutral-600">{t('adminOnly')}</main>;

  const tabBtn = (k: Tab, label: string) => (
    <button key={k} onClick={() => setTab(k)}
      className={`min-w-0 flex-auto rounded-full px-1.5 py-2 text-xs font-medium sm:text-sm ${tab === k ? 'bg-black text-white' : 'text-neutral-600'}`}>
      {label}
    </button>
  );

  return (
    <main className="mx-auto max-w-4xl px-5 pt-6">
      <h1 className="text-2xl font-bold">{t('adminDashboard')}</h1>
      <div className="mt-4 flex rounded-full bg-neutral-100 p-1">
        {tabBtn('overview', t('overview'))}
        {tabBtn('listings', t('listings'))}
        {tabBtn('users', t('users'))}
        {tabBtn('log', t('activityLog'))}
      </div>
      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="mt-5">
        {tab === 'overview' && <Overview onError={setError} />}
        {tab === 'listings' && <Listings onError={setError} />}
        {tab === 'users' && <Users selfId={user.id} onError={setError} />}
        {tab === 'log' && <ActivityLog onError={setError} />}
        <Link href="/admin/reports" className="mt-3 block text-sm font-medium text-red-600 underline">{t('reports')}</Link>
      </div>
    </main>
  );
}

// ---------------- Log of admin actions ----------------
interface LogEntry { id: string; adminName: string; action: string; target: string; details: string; createdAt: string }

function ActivityLog({ onError }: { onError: (m: string) => void }) {
  const { t, lang } = useLang();
  const [items, setItems] = useState<LogEntry[] | null>(null);
  useEffect(() => {
    api<{ items: LogEntry[] }>('/admin/log').then((r) => setItems(r.items)).catch((e) => onError(errorMessage(e)));
  }, [onError]);
  if (!items) return <Loader />;
  if (!items.length) return <p className="text-sm text-neutral-400">{t('noActivity')}</p>;
  return (
    <ul className="divide-y divide-neutral-100 rounded-2xl bg-white px-4">
      {items.map((x) => (
        <li key={x.id} className="py-3 text-sm">
          <p className="font-semibold">{t(('log_' + x.action) as Key)}</p>
          <p className="break-words">{x.target}{x.details ? ` · ${x.details}` : ''}</p>
          <p className="text-xs text-neutral-500">{x.adminName} · {new Date(x.createdAt).toLocaleString(lang === 'sw' ? 'sw-TZ' : 'en-GB')}</p>
        </li>
      ))}
    </ul>
  );
}

// ---------------- Overview ----------------
function Overview({ onError }: { onError: (m: string) => void }) {
  const { t, lang } = useLang();
  const [s, setS] = useState<AdminStats | null>(null);
  useEffect(() => {
    api<AdminStats>('/admin/stats').then(setS).catch((e) => onError(errorMessage(e)));
  }, [onError]);
  if (!s) return <Loader />;

  const cards: [Key, number][] = [
    ['statUsers', s.users.total], ['statHouses', s.houses.total], ['statPending', s.houses.pending],
    ['statInquiries', s.inquiries], ['statSaved', s.saved],
  ];
  const months = lastMonths(6, lang);
  const perMonth = (field: 'users' | 'houses') => months.map((m) => ({
    label: m.label, value: s.monthly?.find((x) => x.month === m.key)?.[field] ?? 0,
  }));
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-neutral-100 bg-white p-4 shadow-sm">
            <p className="text-3xl font-extrabold">{v}</p>
            <p className="mt-1 text-sm text-neutral-500">{t(k)}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {s.monthly && (
          <>
            <ChartCard title={t('chartNewUsers')} hint={t('chartTapHint')}><ColumnChart data={perMonth('users')} /></ChartCard>
            <ChartCard title={t('chartNewHouses')} hint={t('chartTapHint')}><ColumnChart data={perMonth('houses')} /></ChartCard>
          </>
        )}
        <ChartCard title={t('chartStatus')}>
          <SplitBar parts={[
            { label: t('statAvailable'), value: s.houses.available, color: BLUE },
            { label: t('statRented'), value: s.houses.rented, color: ORANGE },
            { label: t('statPending'), value: s.houses.pending, color: AQUA },
            { label: t('chartHiddenBanned'), value: s.houses.total - s.houses.available - s.houses.rented - s.houses.pending, color: YELLOW },
          ]} />
        </ChartCard>
        <ChartCard title={t('chartUsers')}>
          <SplitBar parts={[
            { label: t('statClients'), value: s.users.clients, color: BLUE },
            { label: t('statOwners'), value: s.users.owners, color: ORANGE },
            { label: t('chartAdmins'), value: s.users.admins, color: AQUA },
          ]} />
        </ChartCard>
        {!!s.byCity?.length && (
          <ChartCard title={t('chartByRegion')}><BarList items={s.byCity.map((c) => ({ label: c.label, value: c.count }))} /></ChartCard>
        )}
        {!!s.byType?.length && (
          <ChartCard title={t('chartByType')}><BarList items={s.byType.map((c) => ({ label: t(c.label), value: c.count }))} /></ChartCard>
        )}
      </div>
    </div>
  );
}

function Listings({ onError }: { onError: (m: string) => void }) {
  const { t } = useLang();
  const [filter, setFilter] = useState<string>('');
  const [items, setItems] = useState<AdminProperty[] | null>(null);

  const load = useCallback(() => {
    api<{ items: AdminProperty[] }>('/admin/properties' + (filter ? `?status=${filter}` : ''))
      .then((r) => setItems(r.items))
      .catch((e) => onError(errorMessage(e)));
  }, [filter, onError]);
  useEffect(() => { load(); }, [load]);

  const setStatus = async (id: string, status: string) => {
    try {
      await api(`/properties/${id}/status`, { method: 'PATCH', body: { status } });
      onError('');
      load();
    } catch (e) { onError(errorMessage(e)); }
  };

  const promote = async (id: string, days: number) => {
    if (!window.confirm(days ? `${t('confirmPromote')} (${days} ${t('days')})` : t('confirmStopPromote'))) return;
    try {
      await api(`/properties/${id}/feature`, { method: 'PATCH', body: { days } });
      onError('');
      load();
    } catch (e) { onError(errorMessage(e)); }
  };

  const ban = async (id: string) => {
    const reason = window.prompt(t('banReason'))?.trim();
    if (!reason) return;
    try {
      await api(`/properties/${id}/status`, { method: 'PATCH', body: { status: 'BANNED', reason } });
      onError('');
      load();
    } catch (e) { onError(errorMessage(e)); }
  };

  const chip = (active: boolean) => `shrink-0 rounded-full px-4 py-1.5 text-sm font-medium ${active ? 'bg-taggi text-black' : 'bg-neutral-100 text-neutral-600'}`;

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto pb-2">
        <button className={chip(filter === '')} onClick={() => setFilter('')}>{t('all')}</button>
        {ALL_STATUSES.map((s) => <button key={s} className={chip(filter === s)} onClick={() => setFilter(s)}>{t(('st_' + s) as Key)}</button>)}
      </div>
      {items === null ? <Loader />
        : items.length === 0 ? <p className="py-10 text-center text-neutral-400">{t('noResults')}</p>
        : (
          <div className="mt-2 space-y-3">
            {items.map((p) => (
              <div key={p.id} className="flex gap-3 rounded-2xl border border-neutral-100 bg-white p-3 shadow-sm">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-neutral-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.images[0] && <img src={sized(p.images[0].url, 200)} alt="" loading="lazy" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-semibold">{p.title}</p>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${statusColor[p.status ?? ''] ?? ''}`}>{t(('st_' + p.status) as Key)}</span>
                  </div>
                  <p className="truncate text-sm text-neutral-500">{p.area} · {tsh(p.rent)} · {t('owner')}: {p.owner.name}</p>
                  {isFeatured(p) && <p className="mt-1 text-sm font-medium text-amber-700">★ {t('promotedUntil')} {new Date(p.featuredUntil!).toLocaleDateString('en-GB')}</p>}
                  {p.banReason && <p className="mt-1 text-sm text-red-700">{p.banReason}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {p.status === 'BANNED' ? (
                      <button onClick={() => setStatus(p.id, 'HIDDEN')} className="rounded-full border border-neutral-200 px-3 py-1.5 text-sm">{t('unban')}</button>
                    ) : (
                      <>
                        <select value={p.status} onChange={(e) => setStatus(p.id, e.target.value)} className="rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-sm">
                          {STATUSES.map((s) => <option key={s} value={s}>{t(('st_' + s) as Key)}</option>)}
                        </select>
                        <button onClick={() => ban(p.id)} className="rounded-full bg-red-600 px-3 py-1.5 text-sm font-medium text-white">{t('ban')}</button>
                      </>
                    )}
                    {p.status === 'AVAILABLE' && (
                      <select value="" onChange={(e) => e.target.value && promote(p.id, Number(e.target.value))} aria-label={t('promote')}
                        className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-sm font-medium">
                        <option value="">★ {t('promote')}</option>
                        {[7, 14, 30, 90].map((d) => <option key={d} value={d}>{d} {t('days')}</option>)}
                      </select>
                    )}
                    {isFeatured(p) && <button onClick={() => promote(p.id, 0)} className="text-sm text-red-600 underline">{t('stopPromote')}</button>}
                    <Link href={`/properties/${p.id}`} className="text-sm underline">{t('view')}</Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
    </div>
  );
}

// ---------------- Users ----------------
function Users({ selfId, onError }: { selfId: string; onError: (m: string) => void }) {
  const { t } = useLang();
  const [q, setQ] = useState('');
  const [items, setItems] = useState<AdminUser[] | null>(null);

  const load = useCallback((query: string) => {
    api<{ items: AdminUser[] }>('/admin/users' + (query ? `?q=${encodeURIComponent(query)}` : ''))
      .then((r) => setItems(r.items))
      .catch((e) => onError(errorMessage(e)));
  }, [onError]);
  useEffect(() => {
    const timer = setTimeout(() => load(q.trim()), 300);
    return () => clearTimeout(timer);
  }, [q, load]);

  const setRole = async (id: string, role: Role) => {
    try {
      await api(`/admin/users/${id}/role`, { method: 'PATCH', body: { role } });
      onError('');
      load(q.trim());
    } catch (e) { onError(errorMessage(e)); }
  };

  const toggleVerified = async (id: string, verified: boolean) => {
    try {
      await api(`/admin/users/${id}/verified`, { method: 'PATCH', body: { verified } });
      setItems((list) => list && list.map((u) => (u.id === id ? { ...u, verified } : u)));
      onError('');
    } catch (e) { onError(errorMessage(e)); }
  };

  return (
    <div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchUsers')} className={inputCls} />
      {items === null ? <Loader /> : (
        <div className="mt-3 space-y-2">
          {items.map((u) => (
            <div key={u.id} className="flex items-center justify-between gap-3 rounded-2xl border border-neutral-100 bg-white p-3 shadow-sm">
              <div className="min-w-0">
                <p className="truncate font-semibold">{u.name} {u.id === selfId && <span className="text-xs font-normal text-neutral-400">({t('youLabel')})</span>}</p>
                <p className="truncate text-sm text-neutral-500">{u.email}{u.phone ? ` · +${u.phone}` : ''}</p>
                <p className="text-xs text-neutral-400">{t('housesCount')}: {u._count.properties}</p>
              </div>
              {u.id !== selfId && <Link href={`/messages/${u.id}`} className="ml-auto shrink-0 text-sm underline">{t('chatSend')}</Link>}
              {u.role === 'OWNER' && (
                <button onClick={() => toggleVerified(u.id, !u.verified)} className="shrink-0 text-sm underline">
                  {u.verified ? '✓ ' + t('unverify') : t('verify')}
                </button>
              )}
              <select value={u.role} disabled={u.id === selfId} onChange={(e) => setRole(u.id, e.target.value as Role)}
                className="shrink-0 rounded-lg border border-neutral-200 bg-white px-2 py-1.5 text-sm disabled:opacity-50">
                {ROLES.map((r) => <option key={r} value={r}>{t(('role_' + r) as Key)}</option>)}
              </select>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
