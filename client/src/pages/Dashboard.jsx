// Кабінет ведучого: список вікторин, пошук, запуск гри, дублювання, видалення.
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/Button.jsx';
import { Alert, EmptyState, Spinner } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { formatDate } from '../lib/constants.js';
import { hostSession } from '../lib/socket.js';

// «1 питання», «2–4 питання», «5+ питань» (з урахуванням 11–14)
const plural = (n) => {
  const d = n % 10, h = n % 100;
  return d >= 1 && d <= 4 && !(h >= 11 && h <= 14) ? 'питання' : 'питань';
};

export default function Dashboard() {
  const [quizzes, setQuizzes] = useState(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const load = () => api.get('/quizzes').then((d) => setQuizzes(d.quizzes)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return (quizzes || []).filter((q) => q.title.toLowerCase().includes(s));
  }, [quizzes, search]);

  const duplicate = async (id) => {
    try { await api.post(`/quizzes/${id}/duplicate`); load(); } catch (e) { setError(e.message); }
  };
  const remove = async (q) => {
    if (!window.confirm(`Видалити вікторину «${q.title}»?`)) return;
    try { await api.del(`/quizzes/${q.id}`); load(); } catch (e) { setError(e.message); }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Мої вікторини</h1>
          <p className="text-ink/60">Створіть вікторину та запустіть гру для аудиторії.</p>
        </div>
        <Button to="/quizzes/new">+ Нова вікторина</Button>
      </div>

      <input className="input max-w-sm" placeholder="Пошук за назвою…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Пошук вікторин" />
      <Alert>{error}</Alert>

      {quizzes === null ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={quizzes.length ? 'Нічого не знайдено' : 'Поки що немає вікторин'}
          text={quizzes.length ? 'Спробуйте інший запит.' : 'Створіть першу вікторину — це займе кілька хвилин.'}
          action={!quizzes.length && <Button to="/quizzes/new">Створити вікторину</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((q, i) => (
            <article key={q.id} className="card flex animate-rise flex-col p-5" style={{ animationDelay: `${i * 40}ms` }}>
              <div className="mb-3 h-2 w-14 rounded-full bg-gradient-to-r from-brand-500 to-rose-400" />
              <h2 className="text-lg font-extrabold leading-snug">{q.title}</h2>
              <p className="mt-1 line-clamp-2 flex-1 text-sm text-ink/60">{q.description || 'Без опису'}</p>
              <div className="mt-3 text-xs font-semibold text-ink/45">
                {q.questionsCount} {plural(q.questionsCount)} · змінено {formatDate(q.updatedAt)}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" onClick={() => { hostSession.clear(q.id); navigate(`/host/${q.id}`); }}>▶ Запустити</Button>
                <Button size="sm" variant="secondary" to={`/quizzes/${q.id}/edit`}>Редагувати</Button>
                <Button size="sm" variant="ghost" onClick={() => duplicate(q.id)}>Копія</Button>
                <Button size="sm" variant="danger" onClick={() => remove(q)}>Видалити</Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
