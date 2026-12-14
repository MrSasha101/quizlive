// Круговий таймер зворотного відліку. Використовується на екрані ведучого,
// на екрані гравця та в редакторі (попередній перегляд ліміту часу).
import { useEffect, useState } from 'react';

export default function Timer({ seconds, startedAt, size = 88, running = true, onLight = false }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [running]);

  const elapsed = running && startedAt ? (now - startedAt) / 1000 : 0;
  const remaining = Math.max(0, seconds - elapsed);
  const progress = seconds ? remaining / seconds : 0;
  const r = size / 2 - 6;
  const c = 2 * Math.PI * r;
  const urgent = running && remaining <= 5;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="timer" aria-label={`Залишилось ${Math.ceil(remaining)} секунд`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth="8" fill="none" className={onLight ? 'stroke-black/10' : 'stroke-white/20'} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth="8"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - progress)}
          className={`transition-[stroke-dashoffset] duration-100 ${urgent ? 'stroke-rose-500' : onLight ? 'stroke-brand-500' : 'stroke-white'}`}
        />
      </svg>
      <span className={`absolute inset-0 grid place-items-center font-extrabold tabular-nums ${size > 70 ? 'text-3xl' : 'text-lg'} ${urgent ? 'text-rose-500' : onLight ? 'text-ink' : 'text-white'}`}>
        {Math.ceil(remaining)}
      </span>
    </div>
  );
}
