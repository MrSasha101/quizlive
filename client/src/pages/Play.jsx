// Екран гравця (телефон): очікування, вибір відповіді, результат, фінальне місце.
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/Button.jsx';
import AnswerButton from '../components/AnswerButton.jsx';
import Timer from '../components/Timer.jsx';
import Leaderboard from '../components/Leaderboard.jsx';
import { Alert, Spinner } from '../components/ui.jsx';
import { emitAck, getSocket, playerSession } from '../lib/socket.js';

export default function Play() {
  const navigate = useNavigate();
  const session = playerSession.get();
  const [view, setView] = useState('CONNECTING'); // CONNECTING | LOBBY | QUESTION | ANSWERED | RESULT | WAITING | FINISHED | ENDED
  const [me, setMe] = useState({ nickname: session?.nickname, score: 0 });
  const [question, setQuestion] = useState(null);
  const [selected, setSelected] = useState(null);
  const [result, setResult] = useState(null);
  const [ranking, setRanking] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!session) { navigate('/', { replace: true }); return undefined; }
    const socket = getSocket();

    const rejoin = () =>
      emitAck('player:rejoin', { pin: session.pin, playerId: session.playerId })
        .then(({ snapshot: s }) => {
          if (s.me) setMe(s.me);
          if (s.state === 'LOBBY') setView('LOBBY');
          else if (s.state === 'QUESTION') {
            setQuestion({ ...s.question, startedAt: Date.now() - (s.question.timeLimit - s.question.remaining) * 1000 });
            setView(s.answered ? 'ANSWERED' : 'QUESTION');
          } else if (s.state === 'FINISHED') { setRanking(s.ranking || []); setView('FINISHED'); playerSession.clear(); }
          else setView((v) => (v === 'CONNECTING' ? 'WAITING' : v));
        })
        .catch((e) => { setMessage(e.message); setView('ENDED'); playerSession.clear(); });

    rejoin();
    const handlers = {
      connect: rejoin,
      'question:start': (q) => {
        setQuestion({ ...q, startedAt: Date.now() });
        setSelected(null);
        setResult(null);
        setError('');
        setView('QUESTION');
      },
      'answer:result': (r) => {
        setResult(r);
        setMe((m) => ({ ...m, score: r.score }));
        setView('RESULT');
      },
      'game:finished': (d) => { setRanking(d.ranking); setView('FINISHED'); playerSession.clear(); },
      'player:kicked': () => { setMessage('Ведучий вилучив вас із гри'); setView('ENDED'); playerSession.clear(); },
      'game:closed': () => { setMessage('Ведучий завершив гру'); setView('ENDED'); playerSession.clear(); },
    };
    Object.entries(handlers).forEach(([e, h]) => socket.on(e, h));
    return () => Object.entries(handlers).forEach(([e, h]) => socket.off(e, h));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const answer = async (option) => {
    setSelected(option);
    setView('ANSWERED');
    try {
      await emitAck('player:answer', { option });
    } catch (e) {
      setError(e.message);
    }
  };

  const myRank = ranking.find((r) => r.id === session?.playerId);
  const bg = view === 'RESULT' ? (result?.correct ? 'bg-emerald-600' : 'bg-rose-600') : 'stage';

  return (
    <div className={`${bg} flex min-h-screen flex-col text-white transition-colors`}>
      <header className="flex items-center justify-between px-4 py-3 font-bold">
        <span className="truncate">{me.nickname}</span>
        <span className="rounded-lg bg-black/20 px-3 py-1 tabular-nums">{me.score} балів</span>
      </header>

      <main className="flex flex-1 flex-col px-4 pb-6">
        {view === 'CONNECTING' && <Spinner dark label="Підключення…" />}

        {view === 'LOBBY' && (
          <Center>
            <div className="text-5xl">✓</div>
            <h1 className="text-3xl font-extrabold">Ви в грі!</h1>
            <p className="text-white/75">Бачите свій нікнейм на екрані ведучого? Чекайте на початок.</p>
          </Center>
        )}

        {view === 'QUESTION' && question && (
          <div className="flex flex-1 flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-bold text-white/70">Питання {question.index + 1} з {question.total}</span>
              <Timer key={question.index} seconds={question.timeLimit} startedAt={question.startedAt} size={56} />
            </div>
            <p className="text-center text-xl font-extrabold">{question.text}</p>
            <div className={`grid flex-1 gap-3 ${question.options.length > 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {question.options.map((text, i) => (
                <AnswerButton key={i} index={i} text={text} onClick={() => answer(i)} />
              ))}
            </div>
          </div>
        )}

        {view === 'ANSWERED' && (
          <Center>
            <span className="h-10 w-10 animate-spin rounded-full border-4 border-white border-t-transparent" />
            <h1 className="text-2xl font-extrabold">Відповідь прийнято</h1>
            <p className="text-white/75">Чекаємо на інших гравців…</p>
            {error && <Alert>{error}</Alert>}
          </Center>
        )}

        {view === 'WAITING' && (
          <Center>
            <span className="h-10 w-10 animate-spin rounded-full border-4 border-white border-t-transparent" />
            <h1 className="text-2xl font-extrabold">Ви знову в грі</h1>
            <p className="text-white/75">Наступне питання з'явиться, щойно ведучий його покаже.</p>
          </Center>
        )}

        {view === 'RESULT' && result && (
          <Center>
            <div className="animate-pop text-7xl">{result.correct ? '✓' : '✕'}</div>
            <h1 className="text-3xl font-extrabold">
              {result.correct ? 'Правильно!' : result.answered ? 'Неправильно' : 'Час вийшов'}
            </h1>
            {result.correct && (
              <p className="rounded-xl bg-black/20 px-4 py-2 text-xl font-extrabold">
                +{result.points}{result.bonus ? ` +${result.bonus} за серію ×${result.streak}` : ''}
              </p>
            )}
            <p className="text-lg font-semibold text-white/85">Ви на {result.rank}-му місці з {result.totalPlayers}</p>
          </Center>
        )}

        {view === 'FINISHED' && (
          <div className="mx-auto flex w-full max-w-md flex-col gap-5 pt-4">
            <div className="text-center">
              <div className="text-sm font-bold uppercase tracking-wide text-white/65">Гру завершено</div>
              <h1 className="text-4xl font-extrabold">{myRank ? `${myRank.rank}-е місце` : 'Дякуємо за гру!'}</h1>
              {myRank && <p className="text-white/80">{myRank.score} балів · {myRank.correctCount} правильних</p>}
            </div>
            <Leaderboard ranking={ranking} highlightId={session?.playerId} dark />
            <Button variant="light" to="/">На головну</Button>
          </div>
        )}

        {view === 'ENDED' && (
          <Center>
            <h1 className="text-2xl font-extrabold">{message || 'Гру завершено'}</h1>
            <Button variant="light" to="/">На головну</Button>
          </Center>
        )}
      </main>
    </div>
  );
}

const Center = ({ children }) => <div className="flex flex-1 animate-rise flex-col items-center justify-center gap-4 text-center">{children}</div>;
