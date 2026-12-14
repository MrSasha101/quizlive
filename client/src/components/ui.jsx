// Дрібні допоміжні компоненти інтерфейсу.
export function Spinner({ label = 'Завантаження…', dark = false }) {
  return (
    <div className={`flex items-center justify-center gap-3 py-16 ${dark ? 'text-white/80' : 'text-ink/60'}`}>
      <span className="h-6 w-6 animate-spin rounded-full border-[3px] border-current border-t-transparent" />
      {label}
    </div>
  );
}

export function Alert({ children, tone = 'error' }) {
  if (!children) return null;
  const tones = { error: 'bg-rose-50 text-rose-700 border-rose-200', info: 'bg-brand-50 text-brand-700 border-brand-200' };
  return <div role="alert" className={`rounded-xl border px-4 py-3 text-sm font-medium ${tones[tone]}`}>{children}</div>;
}

export function EmptyState({ title, text, action }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-100 text-2xl">✦</div>
      <h3 className="text-lg font-extrabold">{title}</h3>
      {text && <p className="max-w-sm text-ink/60">{text}</p>}
      {action}
    </div>
  );
}

export function StatCard({ label, value }) {
  return (
    <div className="card px-5 py-4">
      <div className="text-sm font-semibold text-ink/55">{label}</div>
      <div className="mt-1 text-2xl font-extrabold tabular-nums">{value}</div>
    </div>
  );
}

export function PinDisplay({ pin }) {
  const formatted = pin ? `${pin.slice(0, 3)} ${pin.slice(3)}` : '— — —';
  return <span className="font-extrabold tracking-[0.12em] tabular-nums">{formatted}</span>;
}

export function Logo({ light = false }) {
  return (
    <span className={`inline-flex items-center gap-2 text-xl font-extrabold ${light ? 'text-white' : 'text-ink'}`}>
      <img src="/favicon.svg" alt="" className="h-8 w-8" />
      QuizLive
    </span>
  );
}
