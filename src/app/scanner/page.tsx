'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Navbar } from '@/components/Navbar';

export default function ScannerPage() {
  const supabase = createClient();
  const router = useRouter();
  const [coins, setCoins] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState('t-shirts');
  const [styleTag, setStyleTag] = useState('Streetwear');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push('/login');
      const { data: w } = await supabase.from('wallets').select('coins').eq('user_id', user.id).single();
      if (w) setCoins(w.coins);
    };
    load();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    if (!name) setName(selected.name.replace(/\.[^/.]+$/, ''));
  };

  const handleScanAndAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return setMsg('Выбери фотографию вещи');
    setLoading(true);
    setMsg(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Не авторизован');

      const fileExt = file.name.split('.').pop();
      const filePath = `${user.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('clothing-images')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from('clothing-images')
        .getPublicUrl(filePath);

      const { error: rpcError } = await supabase.rpc('add_scanned_item', {
        p_user_id: user.id,
        p_name: name || 'Моя вещь',
        p_brand_name: brand || 'Custom',
        p_category_slug: category,
        p_style_tag: styleTag,
        p_image_url: publicUrlData.publicUrl,
      });

      if (rpcError) throw rpcError;

      setMsg('Вещь успешно отсканирована и добавлена в твой гардероб!');
      setFile(null);
      setPreview(null);
      setName('');
      setBrand('');
    } catch (err: unknown) {
      setMsg('Ошибка: ' + (err instanceof Error ? err.message : 'Не удалось загрузить фото'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] p-6 max-w-6xl mx-auto">
      <Navbar coins={coins} />

      <h1 className="text-xl font-bold mb-1">AI Сканер одежды</h1>
      <p className="text-xs text-[#777777] mb-6">Загрузи фото своей одежды, чтобы оцифровать её и добавить в гардероб</p>

      {msg && <div className="mb-6 p-3 bg-[#F5F5F5] border border-[#E5E5E5] rounded text-sm">{msg}</div>}

      <form onSubmit={handleScanAndAdd} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border border-[#E5E5E5] rounded-lg p-6 flex flex-col items-center justify-center min-h-[300px]">
          {preview ? (
            <img src={preview} alt="Preview" className="max-h-60 object-contain mb-4" />
          ) : (
            <p className="text-xs text-[#777777] mb-4">Выбери файл изображения (JPG, PNG, WEBP)</p>
          )}
          <input type="file" accept="image/*" onChange={handleFileChange} className="text-xs" />
        </div>

        <div className="border border-[#E5E5E5] rounded-lg p-6 space-y-4">
          <div>
            <label className="block text-xs text-[#777777] mb-1">Название вещи</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например: Vintage Hoodie"
              className="w-full border border-[#E5E5E5] rounded px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs text-[#777777] mb-1">Бренд</label>
            <input
              type="text"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Например: Nike / Stussy"
              className="w-full border border-[#E5E5E5] rounded px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#777777] mb-1">Категория</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full border border-[#E5E5E5] rounded px-3 py-2 text-sm"
              >
                <option value="t-shirts">Футболки</option>
                <option value="jackets">Куртки</option>
                <option value="sneakers">Кроссовки</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#777777] mb-1">Стиль</label>
              <select
                value={styleTag}
                onChange={(e) => setStyleTag(e.target.value)}
                className="w-full border border-[#E5E5E5] rounded px-3 py-2 text-sm"
              >
                <option value="Streetwear">Streetwear</option>
                <option value="Minimal">Minimal</option>
                <option value="Casual">Casual</option>
                <option value="Techwear">Techwear</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !file}
            className="w-full bg-[#222222] text-white text-sm py-3 rounded hover:bg-[#111111] disabled:opacity-40"
          >
            {loading ? 'Сканирование...' : 'Добавить в гардероб'}
          </button>
        </div>
      </form>
    </div>
  );
}
