'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Navbar } from '@/components/Navbar';
import { AdminPlayersTab, PlayerRow } from '@/components/admin/AdminPlayersTab';
import { AdminCatalogTab, CatalogRow } from '@/components/admin/AdminCatalogTab';

export default function AdminPage() {
  const supabase = createClient();
  const router = useRouter();

  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [adminId, setAdminId] = useState('');
  const [coins, setCoins] = useState(0);
  const [tab, setTab] = useState<'players' | 'catalog'>('players');
  const [msg, setMsg] = useState<string | null>(null);
  const [players, setPlayers] = useState<Array<PlayerRow>>([]);
  const [catalog, setCatalog] = useState<Array<CatalogRow>>([]);

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }
    setAdminId(user.id);

    const [{ data: p }, { data: w }] = await Promise.all([
      supabase.from('user_profiles').select('role').eq('id', user.id).single(),
      supabase.from('wallets').select('coins').eq('user_id', user.id).single(),
    ]);

    if (w) setCoins(w.coins);
    const ok = p?.role === 'admin';
    setIsAdmin(ok);

    if (ok) {
      const [{ data: pl }, { data: cat }] = await Promise.all([
        supabase.from('user_profiles').select('id, username, avatar_url, level, rating, role, is_banned').order('created_at', { ascending: false }),
        supabase.from('items_catalog').select('id, name, base_price, image_url, is_in_shop').order('name'),
      ]);
      if (pl) setPlayers(pl as Array<PlayerRow>);
      if (cat) setCatalog(cat as Array<CatalogRow>);
    }
  }, [router, supabase]);

  useEffect(() => {
    load();
  }, [load]);

  if (isAdmin === null) return <div className="p-6 text-xs">Проверка прав доступа...</div>;
  if (!isAdmin) return <div className="p-6 text-xs text-red-600">Доступ запрещён</div>;

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] p-6 pb-20 max-w-6xl mx-auto">
      <Navbar coins={coins} isAdmin />

      <div className="flex flex-wrap justify-between items-center mb-6 gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Панель администратора</h1>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('players')}
            className={`px-3 py-1.5 text-xs rounded border ${tab === 'players' ? 'bg-[#222222] text-white' : 'border-[#E5E5E5]'}`}
          >
            Игроки и Аватарки ({players.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('catalog')}
            className={`px-3 py-1.5 text-xs rounded border ${tab === 'catalog' ? 'bg-[#222222] text-white' : 'border-[#E5E5E5]'}`}
          >
            Каталог и Награды ({catalog.length})
          </button>
        </div>
      </div>

      {msg && <div className="mb-4 p-3 bg-[#F5F5F5] border border-[#E5E5E5] rounded text-xs font-medium">{msg}</div>}

      {tab === 'players' ? (
        <AdminPlayersTab adminId={adminId} players={players} onRefresh={load} setMsg={setMsg} />
      ) : (
        <AdminCatalogTab adminId={adminId} players={players} catalog={catalog} onRefresh={load} setMsg={setMsg} />
      )}
    </div>
  );
}
