'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

interface ItemInstance {
  id: string;
  wear: number;
  items_catalog: {
    name: string;
    base_price: number;
    image_url: string;
  };
}

export default function RepairPage() {
  const supabase = createClient();
  const router = useRouter();
  const [items, setItems] = useState<ItemInstance[]>([]);
  const [coins, setCoins] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.push('/login');

    const [{ data: w }, { data: inv }] = await Promise.all([
      supabase.from('wallets').select('coins').eq('user_id', user.id).single(),
      supabase
        .from('item_instances')
        .select('id, wear, items_catalog(name, base_price, image_url)')
        .eq('owner_id', user.id)
        .eq('status', 'available'),
    ]);
    if (w) setCoins(w.coins);
    if (inv) setItems(inv as unknown as ItemInstance[]);
  };

  useEffect(() => { load(); }, []);

  const handleRepair = async (instanceId: string) => {
    setMsg(null);
    const res = await fetch('/api/repair', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ instanceId }),
    });
    const data = await res.json();
    if (!res.ok) setMsg('Ошибка: ' + data.error);
    else {
      setMsg(`Вещь отремонтирована! Новый износ: ${data.wear_after}% (списано ${data.cost} COINS)`);
      load();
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
          <Link href="/repair" className="text-sm font-semibold underline">Ремонт</Link>
          <Link href="/upgrade" className="text-sm text-[#777777] hover:text-[#111111]">Апгрейд</Link>
                    <Link href="/marketplace" className="text-sm text-[#777777] hover:text-[#111111]">Маркетплейс</Link>
          <Link href="/profile" className="text-sm text-[#777777] hover:text-[#111111]">Профиль</Link>
        </div>
        <div className="px-3 py-1 bg-[#F5F5F5] border border-[#E5E5E5] rounded text-sm font-medium">
          {coins} COINS
        </div>
      </header>

      <h1 className="text-xl font-bold mb-2">Станция ремонта</h1>
      <p className="text-xs text-[#777777] mb-6">Один ремонт восстанавливает до 25% износа вещи</p>

      {msg && <div className="mb-4 p-3 bg-[#F5F5F5] border border-[#E5E5E5] rounded text-sm">{msg}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {items.map((inst) => {
          const wear = Number(inst.wear);
          const cost = Math.max(20, Math.round(inst.items_catalog.base_price * 0.15 * (1 + wear / 100)));

          return (
            <div key={inst.id} className="border border-[#E5E5E5] rounded-lg p-4">
              <img src={inst.items_catalog.image_url} alt={inst.items_catalog.name} className="w-full h-48 object-contain mb-4" />
              <h2 className="font-medium text-sm">{inst.items_catalog.name}</h2>
              <div className="text-xs text-[#777777] mt-1">Текущий износ: <strong className="text-[#111111]">{wear}%</strong></div>
              <div className="mt-4 pt-3 border-t border-[#E5E5E5] flex justify-between items-center">
                <span className="text-xs font-bold">{wear > 0 ? `${cost} COINS` : 'Не требуется'}</span>
                <button
                  onClick={() => handleRepair(inst.id)}
                  disabled={wear <= 0}
                  className="px-4 py-1.5 bg-[#222222] text-white text-xs rounded hover:bg-[#111111] disabled:opacity-40"
                >
                  Починить
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
