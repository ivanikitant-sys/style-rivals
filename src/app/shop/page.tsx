'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Navbar } from '@/components/Navbar';

interface ShopItem {
  id: string;
  name: string;
  model_name: string;
  base_price: number;
  image_url: string;
  brands: { name: string } | null;
  categories: { slug: string; name_ru: string };
  rarities: { slug: string; name_ru: string; color_hex: string };
}

export default function ShopPage() {
  const supabase = createClient();
  const router = useRouter();
  const [items, setItems] = useState<ShopItem[]>([]);
  const [coins, setCoins] = useState(0);
  const [sp, setSp] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [confirmItem, setConfirmItem] = useState<ShopItem | null>(null);
  const [buying, setBuying] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.push('/login');

    const [{ data: w }, { data: p }, { data: cat }] = await Promise.all([
      supabase.from('wallets').select('coins, style_points').eq('user_id', user.id).single(),
      supabase.from('user_profiles').select('role').eq('id', user.id).single(),
      supabase
        .from('items_catalog')
        .select('id, name, model_name, base_price, image_url, brands(name), categories(slug, name_ru), rarities(slug, name_ru, color_hex)')
        .eq('is_in_shop', true)
        .order('base_price', { ascending: true }),
    ]);

    if (w) {
      setCoins(w.coins);
      setSp(w.style_points);
    }
    if (p) setIsAdmin(p.role === 'admin');
    if (cat) setItems(cat as unknown as ShopItem[]);
  };

  useEffect(() => { load(); }, []);

  const handleConfirmPurchase = async () => {
    if (!confirmItem) return;
    setBuying(true);
    setToast(null);

    try {
      const res = await fetch('/api/shop/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ catalogId: confirmItem.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setToast(`Предмет «${confirmItem.name}» куплен!`);
      setConfirmItem(null);
      await load();
    } catch (err: unknown) {
      setToast('Ошибка: ' + (err instanceof Error ? err.message : 'Ошибка покупки'));
    } finally {
      setBuying(false);
    }
  };

  const filteredItems = items.filter((item) => {
    const matchCat = categoryFilter === 'all' || item.categories?.slug === categoryFilter;
    const q = search.toLowerCase();
    const matchSearch = !q || item.name.toLowerCase().includes(q) || (item.brands?.name || '').toLowerCase().includes(q);
    return matchCat && matchSearch;
  });
  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] p-6 pb-20 max-w-6xl mx-auto">
      <Navbar coins={coins} sp={sp} isAdmin={isAdmin} />

      <div className="flex flex-wrap justify-between items-end mb-6 gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Магазин одежды</h1>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            placeholder="Поиск..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border border-[#E5E5E5] rounded px-3 py-1.5 text-xs w-44"
          />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="border border-[#E5E5E5] rounded px-3 py-1.5 text-xs"
          >
            <option value="all">Все категории</option>
            <option value="t-shirts">Футболки</option>
            <option value="hoodies">Худи</option>
            <option value="jackets">Куртки</option>
            <option value="pants">Брюки</option>
            <option value="jeans">Джинсы</option>
            <option value="sneakers">Кроссовки</option>
            <option value="caps">Кепки</option>
            <option value="bags">Сумки</option>
          </select>
        </div>
      </div>

      {toast && <div className="mb-6 p-3 bg-[#F5F5F5] border border-[#E5E5E5] rounded text-xs font-medium">{toast}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {filteredItems.map((item) => (
          <div key={item.id} className="border border-[#E5E5E5] rounded-lg p-4 bg-[#FFFFFF] flex flex-col justify-between">
            <div>
              <div className="aspect-square w-full bg-[#FFFFFF] mb-3 overflow-hidden flex items-center justify-center rounded">
                <img src={item.image_url} alt={item.name} className="object-contain w-full h-full" />
              </div>
              <div className="flex justify-between items-center text-[11px] mb-1">
                <span className="text-[#777777]">{item.brands?.name || 'Unknown'}</span>
                <span style={{ color: item.rarities.color_hex }} className="font-semibold">{item.rarities.name_ru}</span>
              </div>
              <h2 className="font-semibold text-sm">{item.name}</h2>
              <p className="text-xs text-[#777777] mt-0.5">{item.model_name}</p>
            </div>

            <div className="mt-4 pt-3 border-t border-[#E5E5E5] flex justify-between items-center">
              <span className="font-bold text-sm">{item.base_price} COINS</span>
              <button onClick={() => setConfirmItem(item)} className="px-4 py-1.5 bg-[#222222] text-white text-xs rounded hover:bg-[#111111]">
                Купить
              </button>
            </div>
          </div>
        ))}
      </div>

      {confirmItem && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-lg max-w-sm w-full p-6">
            <h3 className="font-bold text-base mb-2">Подтверждение покупки</h3>
            <p className="text-xs text-[#777777] mb-4">
              Купить <strong className="text-[#111111]">{confirmItem.name}</strong> за {confirmItem.base_price} COINS?
            </p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setConfirmItem(null)} className="px-4 py-2 text-xs border border-[#E5E5E5] rounded">Отмена</button>
              <button onClick={handleConfirmPurchase} disabled={buying} className="px-4 py-2 text-xs bg-[#222222] text-white rounded">
                {buying ? '...' : 'Подтвердить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
