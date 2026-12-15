'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

interface Listing {
  id: string;
  seller_id: string;
  price: number;
  user_profiles: { username: string } | null;
  item_instances: {
    wear: number;
    items_catalog: {
      name: string;
      image_url: string;
      rarities: { name_ru: string; color_hex: string };
    };
  };
}

interface OwnItem {
  id: string;
  wear: number;
  items_catalog: { name: string; base_price: number };
}

export default function MarketplacePage() {
  const supabase = createClient();
  const router = useRouter();
  const [userId, setUserId] = useState<string>('');
  const [coins, setCoins] = useState(0);
  const [listings, setListings] = useState<Listing[]>([]);
  const [ownItems, setOwnItems] = useState<OwnItem[]>([]);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [sellPrice, setSellPrice] = useState('300');
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.push('/login');
    setUserId(user.id);

    const [{ data: w }, { data: activeListings }, { data: inv }] = await Promise.all([
      supabase.from('wallets').select('coins').eq('user_id', user.id).single(),
      supabase
        .from('market_listings')
        .select('id, seller_id, price, user_profiles(username), item_instances(wear, items_catalog(name, image_url, rarities(name_ru, color_hex)))')
        .eq('status', 'active')
        .order('created_at', { ascending: false }),
      supabase
        .from('item_instances')
        .select('id, wear, items_catalog(name, base_price)')
        .eq('owner_id', user.id)
        .eq('status', 'available'),
    ]);

    if (w) setCoins(w.coins);
    if (activeListings) setListings(activeListings as unknown as Listing[]);
    if (inv) {
      const list = inv as unknown as OwnItem[];
      setOwnItems(list);
      if (list.length > 0 && !selectedItemId) setSelectedItemId(list[0].id);
    }
  };

  useEffect(() => { load(); }, []);

  const callMarket = async (payload: Record<string, unknown>, successText: string) => {
    setMsg(null);
    const res = await fetch('/api/marketplace', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) setMsg('Ошибка: ' + data.error);
    else {
      setMsg(successText);
      load();
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] p-6 max-w-6xl mx-auto">
      <header className="flex flex-wrap justify-between items-center border-b border-[#E5E5E5] pb-4 mb-6 gap-4">
        <div className="flex flex-wrap gap-5 items-center">
          <span className="font-bold text-lg">STYLE RIVALS</span>
          <Link href="/shop" className="text-sm text-[#777777] hover:text-[#111111]">Магазин</Link>
          <Link href="/wardrobe" className="text-sm text-[#777777] hover:text-[#111111]">Гардероб</Link>
          <Link href="/outfit-builder" className="text-sm text-[#777777] hover:text-[#111111]">Конструктор</Link>
          <Link href="/battles" className="text-sm text-[#777777] hover:text-[#111111]">Батлы</Link>
          <Link href="/repair" className="text-sm text-[#777777] hover:text-[#111111]">Ремонт</Link>
          <Link href="/upgrade" className="text-sm text-[#777777] hover:text-[#111111]">Апгрейд</Link>
          <Link href="/marketplace" className="text-sm font-semibold underline">Маркетплейс</Link>
          <Link href="/profile" className="text-sm text-[#777777] hover:text-[#111111]">Профиль</Link>
        </div>
        <div className="px-3 py-1 bg-[#F5F5F5] border border-[#E5E5E5] rounded text-sm font-medium">
          {coins} COINS
        </div>
      </header>

      <h1 className="text-xl font-bold mb-1">P2P Маркетплейс</h1>
      <p className="text-xs text-[#777777] mb-6">Покупайте и продавайте вещи другим игрокам (комиссия площадки 5%)</p>

      {msg && <div className="mb-6 p-3 bg-[#F5F5F5] border border-[#E5E5E5] rounded text-sm">{msg}</div>}

      {/* Форма выставления своей вещи */}
      <div className="border border-[#E5E5E5] rounded-lg p-4 mb-8 bg-[#FFFFFF]">
        <h2 className="font-bold text-sm mb-3">Выставить вещь на продажу</h2>
        <div className="flex flex-wrap gap-3 items-center">
          <select
            value={selectedItemId}
            onChange={(e) => setSelectedItemId(e.target.value)}
            className="border border-[#E5E5E5] rounded px-3 py-2 text-sm min-w-[220px]"
          >
            {ownItems.length === 0 && <option value="">Нет доступных вещей</option>}
            {ownItems.map((i) => (
              <option key={i.id} value={i.id}>
                {i.items_catalog.name} (износ {i.wear}%)
              </option>
            ))}
          </select>

          <input
            type="number"
            min={1}
            value={sellPrice}
            onChange={(e) => setSellPrice(e.target.value)}
            placeholder="Цена в COINS"
            className="border border-[#E5E5E5] rounded px-3 py-2 text-sm w-36"
          />

          <button
            onClick={() =>
              callMarket(
                { action: 'list', instanceId: selectedItemId, price: Number(sellPrice) },
                'Вещь успешно выставлена на Маркетплейс!'
              )
            }
            disabled={!selectedItemId || Number(sellPrice) <= 0}
            className="px-4 py-2 bg-[#222222] text-white text-xs rounded hover:bg-[#111111] disabled:opacity-40"
          >
            Выставить лот
          </button>
        </div>
      </div>

      {/* Активные лоты */}
      <h2 className="font-bold text-base mb-4">Активные предложения ({listings.length})</h2>
      {listings.length === 0 ? (
        <div className="border border-[#E5E5E5] rounded-lg p-8 text-center text-xs text-[#777777]">
          Сейчас на рынке нет активных лотов. Будьте первым!
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {listings.map((lot) => {
            const isMine = lot.seller_id === userId;
            const cat = lot.item_instances.items_catalog;

            return (
              <div key={lot.id} className="border border-[#E5E5E5] rounded-lg p-4 flex flex-col justify-between">
                <div>
                  <img src={cat.image_url} alt={cat.name} className="w-full h-48 object-contain mb-3" />
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#777777]">Продавец: @{lot.user_profiles?.username || 'player'}</span>
                    <span style={{ color: cat.rarities.color_hex }}>{cat.rarities.name_ru}</span>
                  </div>
                  <h3 className="font-medium text-sm">{cat.name}</h3>
                  <p className="text-xs text-[#777777] mt-1">Износ: {lot.item_instances.wear}%</p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E5E5E5] flex justify-between items-center">
                  <span className="font-bold text-sm">{lot.price} COINS</span>
                  {isMine ? (
                    <button
                      onClick={() => callMarket({ action: 'cancel', listingId: lot.id }, 'Лот снят с продажи')}
                      className="px-3 py-1.5 border border-[#E5E5E5] text-xs rounded hover:bg-[#F5F5F5]"
                    >
                      Снять лот
                    </button>
                  ) : (
                    <button
                      onClick={() => callMarket({ action: 'buy', listingId: lot.id }, 'Покупка на Маркетплейсе завершена!')}
                      className="px-4 py-1.5 bg-[#222222] text-white text-xs rounded hover:bg-[#111111]"
                    >
                      Купить
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
