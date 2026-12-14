// Кнопка/плитка варіанта відповіді. Використовується:
//   • на екрані ведучого під час питання (показ варіантів),
//   • на екрані ведучого після питання (з позначкою правильної та кількістю голосів),
//   • на телефоні гравця (вибір відповіді),
//   • у редакторі вікторини (попередній перегляд питання).
import AnswerShape from './AnswerShape.jsx';
import { ANSWER_STYLES } from '../lib/constants.js';

export default function AnswerButton({
  index,
  text,
  onClick,
  disabled,
  selected = false,
  reveal = null, // null — без показу; true/false — правильний/неправильний варіант
  count = null,
  compact = false,
}) {
  const style = ANSWER_STYLES[index % ANSWER_STYLES.length];
  const dimmed = reveal === false || (selected === false && disabled && onClick);
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || !onClick}
      aria-label={text ? `Варіант ${index + 1}: ${text}` : style.name}
      className={[
        'relative flex w-full items-center gap-3 rounded-2xl text-left font-bold text-white transition',
        style.bg,
        compact ? 'min-h-[56px] px-4 py-3 text-base' : 'min-h-[84px] px-5 py-4 text-lg md:text-xl',
        onClick && !disabled ? 'shadow-[0_5px_0_0_rgba(0,0,0,.22)] hover:brightness-110 active:translate-y-[3px] active:shadow-none' : '',
        selected ? `ring-4 ${style.ring} ring-offset-2` : '',
        dimmed ? 'opacity-35' : '',
      ].join(' ')}
    >
      <AnswerShape shape={style.shape} className={compact ? 'h-5 w-5 shrink-0' : 'h-8 w-8 shrink-0'} />
      {text && <span className="min-w-0 flex-1 break-words">{text}</span>}
      {count !== null && <span className="rounded-lg bg-black/20 px-2.5 py-1 text-base tabular-nums">{count}</span>}
      {reveal === true && (
        <svg viewBox="0 0 24 24" className="h-7 w-7 shrink-0" fill="none" stroke="currentColor" strokeWidth="3" aria-label="Правильна відповідь">
          <path d="m5 12 5 5 9-10" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  );
}
