// Універсальна кнопка з варіантами оформлення. Може бути посиланням (to).
import { Link } from 'react-router-dom';

const VARIANTS = {
  primary: 'bg-brand-500 text-white hover:bg-brand-600 shadow-[0_4px_0_0_#4826c2] active:translate-y-[2px] active:shadow-[0_2px_0_0_#4826c2]',
  secondary: 'bg-white text-ink border border-black/10 hover:bg-brand-50',
  ghost: 'text-ink/70 hover:bg-black/5',
  danger: 'bg-rose-50 text-rose-600 hover:bg-rose-100',
  light: 'bg-white text-brand-700 hover:bg-brand-50 shadow-[0_4px_0_0_rgba(0,0,0,.25)] active:translate-y-[2px]',
};
const SIZES = {
  sm: 'px-3 py-1.5 text-sm rounded-lg',
  md: 'px-5 py-2.5 text-base rounded-xl',
  lg: 'px-7 py-3.5 text-lg rounded-2xl',
};

export default function Button({ variant = 'primary', size = 'md', to, loading, className = '', children, ...props }) {
  const cls = `inline-flex items-center justify-center gap-2 font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
  if (to) return <Link to={to} className={cls}>{children}</Link>;
  return (
    <button className={cls} disabled={loading || props.disabled} {...props}>
      {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
}
