'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

interface ItemInstance {
  id: string;
  items_catalog: {
    name: string;
    image_url: string;
    rarities: { slug: string; name_ru: string; color_hex: string };
  };
}

export default function UpgradePage() {
  const supabase = createClient();
  const router = useRouter();
  const [items, setItems] = useState<ItemInstance[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [coins, setCoins] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [outcome, setOutcome] = useState<{ result: string; reward_name: string | null } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.push('/login');

    const [{ data: w }, { data: inv }] = await Promise.all([
      supabase.from('wallets').select('coins').eq('user_id', user.id).single(),
      supabase
        .from('item_instances')
        .select('id, items_catalog(name, image_url, rarities(slug, name_ru, color_hex))')
        .eq('owner_id', user.id)
        .eq('status', 'available'),
    ]);

    if (w) setCoins(w.coins);
    if (inv) {
      const eligible = (inv as unknown as ItemInstance[]).filter(
        (i) => !['epic', 'legendary'].includes(i.items_catalog.rarities.slug)
      );
      setItems(eligible);
      setSelectedId(eligible[0]?.id || '');
    }
  };

  useEffect(() => { load(); }, []);

  const handleUpgrade = async () => {
    if (!selectedId) return;
    setSpinning(true);
    setOutcome(null);
    setError(null);

    try {
      const res = await fetch('/api/upgrade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instanceId: selectedId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setTimeout(() => {
        setOutcome(data);
        setSpinning(false);
        load();
      }, 900);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Ошибка апгрейда');
      setSpinning(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] p-6 max-w-6xl mx-auto">
      <header className="flex justify-between items-center border-b border-[#E5E5E5] pb-4 mb-6">
        <div className="flex gap-6 items-center">
          <span className="font-bold text-lg">STYLE RIVALS</span>
          <Link href="/shop" className="text-sm text-[#777777] hover:text-[#111111]">Магазин</Link>
          <Link href="/wardrobe" className="text-sm text-[#777777] hover:text-[#111111]">Гардероб</Link>
          <Link href="/outfit-builder" className="text-sm text-[#777777] hover:text-[#111111]">Конструктор</Link>
          <Link href="/battles" className="text-sm text-[#777777] hover:text-[#111111]">Батлы</Link>
          <Link href="/repair" className="text-sm text-[#777777] hover:text-[#111111]">Ремонт</Link>
          <Link href="/upgrade" className="text-sm font-semibold underline">Апгрейд</Link>
                    <Link href="/marketplace" className="text-sm text-[#777777] hover:text-[#111111]">Маркетплейс</Link>
          <Link href="/profile" className="text-sm text-[#777777] hover:text-[#111111]">Профиль</Link>
        </div>
        <div className="px-3 py-1 bg-[#F5F5F5] border border-[#E5E5E5] rounded text-sm font-medium">
          {coins} COINS
        </div>
      </header>

      <h1 className="text-xl font-bold mb-2">Upgrade Вещей</h1>
      <p className="text-xs text-[#777777] mb-6">Шансы: 70% Сгорание вещи • 25% Эпическая вещь • 5% Легендарная вещь (Стоимость: 100 COINS)</p>

      {error && <div className="mb-4 p-3 bg-red-50 text-red-700 border border-red-200 rounded text-sm">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border border-[#E5E5E5] rounded-lg p-5">
          <h2 className="font-bold text-sm mb-3">Выбери вещь для риска</h2>
          {items.length === 0 ? (
            <p className="text-xs text-[#777777]">Нет подходящих вещей. Купи обычную или редкую вещь в магазине.</p>
          ) : (
            <div className="space-y-2 mb-6">
              {items.map((inst) => (
                <div
                  key={inst.id}
                  onClick={() => setSelectedId(inst.id)}
                  className={`p-3 border rounded cursor-pointer flex items-center gap-3 ${
                    selectedId === inst.id ? 'border-[#222222] bg-[#F5F5F5]' : 'border-[#E5E5E5]'
                  }`}
                >
                  <img src={inst.items_catalog.image_url} alt={inst.items_catalog.name} className="w-12 h-12 object-contain bg-white border border-[#E5E5E5] rounded" />
                  <div>
                    <div className="text-sm font-medium">{inst.items_catalog.name}</div>
                    <div className="text-xs" style={{ color: inst.items_catalog.rarities.color_hex }}>
                      {inst.items_catalog.rarities.name_ru}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            onClick={handleUpgrade}
            disabled={spinning || !selectedId}
            className="w-full bg-[#222222] text-white text-sm py-3 rounded hover:bg-[#111111] disabled:opacity-40"
          >
            {spinning ? 'Крутим барабан...' : 'Запустить Upgrade (100 COINS)'}
          </button>
        </div>

        <div className="border border-[#E5E5E5] rounded-lg p-5 flex flex-col justify-center items-center text-center">
          <div className="w-48 h-48 rounded-full border-4 border-[#222222] flex flex-col items-center justify-center mb-4">
            <div className="text-xs text-[#777777]">EPIC 25%</div>
            <div className="text-sm font-bold my-1">{spinning ? '...' : 'UPGRADE'}</div>
            <div className="text-xs text-[#D97706] font-semibold">LEGENDARY 5%</div>
          </div>

          {outcome && (
            <div className="mt-2">
              {outcome.result === 'failed' ? (
                <div className="text-red-700 font-bold text-base">НЕУДАЧА — Вещь сгорела</div>
              ) : (
                <div className="text-green-700 font-bold text-base">
                  УСПЕХ ({outcome.result.toUpperCase()})! Получена вещь: {outcome.reward_name}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
