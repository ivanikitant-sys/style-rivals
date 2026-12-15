'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isRegister) {
        const { error: err } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { username, language: 'ru' } },
        });
        if (err) throw err;
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
      }
      router.push('/shop');
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Ошибка входа');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] flex items-center justify-center p-4">
      <div className="w-full max-w-sm border border-[#E5E5E5] p-8 rounded-lg">
        <h1 className="text-xl font-bold">STYLE RIVALS</h1>
        <p className="text-xs text-[#777777] tracking-widest mb-6">COLLECT. STYLE. COMPETE.</p>

        {error && <div className="mb-4 p-3 text-xs bg-red-50 text-red-700 border border-red-200 rounded">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <input
              type="text"
              placeholder="Имя игрока"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full border border-[#E5E5E5] rounded px-3 py-2 text-sm"
            />
          )}
          <input
            type="email"
            placeholder="Email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-[#E5E5E5] rounded px-3 py-2 text-sm"
          />
          <input
            type="password"
            placeholder="Пароль (минимум 6 символов)"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-[#E5E5E5] rounded px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#222222] text-white text-sm py-2.5 rounded hover:bg-[#111111]"
          >
            {loading ? 'Загрузка...' : isRegister ? 'Создать аккаунт' : 'Войти'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => setIsRegister(!isRegister)}
          className="w-full text-center text-xs text-[#777777] mt-4 hover:text-[#111111]"
        >
          {isRegister ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Зарегистрироваться'}
        </button>
      </div>
    </div>
  );
}
