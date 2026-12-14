// Таблиця рейтингу гравців. Використовується: проміжний рейтинг і фінал у ведучого,
// фінальний екран гравця, сторінка деталей проведеної гри.
const MEDALS = ['bg-amber-400', 'bg-slate-300', 'bg-orange-400'];

export default function Leaderboard({ ranking, highlightId = null, limit = 10, dark = false, showStats = false }) {
  const rows = ranking.slice(0, limit);
  if (!rows.length) return <p className={dark ? 'text-white/70' : 'text-ink/60'}>Немає учасників</p>;
  return (
    <ol className="flex flex-col gap-2">
      {rows.map((p, i) => (
        <li
          key={p.id}
          style={{ animationDelay: `${i * 60}ms` }}
          className={[
            'flex animate-rise items-center gap-3 rounded-xl px-4 py-3',
            dark ? 'bg-white/10 text-white' : 'bg-white text-ink border border-black/5',
            p.id === highlightId ? (dark ? 'ring-2 ring-white' : 'ring-2 ring-brand-500') : '',
          ].join(' ')}
        >
          <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-extrabold ${MEDALS[p.rank - 1] ? `${MEDALS[p.rank - 1]} text-ink` : dark ? 'bg-white/15' : 'bg-black/5'}`}>
            {p.rank}
          </span>
          <span className="min-w-0 flex-1 truncate font-bold">{p.nickname}</span>
          {showStats && (
            <span className={`hidden text-sm sm:inline ${dark ? 'text-white/70' : 'text-ink/60'}`}>
              {p.correctCount} прав. · {p.totalTime} с
            </span>
          )}
          <span className="font-extrabold tabular-nums">{p.score}</span>
        </li>
      ))}
    </ol>
  );
}
