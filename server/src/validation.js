// Перевірка вхідних даних вікторини перед збереженням.
export const LIMITS = Object.freeze({
  titleMax: 120,
  descriptionMax: 500,
  questionsMax: 50,
  questionTextMax: 300,
  optionTextMax: 120,
  optionsMin: 2,
  optionsMax: 4,
  timeLimits: [5, 10, 20, 30, 60, 90, 120],
  multipliers: [1, 2],
});

const str = (v) => (typeof v === 'string' ? v.trim() : '');

// Повертає { value, errors }. value — нормалізована вікторина.
export function validateQuiz(input) {
  const errors = [];
  const title = str(input?.title);
  const description = str(input?.description);
  if (!title) errors.push('Вкажіть назву вікторини');
  if (title.length > LIMITS.titleMax) errors.push(`Назва довша за ${LIMITS.titleMax} символів`);
  if (description.length > LIMITS.descriptionMax) errors.push(`Опис довший за ${LIMITS.descriptionMax} символів`);

  const rawQuestions = Array.isArray(input?.questions) ? input.questions : [];
  if (rawQuestions.length === 0) errors.push('Додайте хоча б одне питання');
  if (rawQuestions.length > LIMITS.questionsMax) errors.push(`Не більше ${LIMITS.questionsMax} питань`);

  const questions = rawQuestions.map((q, i) => {
    const n = i + 1;
    const text = str(q?.text);
    if (!text) errors.push(`Питання ${n}: порожній текст`);
    if (text.length > LIMITS.questionTextMax) errors.push(`Питання ${n}: текст задовгий`);

    const options = (Array.isArray(q?.options) ? q.options : []).map((o) => ({
      text: str(o?.text),
      correct: Boolean(o?.correct),
    }));
    if (options.length < LIMITS.optionsMin || options.length > LIMITS.optionsMax) {
      errors.push(`Питання ${n}: має бути від ${LIMITS.optionsMin} до ${LIMITS.optionsMax} варіантів`);
    }
    if (options.some((o) => !o.text)) errors.push(`Питання ${n}: є порожній варіант відповіді`);
    if (options.some((o) => o.text.length > LIMITS.optionTextMax)) errors.push(`Питання ${n}: варіант задовгий`);
    if (!options.some((o) => o.correct)) errors.push(`Питання ${n}: позначте правильну відповідь`);

    const timeLimit = Number(q?.timeLimit) || 20;
    if (!LIMITS.timeLimits.includes(timeLimit)) errors.push(`Питання ${n}: недопустимий ліміт часу`);
    const multiplier = Number(q?.multiplier) || 1;
    if (!LIMITS.multipliers.includes(multiplier)) errors.push(`Питання ${n}: недопустимий множник балів`);

    return { text, options, timeLimit, multiplier, explanation: str(q?.explanation) || null };
  });

  return { value: { title, description, questions }, errors };
}

export function validateCredentials({ name, email, password }, { requireName = false } = {}) {
  const errors = [];
  const cleanEmail = str(email).toLowerCase();
  if (requireName && str(name).length < 2) errors.push("Ім'я має містити щонайменше 2 символи");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) errors.push('Некоректна електронна адреса');
  if (typeof password !== 'string' || password.length < 6) errors.push('Пароль має містити щонайменше 6 символів');
  return { value: { name: str(name), email: cleanEmail, password }, errors };
}
