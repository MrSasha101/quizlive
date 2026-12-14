// Головна сторінка: вхід у гру за PIN-кодом і перехід до створення вікторин.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/Button.jsx';
import AnswerShape from '../components/AnswerShape.jsx';
import { Alert, Logo } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Home() {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();

  const submit = async (e) => {
    e.preventDefault();
    const clean = pin.replace(/\D/g, '');
    if (clean.length !== 6) return setError('PIN-код складається з 6 цифр');
    setLoading(true);
    setError('');
    try {
      const g = await api.get(`/games/check/${clean}`);
      if (!g.joinable) throw new Error('Ця гра вже розпочалася');
      navigate(`/join/${clean}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="stage flex min-h-screen flex-col text-white">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4">
        <Logo light />
        <Button variant="light" size="sm" to={user ? '/dashboard' : '/login'}>
          {user ? 'Мій кабінет' : 'Увійти як ведучий'}
        </Button>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-4 pb-12 md:grid-cols-2">
        <section className="animate-rise">
          <h1 className="text-4xl font-extrabold leading-[1.05] md:text-6xl">Вікторини, у які грають усі одночасно</h1>
          <p className="mt-5 max-w-md text-lg text-white/80">
            Ведучий показує питання на великому екрані, учасники відповідають зі своїх телефонів, а рейтинг оновлюється миттєво.
          </p>
          <div className="mt-8 flex gap-3 text-white/90">
            {['triangle', 'diamond', 'circle', 'square'].map((s, i) => (
              <span key={s} className={`grid h-12 w-12 place-items-center rounded-xl ${['bg-rose-500', 'bg-sky-500', 'bg-amber-500', 'bg-emerald-500'][i]}`}>
                <AnswerShape shape={s} />
              </span>
            ))}
          </div>
        </section>

        <section className="animate-pop rounded-3xl bg-white p-6 text-ink shadow-2xl md:p-8">
          <h2 className="text-2xl font-extrabold">Приєднатися до гри</h2>
          <p className="mt-1 text-ink/60">Введіть PIN-код з екрана ведучого</p>
          <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
            <input
              className="input text-center text-3xl font-extrabold tracking-[0.3em]"
              inputMode="numeric"
              autoComplete="off"
              maxLength={7}
              placeholder="000000"
              aria-label="PIN-код гри"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/[^\d ]/g, ''))}
            />
            <Alert>{error}</Alert>
            <Button size="lg" type="submit" loading={loading}>Увійти в гру</Button>
          </form>
          <div className="mt-6 border-t border-black/5 pt-5 text-center text-sm text-ink/60">
            Хочете провести власну вікторину?{' '}
            <Button variant="ghost" size="sm" to={user ? '/dashboard' : '/register'} className="!px-1 text-brand-600">
              Створити безкоштовно
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}
