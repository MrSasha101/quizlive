// Історія проведених ігор ведучого із загальною статистикою.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, EmptyState, Spinner, StatCard } from '../components/ui.jsx';
import Button from '../components/Button.jsx';
import { api } from '../lib/api.js';
import { formatDate, percent } from '../lib/constants.js';

export default function History() {
  const [games, setGames] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/games').then((d) => setGames(d.games)).catch((e) => setError(e.message));
  }, []);

  if (error) return <Alert>{error}</Alert>;
  if (!games) return <Spinner />;

  const totalPlayers = games.reduce((s, g) => s + g.playersCount, 0);
  const avgRate = games.length ? games.reduce((s, g) => s + g.avgCorrectRate, 0) / games.length : 0;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-extrabold">Історія ігор</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Проведено ігор" value={games.length} />
        <StatCard label="Учасників загалом" value={totalPlayers} />
        <StatCard label="Середня частка правильних" value={percent(avgRate)} />
      </div>

      {games.length === 0 ? (
        <EmptyState title="Ще не проведено жодної гри" text="Запустіть вікторину з кабінету — результати з'являться тут." action={<Button to="/dashboard">До вікторин</Button>} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b border-black/5 text-ink/55">
              <tr>
                <th className="px-5 py-3 font-semibold">Вікторина</th>
                <th className="px-5 py-3 font-semibold">Дата</th>
                <th className="px-5 py-3 font-semibold">Гравців</th>
                <th className="px-5 py-3 font-semibold">Переможець</th>
                <th className="px-5 py-3 font-semibold">Правильних</th>
              </tr>
            </thead>
            <tbody>
              {games.map((g) => (
                <tr key={g.id} className="border-b border-black/5 last:border-0 hover:bg-brand-50/50">
                  <td className="px-5 py-3 font-bold"><Link className="text-brand-700 hover:underline" to={`/history/${g.id}`}>{g.quizTitle}</Link></td>
                  <td className="px-5 py-3 text-ink/70">{formatDate(g.finishedAt)}</td>
                  <td className="px-5 py-3 tabular-nums">{g.playersCount}</td>
                  <td className="px-5 py-3">{g.winner || '—'}</td>
                  <td className="px-5 py-3 tabular-nums">{percent(g.avgCorrectRate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
