// Демонстраційні дані: створюються при першому запуску, якщо база порожня.
import bcrypt from 'bcryptjs';

export const DEMO_EMAIL = 'demo@quizlive.ua';
export const DEMO_PASSWORD = 'demo123';

const opt = (text, correct = false) => ({ text, correct });

export function seed(db) {
  if (db.all('users').length > 0) return false;
  const user = db.insert('users', {
    name: 'Демо-ведучий',
    email: DEMO_EMAIL,
    passwordHash: bcrypt.hashSync(DEMO_PASSWORD, 10),
  });

  db.insert('quizzes', {
    ownerId: user.id,
    title: 'Основи веб-технологій',
    description: 'Перевірка базових знань HTML, CSS, JavaScript та HTTP.',
    questions: [
      { text: 'Який тег HTML використовується для найбільшого заголовка?', timeLimit: 20, multiplier: 1,
        options: [opt('<header>'), opt('<h1>', true), opt('<h6>'), opt('<title>')], explanation: 'Заголовки мають рівні від h1 (найбільший) до h6.' },
      { text: 'Яка властивість CSS вмикає флексбокс-розмітку?', timeLimit: 20, multiplier: 1,
        options: [opt('display: flex', true), opt('position: flex'), opt('float: flex'), opt('flex: on')], explanation: null },
      { text: 'Який HTTP-метод зазвичай використовують для створення ресурсу?', timeLimit: 20, multiplier: 1,
        options: [opt('GET'), opt('POST', true), opt('DELETE'), opt('HEAD')], explanation: null },
      { text: 'Протокол WebSocket забезпечує двобічний обмін даними в реальному часі.', timeLimit: 10, multiplier: 1,
        options: [opt('Правда', true), opt('Неправда')], explanation: 'WebSocket тримає постійне з\'єднання, через яке обидві сторони можуть надсилати повідомлення.' },
      { text: 'Що поверне вираз typeof null у JavaScript?', timeLimit: 20, multiplier: 2,
        options: [opt('"null"'), opt('"undefined"'), opt('"object"', true), opt('"number"')], explanation: 'Це відома історична особливість мови.' },
      { text: 'Який код стану HTTP означає «Не знайдено»?', timeLimit: 10, multiplier: 1,
        options: [opt('200'), opt('301'), opt('404', true), opt('500')], explanation: null },
    ],
  });

  db.insert('quizzes', {
    ownerId: user.id,
    title: 'Географія України',
    description: 'Коротка розминка для будь-якої аудиторії.',
    questions: [
      { text: 'Яка найдовша річка, що протікає територією України?', timeLimit: 20, multiplier: 1,
        options: [opt('Дністер'), opt('Дніпро', true), opt('Південний Буг'), opt('Дунай')], explanation: null },
      { text: 'Найвища вершина України — це…', timeLimit: 20, multiplier: 1,
        options: [opt('Говерла', true), opt('Піп Іван'), opt('Петрос'), opt('Ай-Петрі')], explanation: 'Висота Говерли — 2061 м.' },
      { text: 'Скільки областей в Україні (без АР Крим)?', timeLimit: 30, multiplier: 2,
        options: [opt('22'), opt('24', true), opt('25'), opt('27')], explanation: null },
    ],
  });
  return true;
}
