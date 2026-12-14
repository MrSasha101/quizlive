// Каркас сторінок кабінету: верхня навігація + контент.
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Button from './Button.jsx';
import { Logo } from './ui.jsx';

const navCls = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-bold transition ${isActive ? 'bg-brand-100 text-brand-700' : 'text-ink/65 hover:bg-black/5'}`;

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-black/5 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to={user ? '/dashboard' : '/'}><Logo /></Link>
          {user ? (
            <nav className="flex items-center gap-1">
              <NavLink to="/dashboard" className={navCls}>Мої вікторини</NavLink>
              <NavLink to="/history" className={navCls}>Історія ігор</NavLink>
              <span className="mx-2 hidden text-sm font-semibold text-ink/50 md:inline">{user.name}</span>
              <Button variant="ghost" size="sm" onClick={() => { logout(); navigate('/'); }}>Вийти</Button>
            </nav>
          ) : (
            <nav className="flex items-center gap-2">
              <Button variant="ghost" size="sm" to="/login">Увійти</Button>
              <Button size="sm" to="/register">Реєстрація</Button>
            </nav>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
