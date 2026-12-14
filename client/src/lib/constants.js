// Оформлення варіантів відповіді: колір + геометрична фігура,
// щоб варіанти розрізнялися й людьми з порушенням кольоросприйняття.
export const ANSWER_STYLES = [
  { bg: 'bg-rose-500', ring: 'ring-rose-300', shape: 'triangle', name: 'Червоний' },
  { bg: 'bg-sky-500', ring: 'ring-sky-300', shape: 'diamond', name: 'Синій' },
  { bg: 'bg-amber-500', ring: 'ring-amber-300', shape: 'circle', name: 'Жовтий' },
  { bg: 'bg-emerald-500', ring: 'ring-emerald-300', shape: 'square', name: 'Зелений' },
];

export const TIME_LIMITS = [5, 10, 20, 30, 60, 90, 120];

export const emptyQuestion = () => ({
  text: '',
  timeLimit: 20,
  multiplier: 1,
  explanation: '',
  options: [
    { text: '', correct: true },
    { text: '', correct: false },
    { text: '', correct: false },
    { text: '', correct: false },
  ],
});

export const formatDate = (iso) =>
  new Date(iso).toLocaleString('uk-UA', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export const percent = (x) => `${Math.round((x || 0) * 100)}%`;
