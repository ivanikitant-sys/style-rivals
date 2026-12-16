'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export interface PlayerRow {
  id: string;
  username: string;
  avatar_url: string | null;
  level: number;
  rating: number;
  role: string;
  is_banned: boolean;
}

interface Props {
  adminId: string;
  players: PlayerRow[];
  onRefresh: () => void;
  setMsg: (text: string | null) => void;
}

export function AdminPlayersTab({ adminId, players, onRefresh, setMsg }: Props) {
  const supabase = createClient();
  const [editPlayer, setEditPlayer] = useState<PlayerRow | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPlayer) return;
    setSaving(true);
    setMsg(null);

    try {
      let avatarUrl = editPlayer.avatar_url || '';

      if (avatarFile) {
        const ext = avatarFile.name.split('.').pop() || 'png';
        const rand = Math.random().toString(36).substring(2, 8);
        const path = `avatars/${editPlayer.id}_${Date.now()}_${rand}.${ext}`;

        const { error: upErr } = await supabase.storage.from('clothing-images').upload(path, avatarFile);
        if (upErr) throw upErr;

        avatarUrl = supabase.storage.from('clothing-images').getPublicUrl(path).data.publicUrl;
      }

      const { error } = await supabase.rpc('admin_full_edit_player', {
        p_admin_id: adminId,
        p_target_user_id: editPlayer.id,
        p_username: editPlayer.username.trim(),
        p_avatar_url: avatarUrl,
        p_level: Number(editPlayer.level),
        p_rating: Number(editPlayer.rating),
        p_role: editPlayer.role,
        p_is_banned: editPlayer.is_banned,
      });

      if (error) throw error;

      setMsg(`Профиль @${editPlayer.username} успешно обновлён`);
      setEditPlayer(null);
      setAvatarFile(null);
      onRefresh();
    } catch (err: unknown) {
      setMsg('Ошибка: ' + (err instanceof Error ? err.message : 'Сбой сохранения'));
    } finally {
      setSaving(false);
    }
  };

  const manageWardrobe = async (targetId: string, mode: 'repair_all' | 'clear_all', text: string) => {
    setMsg(null);
    const { error } = await supabase.rpc('admin_manage_wardrobe', {
      p_admin_id: adminId,
      p_target_user_id: targetId,
      p_mode: mode,
    });
    setMsg(error ? 'Ошибка: ' + error.message : text);
  };

  return (
    <div>
      <div className="border border-[#E5E5E5] rounded-lg overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F5F5F5] border-b border-[#E5E5E5]">
            <tr>
              <th className="p-3">Игрок</th>
              <th className="p-3">Уровень / Рейтинг</th>
              <th className="p-3">Роль / Статус</th>
              <th className="p-3">Управление</th>
            </tr>
          </thead>
          <tbody>
            {players.map((pl) => (
              <tr key={pl.id} className="border-b border-[#E5E5E5] last:border-0">
                <td className="p-3 flex items-center gap-2.5">
                  <img
                    src={pl.avatar_url || `https://dicebear.com{encodeURIComponent(pl.username)}`}
                    alt={pl.username}
                    className="w-8 h-8 rounded-full object-cover border border-[#E5E5E5] bg-white"
                  />
                  <span className="font-bold">@{pl.username}</span>
                </td>
                <td className="p-3">Lvl {pl.level} • {pl.rating} pts</td>
                <td className="p-3">
                  {pl.role.toUpperCase()}{' '}
                  {pl.is_banned && <span className="text-red-600 font-bold">(БАН)</span>}
                </td>
                <td className="p-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditPlayer(pl);
                      setAvatarFile(null);
                    }}
                    className="px-2.5 py-1 bg-[#222222] text-white rounded hover:bg-[#111111]"
                  >
                    Изменить
                  </button>
                  <button
                    type="button"
                    onClick={() => manageWardrobe(pl.id, 'repair_all', `Все вещи @${pl.username} починены до 0%`)}
                    className="px-2.5 py-1 border border-[#E5E5E5] rounded hover:bg-[#F5F5F5]"
                  >
                    Починить всё
                  </button>
                  <button
                    type="button"
                    onClick={() => manageWardrobe(pl.id, 'clear_all', `Гардероб @${pl.username} полностью очищен`)}
                    className="px-2.5 py-1 border border-[#E5E5E5] text-red-600 rounded hover:bg-[#F5F5F5]"
                  >
                    Очистить шкаф
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editPlayer && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleSave} className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-lg max-w-md w-full p-6 space-y-3 text-xs">
            <h3 className="font-bold text-base">Профиль @{editPlayer.username}</h3>
            <div>
              <label className="block text-[#777777] mb-1">Никнейм</label>
              <input
                required
                value={editPlayer.username}
                onChange={(e) => setEditPlayer({ ...editPlayer, username: e.target.value })}
                className="w-full border border-[#E5E5E5] rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-[#777777] mb-1">Загрузить новый аватар</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[#777777] mb-1">Уровень</label>
                <input
                  type="number"
                  min={1}
                  value={editPlayer.level}
                  onChange={(e) => setEditPlayer({ ...editPlayer, level: Number(e.target.value) })}
                  className="w-full border border-[#E5E5E5] rounded px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-[#777777] mb-1">Рейтинг</label>
                <input
                  type="number"
                  min={0}
                  value={editPlayer.rating}
                  onChange={(e) => setEditPlayer({ ...editPlayer, rating: Number(e.target.value) })}
                  className="w-full border border-[#E5E5E5] rounded px-3 py-2"
                />
              </div>
            </div>
            <div className="flex items-center justify-between pt-1">
              <select
                value={editPlayer.role}
                onChange={(e) => setEditPlayer({ ...editPlayer, role: e.target.value })}
                className="border border-[#E5E5E5] rounded px-3 py-2"
              >
                <option value="player">Player</option>
                <option value="admin">Admin</option>
              </select>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editPlayer.is_banned}
                  onChange={(e) => setEditPlayer({ ...editPlayer, is_banned: e.target.checked })}
                />
                <span>Забанить аккаунт</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditPlayer(null)}
                className="px-4 py-2 border border-[#E5E5E5] rounded hover:bg-[#F5F5F5]"
              >
                Отмена
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-[#222222] text-white rounded hover:bg-[#111111] disabled:opacity-50"
              >
                {saving ? 'Сохранение...' : 'Сохранить'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
