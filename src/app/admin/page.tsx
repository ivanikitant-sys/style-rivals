'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Navbar } from '@/components/Navbar';
import { useLocale } from '@/lib/localization/store';

export default function AdminPage() {
  const supabase = createClient();
  const router = useRouter();
  const { t } = useLocale();

  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [coins, setCoins] = useState(0);
  const [name, setName] = useState('');
  const [modelName, setModelName] = useState('');
  const [brandName, setBrandName] = useState('');
  const [categorySlug, setCategorySlug] = useState('t-shirts');
  const [raritySlug, setRaritySlug] = useState('rare');
  const [color, setColor] = useState('Black');
  const [styleTag, setStyleTag] = useState('Streetwear');
  const [price, setPrice] = useState('500');
  const [exclusivity, setExclusivity] = useState('60');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [logs, setLogs] = useState<{ id: string; action: string; details: Record<string, unknown>; created_at: string }[]>([]);

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.push('/login');

    const [{ data: p }, { data: w }] = await Promise.all([
      supabase.from('user_profiles').select('role').eq('id', user.id).single(),
      supabase.from('wallets').select('coins').eq('user_id', user.id).single(),
    ]);

    if (w) setCoins(w.coins);
    const adminCheck = p?.role === 'admin';
    setIsAdmin(adminCheck);

    if (adminCheck) {
      const { data: audit } = await supabase
        .from('admin_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);
      if (audit) setLogs(audit as typeof logs);
    }
  };

  useEffect(() => { load(); }, []);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return setMsg('Выберите файл фотографии одежды');
    setUploading(true);
    setMsg(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Не авторизован');

      const ext = file.name.split('.').pop();
      const filePath = `catalog/${Date.now()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from('clothing-images')
        .upload(filePath, file);

      if (upErr) throw upErr;

      const { data: urlData } = supabase.storage
        .from('clothing-images')
        .getPublicUrl(filePath);

      const { error } = await supabase.rpc('admin_add_catalog_item', {
        p_admin_id: user.id,
        p_name: name,
        p_model_name: modelName,
        p_brand_name: brandName,
        p_category_slug: categorySlug,
        p_rarity_slug: raritySlug,
        p_color: color,
        p_style_tag: styleTag,
        p_base_price: Number(price),
        p_exclusivity: Number(exclusivity),
        p_image_url: urlData.publicUrl,
      });

      if (error) throw error;

      setMsg('Предмет с реальным фото успешно добавлен в магазин!');
      setName('');
      setModelName('');
      setFile(null);
      load();
    } catch (err: unknown) {
      setMsg('Ошибка: ' + (err instanceof Error ? err.message : 'Ошибка добавления'));
    } finally {
      setUploading(false);
    }
  };

  if (isAdmin === null) return <div className="p-6 text-sm">Загрузка...</div>;

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#FFFFFF] text-[#111111] p-6 max-w-6xl mx-auto">
        <Navbar coins={coins} />
        <div className="p-6 border border-red-200 bg-red-50 text-red-700 rounded text-sm">
          {t.admin.denied}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] p-6 max-w-6xl mx-auto">
      <Navbar coins={coins} isAdmin />

      <h1 className="text-xl font-bold mb-6">{t.admin.title}</h1>
      {msg && <div className="mb-4 p-3 bg-[#F5F5F5] border border-[#E5E5E5] rounded text-sm">{msg}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <form onSubmit={handleAddItem} className="border border-[#E5E5E5] rounded-lg p-5 space-y-3">
          <h2 className="font-bold text-sm mb-2">{t.admin.addItem}</h2>
          <input required placeholder="Название (напр. Box Logo Hoodie)" value={name} onChange={(e) => setName(e.target.value)} className="w-full border border-[#E5E5E5] rounded px-3 py-2 text-xs" />
          <input required placeholder="Модель (напр. FW24 Black)" value={modelName} onChange={(e) => setModelName(e.target.value)} className="w-full border border-[#E5E5E5] rounded px-3 py-2 text-xs" />
          <input required placeholder="Бренд (напр. Supreme)" value={brandName} onChange={(e) => setBrandName(e.target.value)} className="w-full border border-[#E5E5E5] rounded px-3 py-2 text-xs" />

          <div className="grid grid-cols-2 gap-2">
            <select value={categorySlug} onChange={(e) => setCategorySlug(e.target.value)} className="border border-[#E5E5E5] rounded px-3 py-2 text-xs">
              <option value="t-shirts">T-shirts</option>
              <option value="hoodies">Hoodies</option>
              <option value="jackets">Jackets</option>
              <option value="pants">Pants</option>
              <option value="jeans">Jeans</option>
              <option value="sneakers">Sneakers</option>
              <option value="caps">Caps</option>
              <option value="bags">Bags</option>
            </select>
            <select value={raritySlug} onChange={(e) => setRaritySlug(e.target.value)} className="border border-[#E5E5E5] rounded px-3 py-2 text-xs">
              <option value="common">Common</option>
              <option value="uncommon">Uncommon</option>
              <option value="rare">Rare</option>
              <option value="epic">Epic</option>
              <option value="legendary">Legendary</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input required placeholder="Цвет (Black)" value={color} onChange={(e) => setColor(e.target.value)} className="border border-[#E5E5E5] rounded px-3 py-2 text-xs" />
            <input required placeholder="Стиль (Streetwear)" value={styleTag} onChange={(e) => setStyleTag(e.target.value)} className="border border-[#E5E5E5] rounded px-3 py-2 text-xs" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input required type="number" min={1} placeholder="Цена (COINS)" value={price} onChange={(e) => setPrice(e.target.value)} className="border border-[#E5E5E5] rounded px-3 py-2 text-xs" />
            <input required type="number" min={1} max={100} placeholder="Exclusivity (1-100)" value={exclusivity} onChange={(e) => setExclusivity(e.target.value)} className="border border-[#E5E5E5] rounded px-3 py-2 text-xs" />
          </div>

          <div className="border border-dashed border-[#E5E5E5] rounded p-3">
            <label className="block text-[11px] text-[#777777] mb-1">Фотография одежды (на белом фоне):</label>
            <input type="file" accept="image/*" required onChange={(e) => setFile(e.target.files?.[0] || null)} className="text-xs" />
          </div>

          <button type="submit" disabled={uploading} className="w-full bg-[#222222] text-white text-xs py-2.5 rounded hover:bg-[#111111] disabled:opacity-50">
            {uploading ? 'Загрузка фото...' : 'Добавить в магазин'}
          </button>
        </form>

        <div className="border border-[#E5E5E5] rounded-lg p-5">
          <h2 className="font-bold text-sm mb-3">{t.admin.auditLogs}</h2>
          <div className="space-y-2 text-xs">
            {logs.map((log) => (
              <div key={log.id} className="p-2.5 border border-[#E5E5E5] rounded">
                <div className="font-bold">{log.action}</div>
                <div className="text-[#777777] mt-0.5">{JSON.stringify(log.details)}</div>
                <div className="text-[10px] text-[#777777] mt-1">{new Date(log.created_at).toLocaleString('ru-RU')}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
