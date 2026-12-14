// Екран ведучого (для проектора/великого екрана): лобі, питання, результати, рейтинг, фінал.
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import AnswerButton from '../components/AnswerButton.jsx';
import QuestionCard from '../components/QuestionCard.jsx';
import Timer from '../components/Timer.jsx';
import Leaderboard from '../components/Leaderboard.jsx';
import { Alert, Logo, PinDisplay, Spinner } from '../components/ui.jsx';
import { emitAck, getSocket, hostSession } from '../lib/socket.js';
import { tokenStore } from '../lib/api.js';

export default function HostGame() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [game, setGame] = useState({ state: 'CONNECTING' });
  const [players, setPlayers] = useState([]);
  const [question, setQuestion] = useState(null);
  const [answersCount, setAnswersCount] = useState(0);
  const [reveal, setReveal] = useState(null);
  const [ranking, setRanking] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const pinRef = useRef(null);
  const created = useRef(false);

  useEffect(() => {
    const socket = getSocket();
    const token = tokenStore.get();

    const applySnapshot = (s) => {
      setGame({ state: s.state, pin: s.pin, title: s.quizTitle, isLast: s.isLast });
      setPlayers(s.players || []);
      setAnswersCount(s.answersCount || 0);
      setReveal(s.reveal || null);
      if (s.ranking) setRanking(s.ranking);
      if (s.question) setQuestion({ ...s.question, startedAt: Date.now() - (s.question.timeLimit - s.question.remaining) * 1000 });
    };

    // Захист від подвійного створення гри у StrictMode.
    // Якщо сторінку оновили посеред гри, повертаємося до тієї самої гри, а не створюємо нову.
    if (!created.current) {
      created.current = true;
      const create = () =>
        emitAck('host:create', { token, quizId })
          .then((res) => { pinRef.current = res.pin; hostSession.set(quizId, res.pin); applySnapshot(res.snapshot); })
          .catch((e) => setError(e.message));
      const savedPin = hostSession.get(quizId);
      if (savedPin) {
        emitAck('host:reconnect', { token, pin: savedPin })
          .then((r) => { pinRef.current = savedPin; applySnapshot(r.snapshot); })
          .catch(() => { hostSession.clear(quizId); create(); });
      } else {
        create();
      }
    }

    const onReconnect = () => {
      if (pinRef.current) emitAck('host:reconnect', { token, pin: pinRef.current }).then((r) => applySnapshot(r.snapshot)).catch(() => {});
    };
    const handlers = {
      connect: onReconnect,
      'lobby:players': setPlayers,
      'question:start': (q) => {
        setQuestion({ ...q, startedAt: Date.now() });
        setAnswersCount(0);
        setReveal(null);
        setGame((g) => ({ ...g, state: 'QUESTION' }));
      },
      'question:answers-count': (d) => setAnswersCount(d.count),
      'question:reveal': (r) => { setReveal(r); setGame((g) => ({ ...g, state: 'REVEAL' })); },
      leaderboard: (d) => { setRanking(d.ranking); setGame((g) => ({ ...g, state: 'LEADERBOARD', isLast: d.isLast })); },
      'game:finished': (d) => { setRanking(d.ranking); setGame((g) => ({ ...g, state: 'FINISHED' })); hostSession.clear(quizId); },
    };
    Object.entries(handlers).forEach(([e, h]) => socket.on(e, h));
    return () => Object.entries(handlers).forEach(([e, h]) => socket.off(e, h));
  }, [quizId]);

  const act = async (event, data) => {
    setBusy(true);
    setError('');
    try { await emitAck(event, data); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const closeGame = async () => {
    if (game.state !== 'FINISHED' && !window.confirm('Завершити гру достроково? Результати не збережуться.')) return;
    if (game.state !== 'FINISHED') await act('host:close');
    hostSession.clear(quizId);
    navigate('/dashboard');
  };

  const joinUrl = game.pin ? `${window.location.host}/join/${game.pin}` : '';

  return (
    <div className="stage flex min-h-screen flex-col text-white">
      <header className="flex items-center justify-between gap-3 px-4 py-3 md:px-8">
        <Logo light />
        <div className="flex items-center gap-3">
          {game.pin && game.state !== 'LOBBY' && (
            <span className="hidden rounded-xl bg-white/10 px-3 py-1.5 text-sm font-bold sm:inline">PIN <PinDisplay pin={game.pin} /></span>
          )}
          <Button variant="light" size="sm" onClick={closeGame}>{game.state === 'FINISHED' ? 'До кабінету' : 'Завершити'}</Button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 pb-10 md:px-8">
        {error && <Alert>{error}</Alert>}

        {game.state === 'CONNECTING' && !error && <Spinner dark label="Створюємо гру…" />}

        {game.state === 'LOBBY' && (
          <div className="flex flex-col gap-6">
            <section className="animate-pop rounded-3xl bg-white p-6 text-center text-ink shadow-2xl md:p-10">
              <p className="text-lg font-semibold text-ink/60">Відкрийте <b className="text-ink">{window.location.host}</b> і введіть PIN-код</p>
              <div className="my-3 text-6xl text-brand-600 md:text-8xl"><PinDisplay pin={game.pin} /></div>
              <p className="text-sm text-ink/50">або перейдіть за посиланням: <span className="font-semibold text-ink/70">{joinUrl}</span></p>
            </section>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-extrabold">{game.title} · гравців: {players.length}</h2>
              <Button variant="light" size="lg" onClick={() => act('host:start')} loading={busy} disabled={!players.length}>Почати гру</Button>
            </div>
            {players.length === 0 ? (
              <p className="animate-pulse text-center text-lg text-white/70">Очікуємо на гравців…</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {players.map((p) => (
                  <li key={p.id} className={`group flex animate-pop items-center gap-2 rounded-xl bg-white/15 px-4 py-2 font-bold ${p.connected ? '' : 'opacity-50'}`}>
                    {p.nickname}
                    <button type="button" aria-label={`Вилучити ${p.nickname}`} onClick={() => act('host:kick', { playerId: p.id })}
                      className="text-white/50 hover:text-white">✕</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {(game.state === 'QUESTION' || game.state === 'REVEAL') && question && (
          <div className="flex flex-1 flex-col gap-6">
            <QuestionCard index={question.index} total={question.total} text={question.text} multiplier={question.multiplier} dark />
            <div className="flex items-center justify-between gap-4">
              {game.state === 'QUESTION' ? (
                <Timer key={question.index} seconds={question.timeLimit} startedAt={question.startedAt} />
              ) : (
                <p className="max-w-xl text-lg font-semibold text-white/85">{reveal?.explanation || 'Правильну відповідь позначено галочкою'}</p>
              )}
              <div className="text-right">
                <div className="text-4xl font-extrabold tabular-nums">{game.state === 'QUESTION' ? answersCount : reveal?.distribution.reduce((a, b) => a + b, 0)}</div>
                <div className="text-sm font-semibold text-white/70">відповідей</div>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {question.options.map((text, i) => (
                <AnswerButton
                  key={i}
                  index={i}
                  text={text}
                  reveal={game.state === 'REVEAL' ? reveal?.correct.includes(i) : null}
                  count={game.state === 'REVEAL' ? reveal?.distribution[i] : null}
                />
              ))}
            </div>
            <div className="mt-auto flex justify-end">
              <Button variant="light" size="lg" onClick={() => act('host:next')} loading={busy}>
                {game.state === 'QUESTION' ? 'Завершити питання' : 'Показати рейтинг'}
              </Button>
            </div>
          </div>
        )}

        {game.state === 'LEADERBOARD' && (
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
            <h2 className="text-center text-3xl font-extrabold">Рейтинг</h2>
            <Leaderboard ranking={ranking} dark />
            <Button variant="light" size="lg" className="self-center" onClick={() => act('host:next')} loading={busy}>
              {game.isLast ? 'Підсумки гри' : 'Наступне питання'}
            </Button>
          </div>
        )}

        {game.state === 'FINISHED' && <Podium ranking={ranking} onHistory={() => navigate('/history')} />}
      </main>
    </div>
  );
}

function Podium({ ranking, onHistory }) {
  const order = [1, 0, 2]; // 2-ге, 1-ше, 3-тє місце
  const heights = ['h-40', 'h-28', 'h-20'];
  return (
    <div className="flex flex-col items-center gap-8">
      <h2 className="text-4xl font-extrabold">Переможці</h2>
      <div className="flex items-end justify-center gap-3">
        {order.map((i) => ranking[i] && (
          <div key={ranking[i].id} className="flex w-28 animate-rise flex-col items-center gap-2 md:w-40" style={{ animationDelay: `${(2 - i) * 250}ms` }}>
            <span className="max-w-full truncate text-lg font-extrabold">{ranking[i].nickname}</span>
            <span className="text-sm font-bold text-white/75">{ranking[i].score} балів</span>
            <div className={`grid w-full place-items-center rounded-t-2xl bg-white/90 text-4xl font-extrabold text-brand-700 ${heights[i]}`}>{i + 1}</div>
          </div>
        ))}
      </div>
      <div className="w-full max-w-2xl"><Leaderboard ranking={ranking} dark showStats limit={50} /></div>
      <Button variant="light" onClick={onHistory}>Переглянути статистику гри</Button>
    </div>
  );
}
