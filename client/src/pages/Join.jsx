// Вхід гравця: PIN-код (з посилання або вручну) + нікнейм.
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import { Alert, Logo, PinDisplay } from '../components/ui.jsx';
import { emitAck, playerSession } from '../lib/socket.js';

export default function Join() {
  const { pin: pinParam } = useParams();
  const navigate = useNavigate();
  const [pin, setPin] = useState(pinParam || '');
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const cleanPin = pin.replace(/\D/g, '');
    if (cleanPin.length !== 6) return setError('PIN-код складається з 6 цифр');
    if (nickname.trim().length < 2) return setError('Нікнейм має містити щонайменше 2 символи');
    setLoading(true);
    try {
      const res = await emitAck('player:join', { pin: cleanPin, nickname });
      playerSession.set({ pin: cleanPin, playerId: res.playerId, nickname: res.nickname });
      navigate('/play');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="stage flex min-h-screen flex-col items-center justify-center gap-8 px-4 py-10 text-white">
      <Logo light />
      <form onSubmit={submit} className="flex w-full max-w-sm animate-pop flex-col gap-4 rounded-3xl bg-white p-6 text-ink shadow-2xl">
        {pinParam ? (
          <div className="text-center">
            <div className="text-sm font-semibold text-ink/55">Гра</div>
            <div className="text-3xl text-brand-600"><PinDisplay pin={pinParam} /></div>
          </div>
        ) : (
          <input className="input text-center text-2xl font-extrabold tracking-[0.25em]" inputMode="numeric" maxLength={7} placeholder="PIN-код"
            aria-label="PIN-код" value={pin} onChange={(e) => setPin(e.target.value.replace(/[^\d ]/g, ''))} />
        )}
        <input className="input text-center text-xl font-bold" placeholder="Ваш нікнейм" maxLength={20} autoFocus aria-label="Нікнейм"
          value={nickname} onChange={(e) => setNickname(e.target.value)} />
        <Alert>{error}</Alert>
        <Button size="lg" type="submit" loading={loading}>Готово, поїхали!</Button>
      </form>
    </div>
  );
}
