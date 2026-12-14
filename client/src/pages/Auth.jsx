// Сторінки входу та реєстрації ведучого (одна форма з двома режимами).
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Button from '../components/Button.jsx';
import { Alert } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function AuthForm({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isRegister) await register(form.name, form.email, form.password);
      else await login(form.email, form.password);
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md animate-rise">
      <div className="card p-6 md:p-8">
        <h1 className="text-2xl font-extrabold">{isRegister ? 'Створити акаунт ведучого' : 'Вхід для ведучого'}</h1>
        <p className="mt-1 text-ink/60">
          {isRegister ? 'Акаунт потрібен, щоб створювати вікторини та бачити історію ігор.' : 'Гравцям реєстрація не потрібна — лише PIN-код.'}
        </p>
        <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
          {isRegister && (
            <div>
              <label className="label" htmlFor="name">Ім'я</label>
              <input id="name" className="input" value={form.name} onChange={set('name')} required minLength={2} />
            </div>
          )}
          <div>
            <label className="label" htmlFor="email">Електронна пошта</label>
            <input id="email" type="email" className="input" value={form.email} onChange={set('email')} required autoComplete="email" />
          </div>
          <div>
            <label className="label" htmlFor="password">Пароль</label>
            <input id="password" type="password" className="input" value={form.password} onChange={set('password')} required minLength={6}
              autoComplete={isRegister ? 'new-password' : 'current-password'} />
          </div>
          <Alert>{error}</Alert>
          <Button type="submit" size="lg" loading={loading}>{isRegister ? 'Зареєструватися' : 'Увійти'}</Button>
        </form>
        <p className="mt-5 text-center text-sm text-ink/60">
          {isRegister ? 'Вже маєте акаунт? ' : 'Ще немає акаунта? '}
          <Link className="font-bold text-brand-600" to={isRegister ? '/login' : '/register'}>
            {isRegister ? 'Увійти' : 'Зареєструватися'}
          </Link>
        </p>
      </div>
      {!isRegister && (
        <p className="mt-4 text-center text-sm text-ink/50">Демо-акаунт: demo@quizlive.ua / demo123</p>
      )}
    </div>
  );
}

export const Login = () => <AuthForm mode="login" />;
export const Register = () => <AuthForm mode="register" />;
