'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { PlayerRow } from './AdminPlayersTab';

export interface CatalogRow {
  id: string;
  name: string;
  base_price: number;
  image_url: string;
  is_in_shop: boolean;
}

interface Props {
  adminId: string;
  players: Array<PlayerRow>;
  catalog: Array<CatalogRow>;
  onRefresh: () => void;
  setMsg: (text: string | null) => void;
}

export function AdminCatalogTab({ adminId, players, catalog, onRefresh, setMsg }: Props) {
  const supabase = createClient();

  const [name, setName] = useState('');
  const [modelName, setModelName] = useState('');
  const [brandName, setBrandName] = useState('');
  const [categorySlug, setCategorySlug] = useState('t-shirts');
  const [raritySlug, setRaritySlug] = useState('rare');
  const [price, setPrice] = useState('500');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const [editItem, setEditItem] = useState<CatalogRow | null>(null);
  const [editFile, setEditFile] = useState<File | null>(null);

  const [targetUser, setTargetUser] = useState('');
  const [grantCoins, setGrantCoins] = useState('1000');
  const [grantSp, setGrantSp] = useState('50');
  const [giftId, setGiftId] = useState('');

  useEffect(() => {
    if (!targetUser && players.length > 0) setTargetUser(players.at(0)?.username || '');
  }, [players, targetUser]);

  useEffect(() => {
    if (!giftId && catalog.length > 0) setGiftId(catalog.at(0)?.id || '');
  }, [catalog, giftId]);

  const uploadImg = async (f: File) => {
    const ext = f.name.split('.').pop() || 'png';
    const rand = Math.random().toString(36).substring(2, 8);
    const path = `catalog/${Date.now()}_${rand}.${ext}`;
    const { error } = await supabase.storage.from('clothing-images').upload(path, f);
    if (error) throw error;
    return supabase.storage.from('clothing-images').getPublicUrl(path).data.publicUrl;
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return setMsg('Выберите фотографию вещи');
    setBusy(true);
    setMsg(null);

    try {
      const imgUrl = await uploadImg(file);
      const { error } = await supabase.rpc('admin_add_catalog_item', {
        p_admin_id: adminId,
        p_name: name.trim(),
        p_model_name: modelName.trim(),
        p_brand_name: brandName.trim(),
        p_category_slug: categorySlug,
        p_rarity_slug: raritySlug,
        p_color: 'Black',
        p_style_tag: 'Streetwear',
        p_base_price: Number(price),
        p_exclusivity: 65,
        p_image_url: imgUrl,
      });
      if (error) throw error;

      setMsg(`Товар «${name}» добавлен в каталог!`);
      setName('');
      setModelName('');
      setBrandName('');
      setFile(null);
      onRefresh();
    } catch (err: unknown) {
      setMsg('Ошибка: ' + (err instanceof Error ? err.message : 'Сбой создания'));
    } finally {
      setBusy(false);
    }
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem) return;
    setBusy(true);
    setMsg(null);

    try {
      const imgUrl = editFile ? await uploadImg(editFile) : editItem.image_url;
      const { error } = await supabase.rpc('admin_edit_catalog_item', {
        p_admin_id: adminId,
        p_catalog_id: editItem.id,
        p_name: editItem.name.trim(),
        p_base_price: Number(editItem.base_price),
        p_image_url: imgUrl,
        p_is_in_shop: editItem.is_in_shop,
      });
      if (error) throw error;

      setMsg(`Товар «${editItem.name}» обновлён!`);
      setEditItem(null);
      setEditFile(null);
      onRefresh();
    } catch (err: unknown) {
      setMsg('Ошибка: ' + (err instanceof Error ? err.message : 'Сбой сохранения'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border border-[#E5E5E5] rounded-lg p-5 space-y-3">
          <h2 className="font-bold text-sm">Выдать / списать валюту</h2>
          <select value={targetUser} onChange={(e) => setTargetUser(e.target.value)} className="w-full border border-[#E5E5E5] rounded px-3 py-2 text-xs">
            {players.map((pl) => (
              <option key={pl.id} value={pl.username}>@{pl.username}</option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input type="number" value={grantCoins} onChange={(e) => setGrantCoins(e.target.value)} placeholder="COINS" className="border border-[#E5E5E5] rounded px-3 py-2 text-xs" />
            <input type="number" value={grantSp} onChange={(e) => setGrantSp(e.target.value)} placeholder="SP" className="border border-[#E5E5E5] rounded px-3 py-2 text-xs" />
          </div>
          <button
            type="button"
            onClick={async () => {
              setMsg(null);
              const { error } = await supabase.rpc('admin_grant_currency', {
                p_admin_id: adminId,
                p_target_username: targetUser,
                p_coins_delta: Number(grantCoins),
                p_sp_delta: Number(grantSp),
              });
              setMsg(error ? 'Ошибка: ' + error.message : `Начислено @${targetUser}: ${grantCoins} COINS и ${grantSp} SP`);
              onRefresh();
            }}
            className="w-full bg-[#222222] text-white text-xs py-2.5 rounded hover:bg-[#111111]"
          >
            Начислить валюту
          </button>
        </div>

        <div className="border border-[#E5E5E5] rounded-lg p-5 space-y-3">
          <h2 className="font-bold text-sm">Выдать вещь в гардероб</h2>
          <select value={targetUser} onChange={(e) => setTargetUser(e.target.value)} className="w-full border border-[#E5E5E5] rounded px-3 py-2 text-xs">
            {players.map((pl) => (
              <option key={pl.id} value={pl.username}>@{pl.username}</option>
            ))}
          </select>
          <select value={giftId} onChange={(e) => setGiftId(e.target.value)} className="w-full border border-[#E5E5E5] rounded px-3 py-2 text-xs">
            {catalog.map((c) => (
              <option key={c.id} value={c.id}>{c.name} ({c.base_price} COINS)</option>
            ))}
          </select>
          <button
            type="button"
            onClick={async () => {
              setMsg(null);
              const { error } = await supabase.rpc('admin_grant_item', {
                p_admin_id: adminId,
                p_target_username: targetUser,
                p_catalog_id: giftId,
              });
              setMsg(error ? 'Ошибка: ' + error.message : `Вещь отправлена в гардероб @${targetUser}!`);
            }}
            className="w-full bg-[#222222] text-white text-xs py-2.5 rounded hover:bg-[#111111]"
          >
            Выдать вещь
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form onSubmit={handleCreate} className="border border-[#E5E5E5] rounded-lg p-5 space-y-3">
          <h2 className="font-bold text-sm">Добавить новый товар в магазин</h2>
          <input required placeholder="Название" value={name} onChange={(e) => setName(e.target.value)} className="w-full border border-[#E5E5E5] rounded px-3 py-2 text-xs" />
          <input required placeholder="Модель" value={modelName} onChange={(e) => setModelName(e.target.value)} className="w-full border border-[#E5E5E5] rounded px-3 py-2 text-xs" />
          <input required placeholder="Бренд" value={brandName} onChange={(e) => setBrandName(e.target.value)} className="w-full border border-[#E5E5E5] rounded px-3 py-2 text-xs" />
          <div className="grid grid-cols-2 gap-2">
            <select value={categorySlug} onChange={(e) => setCategorySlug(e.target.value)} className="border border-[#E5E5E5] rounded px-3 py-2 text-xs">
              <option value="t-shirts">Футболки</option>
              <option value="hoodies">Худи</option>
              <option value="jackets">Куртки</option>
              <option value="pants">Брюки</option>
              <option value="jeans">Джинсы</option>
              <option value="sneakers">Кроссовки</option>
              <option value="caps">Кепки</option>
              <option value="bags">Сумки</option>
            </select>
            <select value={raritySlug} onChange={(e) => setRaritySlug(e.target.value)} className="border border-[#E5E5E5] rounded px-3 py-2 text-xs">
              <option value="common">Common</option>
              <option value="uncommon">Uncommon</option>
              <option value="rare">Rare</option>
              <option value="epic">Epic</option>
              <option value="legendary">Legendary</option>
            </select>
          </div>
          <input required type="number" min={1} placeholder="Цена" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full border border-[#E5E5E5] rounded px-3 py-2 text-xs" />
          <input type="file" accept="image/*" required onChange={(e) => setFile(e.target.files ? e.target.files.item(0) : null)} className="text-xs" />
          <button type="submit" disabled={busy} className="w-full bg-[#222222] text-white text-xs py-2.5 rounded disabled:opacity-50">
            {busy ? 'Загрузка...' : 'Создать товар'}
          </button>
        </form>

        <div className="border border-[#E5E5E5] rounded-lg p-5 space-y-2 max-h-[420px] overflow-y-auto">
          <h2 className="font-bold text-sm mb-2">Каталог товаров ({catalog.length})</h2>
          {catalog.map((c) => (
            <div key={c.id} className="flex justify-between items-center p-2.5 border border-[#E5E5E5] rounded text-xs">
              <div>
                <span className="font-semibold">{c.name}</span> — {c.base_price} COINS {!c.is_in_shop && '(Скрыт)'}
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditItem(c);
                  setEditFile(null);
                }}
                className="px-3 py-1 border border-[#E5E5E5] rounded hover:bg-[#F5F5F5]"
              >
                Изменить
              </button>
            </div>
          ))}
        </div>
      </div>

      {editItem && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleEditSave} className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-lg max-w-md w-full p-6 space-y-3 text-xs">
            <h3 className="font-bold text-base">Редактировать товар</h3>
            <input required value={editItem.name} onChange={(e) => setEditItem({ ...editItem, name: e.target.value })} className="w-full border border-[#E5E5E5] rounded px-3 py-2" />
            <input required type="number" min={1} value={editItem.base_price} onChange={(e) => setEditItem({ ...editItem, base_price: Number(e.target.value) })} className="w-full border border-[#E5E5E5] rounded px-3 py-2" />
            <input type="file" accept="image/*" onChange={(e) => setEditFile(e.target.files ? e.target.files.item(0) : null)} />
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={editItem.is_in_shop} onChange={(e) => setEditItem({ ...editItem, is_in_shop: e.target.checked })} />
              <span>Показывать в магазине</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditItem(null)} className="px-4 py-2 border border-[#E5E5E5] rounded">Отмена</button>
              <button type="submit" disabled={busy} className="px-4 py-2 bg-[#222222] text-white rounded disabled:opacity-50">
                {busy ? 'Сохранение...' : 'Сохранить'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
