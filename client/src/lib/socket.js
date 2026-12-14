// Обгортка над Socket.IO-клієнтом: одне з'єднання на вкладку
// та виклик подій з очікуванням підтвердження (ack) у вигляді Promise.
import { io } from 'socket.io-client';

let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io({ autoConnect: true, reconnection: true, reconnectionDelay: 500 });
  }
  return socket;
}

export function emitAck(event, data = {}, timeoutMs = 8000) {
  const s = getSocket();
  return new Promise((resolve, reject) => {
    s.timeout(timeoutMs).emit(event, data, (err, res) => {
      if (err) return reject(new Error('Сервер не відповідає'));
      if (!res?.ok) return reject(new Error(res?.error || 'Невідома помилка'));
      resolve(res);
    });
  });
}

// Збереження сесії гравця, щоб після перезавантаження сторінки повернутися в гру.
const PLAYER_KEY = 'quizlive.player';
export const playerSession = {
  get: () => { try { return JSON.parse(sessionStorage.getItem(PLAYER_KEY)); } catch { return null; } },
  set: (v) => { try { sessionStorage.setItem(PLAYER_KEY, JSON.stringify(v)); } catch { /* ignore */ } },
  clear: () => { try { sessionStorage.removeItem(PLAYER_KEY); } catch { /* ignore */ } },
};
