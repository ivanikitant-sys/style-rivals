'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Navbar } from '@/components/Navbar';

interface OwnItem {
  id: string;
  wear: number;
  items_catalog: {
    id: string;
    name: string;
    base_price: number;
    image_url: string;
    rarities: { name_ru: string; color_hex: string };
  };
}

interface TargetCatalogItem {
  id: string;
  name: string;
  base_price: number;
  image_url: string;
  brands: { name: string } | null;
  rarities: { name_ru: string; color_hex: string };
}

export default function UpgradePage() {
  const supabase = createClient();
  const router = useRouter();

  const [ownItems, setOwnItems] = useState<OwnItem[]>([]);
  const [catalog, setCatalog] = useState<TargetCatalogItem[]>([]);
  const [sourceId, setSourceId] = useState<string>('');
  const [targetId, setTargetId] = useState<string>('');

  const [coins, setCoins] = useState(0);
  const [sp, setSp] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);

  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<{
    is_win: boolean;
    win_chance: number;
    roll: number;
    target_name: string;
    target_image: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.push('/login');

    const [{ data: w }, { data: p }, { data: inv }, { data: cat }] = await Promise.all([
      supabase.from('wallets').select('coins, style_points').eq('user_id', user.id).single(),
      supabase.from('user_profiles').select('role').eq('id', user.id).single(),
      supabase
        .from('item_instances')
        .select('id, wear, items_catalog(id, name, base_price, image_url, rarities(name_ru, color_hex))')
        .eq('owner_id', user.id)
        .eq('status', 'available'),
      supabase
        .from('items_catalog')
        .select('id, name, base_price, image_url, brands(name), rarities(name_ru, color_hex)')
        .order('base_price', { ascending: true }),
    ]);

    if (w) {
      setCoins(w.coins);
      setSp(w.style_points);
    }
    if (p) setIsAdmin(p.role === 'admin');

    const myItems = (inv || []) as unknown as OwnItem[];
    const allTargets = (cat || []) as unknown as TargetCatalogItem[];
    setOwnItems(myItems);
    setCatalog(allTargets);

    const firstSource = myItems[0];
    if (firstSource) {
      setSourceId(firstSource.id);
      const srcVal = Math.max(1, Math.round(firstSource.items_catalog.base_price * (1 - Number(firstSource.wear) / 100)));
      const validTargets = allTargets.filter((t) => t.base_price > srcVal);
      setTargetId(validTargets[0]?.id || '');
    } else {
      setSourceId('');
      setTargetId('');
    }
  };

  useEffect(() => { load(); }, []);

  const selectedSource = ownItems.find((i) => i.id === sourceId);
  const sourceValue = selectedSource
    ? Math.max(1, Math.round(selectedSource.items_catalog.base_price * (1 - Number(selectedSource.wear) / 100)))
    : 0;

  const availableTargets = catalog.filter((t) => t.base_price > sourceValue);
  const selectedTarget = availableTargets.find((t) => t.id === targetId) || availableTargets[0];

  const winChance =
    selectedSource && selectedTarget
      ? Number(Math.min(80, Math.max(5, (sourceValue / selectedTarget.base_price) * 85)).toFixed(2))
      : 0;

  const winSectorDeg = (winChance / 100) * 360;

  const handleSelectSource = (id: string) => {
    if (spinning) return;
    setSourceId(id);
    setResult(null);
    const item = ownItems.find((i) => i.id === id);
    if (item) {
      const val = Math.max(1, Math.round(item.items_catalog.base_price * (1 - Number(item.wear) / 100)));
      const valid = catalog.filter((t) => t.base_price > val);
      setTargetId(valid[0]?.id || '');
    }
  };

  const handleUpgrade = async () => {
    if (!selectedSource || !selectedTarget || spinning) return;
    setSpinning(true);
    setResult(null);
    setError(null);

    try {
      const res = await fetch('/api/upgrade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceInstanceId: selectedSource.id,
          targetCatalogId: selectedTarget.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      // Поворачиваем колесо так, чтобы верхний указатель попал ровно в выпавший градус (roll%)
      const landDeg = (data.roll / 100) * 360;
      const nextRotation = rotation + 1800 + (360 - (rotation % 360)) + (360 - landDeg);
      setRotation(nextRotation);

      setTimeout(async () => {
        setResult(data);
        setSpinning(false);
        await load();
      }, 3100);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Ошибка апгрейда');
      setSpinning(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] p-6 pb-20 max-w-6xl mx-auto">
      <Navbar coins={coins} sp={sp} isAdmin={isAdmin} />

      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Контракт Upgrade</h1>
        <p className="text-xs text-[#777777] mt-1">
          Выберите свой предмет и желаемую цель из каталога. Чем ближе цена, тем выше шанс победы (комиссия: 50 COINS)
        </p>
      </div>

      {error && <div className="mb-4 p-3 bg-red-50 text-red-700 border border-red-200 rounded text-xs">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* 1. Левая колонка: Ваш предмет */}
        <div className="border border-[#E5E5E5] rounded-lg p-4">
          <h2 className="font-bold text-sm mb-3">1. Ваша вещь ({ownItems.length})</h2>
          {ownItems.length === 0 ? (
            <p className="text-xs text-[#777777]">В гардеробе нет доступных вещей.</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {ownItems.map((inst) => {
                const val = Math.max(1, Math.round(inst.items_catalog.base_price * (1 - Number(inst.wear) / 100)));
                return (
                  <div
                    key={inst.id}
                    onClick={() => handleSelectSource(inst.id)}
                    className={`p-2.5 border rounded cursor-pointer flex items-center gap-3 ${
                      sourceId === inst.id ? 'border-[#222222] bg-[#F5F5F5]' : 'border-[#E5E5E5]'
                    }`}
                  >
                    <img src={inst.items_catalog.image_url} alt={inst.items_catalog.name} className="w-12 h-12 object-contain bg-white border border-[#E5E5E5] rounded" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold truncate">{inst.items_catalog.name}</div>
                      <div className="text-[11px] text-[#777777]">Ценность: <strong className="text-[#111111]">{val} COINS</strong></div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 2. Центральная колонка: Колесо рулетки */}
        <div className="border border-[#E5E5E5] rounded-lg p-6 flex flex-col items-center text-center">
          <div className="text-xs text-[#777777] mb-3">
            {selectedSource && selectedTarget ? (
              <span>
                {selectedSource.items_catalog.name} → <strong className="text-[#111111]">{selectedTarget.name}</strong>
              </span>
            ) : (
              'Выберите вещи по бокам'
            )}
          </div>

          {/* Стрелка-указатель сверху */}
          <div className="w-0 h-0 border-l-[9px] border-l-transparent border-r-[9px] border-r-transparent border-t-[16px] border-t-[#111111] mb-2 z-10" />

          {/* Барабан с динамическим победным сектором */}
          <div
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: 'transform 3s cubic-bezier(0.12, 0.85, 0.2, 1)',
              background:
                winChance > 0
                  ? `conic-gradient(#16A34A 0deg ${winSectorDeg}deg, #F5F5F5 ${winSectorDeg}deg 360deg)`
                  : '#F5F5F5',
            }}
            className="w-56 h-56 rounded-full border-4 border-[#222222] flex items-center justify-center relative"
          >
            <div className="w-28 h-28 rounded-full bg-[#FFFFFF] border-2 border-[#222222] flex flex-col items-center justify-center">
              <span className="text-[10px] text-[#777777] uppercase">Шанс</span>
              <span className="text-xl font-bold text-[#111111]">{winChance}%</span>
            </div>
          </div>

          <button
            onClick={handleUpgrade}
            disabled={spinning || !selectedSource || !selectedTarget}
            className="w-full mt-6 bg-[#222222] text-white text-xs font-semibold py-3 rounded hover:bg-[#111111] disabled:opacity-40"
          >
            {spinning ? 'Крутим колесо...' : 'Запустить Upgrade (50 COINS)'}
          </button>

          {result && (
            <div className={`mt-4 p-3 border rounded w-full text-xs ${result.is_win ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
              {result.is_win ? (
                <div>
                  <strong>ПОБЕДА!</strong> Вы получили <strong>{result.target_name}</strong> (выпало {result.roll}% из {result.win_chance}%)
                </div>
              ) : (
                <div>
                  <strong>НЕУДАЧА.</strong> Вещь сгорела (выпало {result.roll}%, нужно было ≤ {result.win_chance}%)
                </div>
              )}
            </div>
          )}
        </div>
                <div className="border border-[#E5E5E5] rounded-lg p-4">
          <h2 className="font-bold text-sm mb-3">2. Желаемый предмет ({availableTargets.length})</h2>
          {availableTargets.length === 0 ? (
            <p className="text-xs text-[#777777]">Нет предметов дороже выбранного.</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {availableTargets.map((item) => {
                const chance = Number(Math.min(80, Math.max(5, (sourceValue / item.base_price) * 85)).toFixed(1));
                return (
                  <div
                    key={item.id}
                    onClick={() => !spinning && setTargetId(item.id)}
                    className={`p-2.5 border rounded cursor-pointer flex items-center gap-3 ${
                      selectedTarget?.id === item.id ? 'border-[#222222] bg-[#F5F5F5]' : 'border-[#E5E5E5]'
                    }`}
                  >
                    <img src={item.image_url} alt={item.name} className="w-12 h-12 object-contain bg-white border border-[#E5E5E5] rounded" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold truncate">{item.name}</div>
                      <div className="text-[11px] text-[#777777] flex justify-between mt-0.5">
                        <span>{item.base_price} COINS</span>
                        <span className="text-[#16A34A] font-semibold">Шанс {chance}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

