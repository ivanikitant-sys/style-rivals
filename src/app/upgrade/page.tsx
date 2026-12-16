'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Navbar } from '@/components/Navbar';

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
  const [sp, setSp] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);

  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [outcome, setOutcome] = useState<{ result: string; reward_name: string | null } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.push('/login');

    const [{ data: w }, { data: p }, { data: inv }] = await Promise.all([
      supabase.from('wallets').select('coins, style_points').eq('user_id', user.id).single(),
      supabase.from('user_profiles').select('role').eq('id', user.id).single(),
      supabase
        .from('item_instances')
        .select('id, items_catalog(name, image_url, rarities(slug, name_ru, color_hex))')
        .eq('owner_id', user.id)
        .eq('status', 'available'),
    ]);

    if (w) {
      setCoins(w.coins);
      setSp(w.style_points);
    }
    if (p) setIsAdmin(p.role === 'admin');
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
    if (!selectedId || spinning) return;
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

      // Вычисляем угол остановки колеса под выпавший серверный сектор
      let targetAngle = 120; // Сектор 70% (сгорание)
      if (data.result === 'epic') targetAngle = 305; // Сектор 25% (Epic)
      if (data.result === 'legendary') targetAngle = 352; // Сектор 5% (Legendary)

      const nextRotation = rotation + 1440 + (360 - (rotation % 360)) + (360 - targetAngle);
      setRotation(nextRotation);

      setTimeout(async () => {
        setOutcome(data);
        setSpinning(false);
        await load();
      }, 2600);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Ошибка апгрейда');
      setSpinning(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] p-6 pb-20 max-w-6xl mx-auto">
      <Navbar coins={coins} sp={sp} isAdmin={isAdmin} />

      <h1 className="text-2xl font-bold tracking-tight mb-1">Upgrade Вещей</h1>
      <p className="text-xs text-[#777777] mb-6">
        Шансы: 70% Сгорание вещи • 25% Эпическая вещь • 5% Легендарная вещь (Стоимость запуска: 100 COINS)
      </p>

      {error && <div className="mb-4 p-3 bg-red-50 text-red-700 border border-red-200 rounded text-xs">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border border-[#E5E5E5] rounded-lg p-5">
          <h2 className="font-bold text-sm mb-3">1. Выберите предмет для улучшения</h2>
          {items.length === 0 ? (
            <p className="text-xs text-[#777777]">Нет подходящих вещей. Купите обычную или редкую вещь в Магазине.</p>
          ) : (
            <div className="space-y-2 mb-6 max-h-80 overflow-y-auto">
              {items.map((inst) => (
                <div
                  key={inst.id}
                  onClick={() => !spinning && setSelectedId(inst.id)}
                  className={`p-3 border rounded cursor-pointer flex items-center gap-3 ${
                    selectedId === inst.id ? 'border-[#222222] bg-[#F5F5F5]' : 'border-[#E5E5E5]'
                  }`}
                >
                  <img src={inst.items_catalog.image_url} alt={inst.items_catalog.name} className="w-12 h-12 object-contain bg-white border border-[#E5E5E5] rounded" />
                  <div>
                    <div className="text-sm font-semibold">{inst.items_catalog.name}</div>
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
            className="w-full bg-[#222222] text-white text-xs font-medium py-3 rounded hover:bg-[#111111] disabled:opacity-40"
          >
            {spinning ? 'Колесо вращается...' : 'Запустить Upgrade (100 COINS)'}
          </button>
        </div>

        <div className="border border-[#E5E5E5] rounded-lg p-6 flex flex-col justify-center items-center text-center">
          {/* Указатель сверху */}
          <div className="w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-t-[14px] border-t-[#111111] mb-2" />

          {/* Колесо с пропорциями 70% / 25% / 5% */}
          <div
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: 'transform 2.5s cubic-bezier(0.15, 0.85, 0.2, 1)',
              background: 'conic-gradient(#E5E5E5 0deg 252deg, #6A1B9A 252deg 342deg, #D97706 342deg 360deg)',
            }}
            className="w-52 h-52 rounded-full border-4 border-[#222222] flex items-center justify-center relative shadow-sm"
          >
            <div className="w-24 h-24 rounded-full bg-[#FFFFFF] border-2 border-[#222222] flex flex-col items-center justify-center">
              <span className="text-[10px] text-[#777777]">EPIC 25%</span>
              <span className="text-xs font-bold">STYLE</span>
              <span className="text-[10px] text-[#D97706] font-bold">LEG 5%</span>
            </div>
          </div>

          <div className="flex gap-4 text-[11px] text-[#777777] mt-5">
            <span>■ 70% Сгорание</span>
            <span className="text-[#6A1B9A] font-medium">■ 25% Epic</span>
            <span className="text-[#D97706] font-medium">■ 5% Legendary</span>
          </div>

          {outcome && (
            <div className="mt-4 p-3 border border-[#E5E5E5] bg-[#F5F5F5] rounded w-full">
              {outcome.result === 'failed' ? (
                <div className="text-red-700 font-bold text-sm">НЕУДАЧА — Исходный предмет сгорел</div>
              ) : (
                <div className="text-green-700 font-bold text-sm">
                  УСПЕХ ({outcome.result.toUpperCase()})! Получено: {outcome.reward_name}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
