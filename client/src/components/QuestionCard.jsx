// Картка з текстом питання і службовою інформацією (номер, множник балів).
// Використовується в редакторі (перегляд), на екрані ведучого та в гравця.
export default function QuestionCard({ index, total, text, multiplier = 1, dark = false, size = 'lg' }) {
  return (
    <div className={`rounded-3xl px-6 py-6 text-center ${dark ? 'bg-white text-ink shadow-xl' : 'bg-brand-50 text-ink'}`}>
      <div className="mb-2 flex flex-wrap items-center justify-center gap-2 text-sm font-bold uppercase tracking-wide text-ink/50">
        {total ? <span>Питання {index + 1} з {total}</span> : null}
        {multiplier > 1 && <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-ink">×{multiplier} бали</span>}
      </div>
      <h2 className={`font-extrabold leading-tight ${size === 'lg' ? 'text-2xl md:text-4xl' : 'text-lg md:text-xl'}`}>
        {text || <span className="text-ink/30">Текст питання</span>}
      </h2>
    </div>
  );
}
