// Детальні результати однієї гри: рейтинг, статистика по питаннях, експорт у CSV.
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Leaderboard from '../components/Leaderboard.jsx';
import { Alert, Spinner, StatCard } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { formatDate, percent } from '../lib/constants.js';

export default function GameDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [game, setGame] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/games/${id}`).then((d) => setGame(d.game)).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <Alert>{error}</Alert>;
  if (!game) return <Spinner />;

  const hardestIndex = game.questions.reduce((best, q, i, arr) => (q.correctRate < arr[best].correctRate ? i : best), 0);
  const hardest = game.questions[hardestIndex];
  const remove = async () => {
    if (!window.confirm('Видалити запис про цю гру?')) return;
    await api.del(`/games/${id}`);
    navigate('/history');
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Button variant="ghost" size="sm" to="/history" className="!px-0">← Історія ігор</Button>
          <h1 className="text-3xl font-extrabold">{game.quizTitle}</h1>
          <p className="text-ink/60">{formatDate(game.finishedAt)} · PIN {game.pin}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => api.download(`/games/${id}/export.csv`, `results-${game.pin}.csv`)}>Експорт CSV</Button>
          <Button variant="danger" onClick={remove}>Видалити</Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Учасників" value={game.playersCount} />
        <StatCard label="Переможець" value={game.ranking[0]?.nickname || '—'} />
        <StatCard label="Найскладніше питання" value={hardest ? `№${hardestIndex + 1} · ${percent(hardest.correctRate)}` : '—'} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-extrabold">Рейтинг</h2>
          <Leaderboard ranking={game.ranking} showStats limit={100} />
        </section>
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-extrabold">Статистика по питаннях</h2>
          <div className="card flex flex-col divide-y divide-black/5">
            {game.questions.map((q, i) => (
              <div key={i} className="flex flex-col gap-2 px-5 py-4">
                <div className="flex justify-between gap-3 text-sm">
                  <span className="font-bold">{i + 1}. {q.text}</span>
                  <span className="shrink-0 font-extrabold tabular-nums">{percent(q.correctRate)}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-black/5">
                  <div className={`h-full rounded-full ${q.correctRate >= 0.5 ? 'bg-emerald-500' : 'bg-rose-500'}`} style={{ width: percent(q.correctRate) }} />
                </div>
                <span className="text-xs text-ink/50">Середній час відповіді: {q.avgTime ?? '—'} с</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
