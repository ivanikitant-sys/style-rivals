'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Navbar } from '@/components/Navbar';

interface WardrobeItem {
  id: string;
  wear: number;
  status: string;
  acquired_via: string;
  acquired_at: string;
  items_catalog: {
    name: string;
    model_name: string;
    color: string;
    style_tag: string;
    base_price: number;
    exclusivity: number;
    image_url: string;
    brands: { name: string } | null;
    categories: { slug: string; name_ru: string };
    rarities: { slug: string; name_ru: string; color_hex: string };
  };
}

function getConditionLabel(wear: number) {
  if (wear <= 10) return 'New';
  if (wear <= 25) return 'Excellent';
  if (wear <= 45) return 'Good';
  if (wear <= 65) return 'Fair';
  if (wear <= 85) return 'Poor';
  return 'Critical';
}

export default function WardrobePage() {
  const supabase = createClient();
  const router = useRouter();
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [coins, setCoins] = useState(0);
  const [sp, setSp] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);

  const [search, setSearch] = useState('');
  const [rarityFilter, setRarityFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'date' | 'price'>('date');
  const [activeItem, setActiveItem] = useState<WardrobeItem | null>(null);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push('/login');

      const [{ data: w }, { data: p }, { data: inv }] = await Promise.all([
        supabase.from('wallets').select('coins, style_points').eq('user_id', user.id).single(),
        supabase.from('user_profiles').select('role').eq('id', user.id).single(),
        supabase
          .from('item_instances')
          .select('id, wear, status, acquired_via, acquired_at, items_catalog(name, model_name, color, style_tag, base_price, exclusivity, image_url, brands(name), categories(slug, name_ru), rarities(slug, name_ru, color_hex))')
          .eq('owner_id', user.id)
          .order('acquired_at', { ascending: false }),
      ]);

      if (w) {
        setCoins(w.coins);
        setSp(w.style_points);
      }
      if (p) setIsAdmin(p.role === 'admin');
      if (inv) setItems(inv as unknown as WardrobeItem[]);
    };
    load();
  }, []);

  const filtered = items
    .filter((inst) => {
      const cat = inst.items_catalog;
      const matchRar = rarityFilter === 'all' || cat.rarities.slug === rarityFilter;
      const q = search.toLowerCase();
      const matchQ =
        !q ||
        cat.name.toLowerCase().includes(q) ||
        (cat.brands?.name || '').toLowerCase().includes(q);
      return matchRar && matchQ;
    })
    .sort((a, b) => {
      if (sortBy === 'price') {
        return b.items_catalog.base_price - a.items_catalog.base_price;
      }
      return new Date(b.acquired_at).getTime() - new Date(a.acquired_at).getTime();
    });

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] p-6 pb-20 max-w-6xl mx-auto">
      <Navbar coins={coins} sp={sp} isAdmin={isAdmin} />

      <div className="flex flex-wrap justify-between items-end mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Мой гардероб ({items.length})</h1>
          <p className="text-xs text-[#777777] mt-1">Нажмите на карточку предмета, чтобы открыть характеристики и действия</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            placeholder="Поиск по гардеробу..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border border-[#E5E5E5] rounded px-3 py-1.5 text-xs w-48"
          />
          <select
            value={rarityFilter}
            onChange={(e) => setRarityFilter(e.target.value)}
            className="border border-[#E5E5E5] rounded px-3 py-1.5 text-xs"
          >
            <option value="all">Все редкости</option>
            <option value="common">Обычная</option>
            <option value="uncommon">Необычная</option>
            <option value="rare">Редкая</option>
            <option value="epic">Эпическая</option>
            <option value="legendary">Легендарная</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'date' | 'price')}
            className="border border-[#E5E5E5] rounded px-3 py-1.5 text-xs"
          >
            <option value="date">По дате получения</option>
            <option value="price">По стоимости</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="border border-[#E5E5E5] rounded-lg p-12 text-center text-xs text-[#777777]">
          Предметы не найдены. Пополните коллекцию в{' '}
          <Link href="/shop" className="underline text-[#111111]">Магазине</Link> или через{' '}
          <Link href="/scanner" className="underline text-[#111111]">AI Сканер</Link>.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filtered.map((inst) => {
            const cat = inst.items_catalog;
            const wear = Number(inst.wear);
            const currentVal = Math.max(1, Math.round(cat.base_price * (1 - wear / 100)));

            return (
              <div
                key={inst.id}
                onClick={() => setActiveItem(inst)}
                className="border border-[#E5E5E5] rounded-lg p-4 cursor-pointer hover:border-[#222222] transition flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-square w-full bg-[#FFFFFF] mb-3 overflow-hidden rounded">
                    <img src={cat.image_url} alt={cat.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-[#777777]">{cat.brands?.name || 'Unknown Brand'}</span>
                    <span style={{ color: cat.rarities.color_hex }} className="font-semibold">
                      {cat.rarities.name_ru}
                    </span>
                  </div>
                  <h2 className="font-semibold text-sm">{cat.name}</h2>
                  <p className="text-xs text-[#777777]">{cat.model_name}</p>
                </div>

                <div className="mt-3 pt-3 border-t border-[#E5E5E5] text-xs space-y-1 text-[#777777]">
                  <div className="flex justify-between">
                    <span>Состояние:</span>
                    <span className="text-[#111111] font-medium">{wear}% ({getConditionLabel(wear)})</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Оценка:</span>
                    <span className="text-[#111111] font-bold">{currentVal} COINS</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Подробная карточка предмета */}
      {activeItem && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-lg max-w-lg w-full p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <div className="text-xs text-[#777777]">{activeItem.items_catalog.brands?.name} • {activeItem.items_catalog.categories?.name_ru}</div>
                <h3 className="text-lg font-bold">{activeItem.items_catalog.name}</h3>
              </div>
              <button onClick={() => setActiveItem(null)} className="text-xs text-[#777777] hover:text-[#111111] px-2 py-1 border border-[#E5E5E5] rounded">
                Закрыть
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
              <img src={activeItem.items_catalog.image_url} alt={activeItem.items_catalog.name} className="w-full h-52 object-cover rounded border border-[#E5E5E5]" />
              <div className="text-xs space-y-2">
                <div className="flex justify-between border-b border-[#E5E5E5] pb-1">
                  <span className="text-[#777777]">Модель:</span>
                  <span className="font-medium">{activeItem.items_catalog.model_name}</span>
                </div>
                <div className="flex justify-between border-b border-[#E5E5E5] pb-1">
                  <span className="text-[#777777]">Стиль / Цвет:</span>
                  <span className="font-medium">{activeItem.items_catalog.style_tag} / {activeItem.items_catalog.color}</span>
                </div>
                <div className="flex justify-between border-b border-[#E5E5E5] pb-1">
                  <span className="text-[#777777]">Exclusivity:</span>
                  <span className="font-medium">{activeItem.items_catalog.exclusivity} / 100</span>
                </div>
                <div className="flex justify-between border-b border-[#E5E5E5] pb-1">
                  <span className="text-[#777777]">Износ (Wear):</span>
                  <span className="font-medium">{activeItem.wear}% ({getConditionLabel(Number(activeItem.wear))})</span>
                </div>
                <div className="flex justify-between border-b border-[#E5E5E5] pb-1">
                  <span className="text-[#777777]">Получено через:</span>
                  <span className="font-medium uppercase">{activeItem.acquired_via}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <Link
                href="/outfit-builder"
                className="text-center py-2 bg-[#222222] text-white text-xs rounded hover:bg-[#111111]"
              >
                В конструктор
              </Link>
              <Link
                href="/marketplace"
                className="text-center py-2 border border-[#E5E5E5] text-xs rounded hover:bg-[#F5F5F5]"
              >
                Продать
              </Link>
              <Link
                href="/repair"
                className="text-center py-2 border border-[#E5E5E5] text-xs rounded hover:bg-[#F5F5F5]"
              >
                Починить
              </Link>
              <Link
                href="/upgrade"
                className="text-center py-2 border border-[#E5E5E5] text-xs rounded hover:bg-[#F5F5F5]"
              >
                Upgrade
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
