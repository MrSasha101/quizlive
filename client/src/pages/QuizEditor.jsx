// Редактор вікторини: створення та зміна питань, варіантів, ліміту часу і множника балів.
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import AnswerButton from '../components/AnswerButton.jsx';
import AnswerShape from '../components/AnswerShape.jsx';
import QuestionCard from '../components/QuestionCard.jsx';
import Timer from '../components/Timer.jsx';
import { Alert, Spinner } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { ANSWER_STYLES, TIME_LIMITS, emptyQuestion } from '../lib/constants.js';

// Перевірка на клієнті — дублює серверну, щоб показати помилку одразу.
function localErrors(quiz) {
  const errors = [];
  if (!quiz.title.trim()) errors.push('Вкажіть назву вікторини');
  quiz.questions.forEach((q, i) => {
    if (!q.text.trim()) errors.push(`Питання ${i + 1}: порожній текст`);
    if (q.options.some((o) => !o.text.trim())) errors.push(`Питання ${i + 1}: заповніть усі варіанти`);
    if (!q.options.some((o) => o.correct)) errors.push(`Питання ${i + 1}: позначте правильну відповідь`);
  });
  return errors;
}

export default function QuizEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id;
  const [quiz, setQuiz] = useState(isNew ? { title: '', description: '', questions: [emptyQuestion()] } : null);
  const [active, setActive] = useState(0);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isNew) return;
    api.get(`/quizzes/${id}`)
      .then((d) => setQuiz({ ...d.quiz, questions: d.quiz.questions.map((q) => ({ ...q, explanation: q.explanation || '' })) }))
      .catch((e) => setError(e.message));
  }, [id, isNew]);

  if (!quiz) return error ? <Alert>{error}</Alert> : <Spinner />;
  const q = quiz.questions[active];

  const updateQuestion = (patch) =>
    setQuiz({ ...quiz, questions: quiz.questions.map((x, i) => (i === active ? { ...x, ...patch } : x)) });
  const updateOption = (oi, patch) => updateQuestion({ options: q.options.map((o, i) => (i === oi ? { ...o, ...patch } : o)) });

  const addQuestion = () => {
    setQuiz({ ...quiz, questions: [...quiz.questions, emptyQuestion()] });
    setActive(quiz.questions.length);
  };
  const removeQuestion = (i) => {
    if (quiz.questions.length === 1) return;
    setQuiz({ ...quiz, questions: quiz.questions.filter((_, k) => k !== i) });
    setActive(Math.max(0, Math.min(active, quiz.questions.length - 2)));
  };
  const moveQuestion = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= quiz.questions.length) return;
    const list = [...quiz.questions];
    [list[i], list[j]] = [list[j], list[i]];
    setQuiz({ ...quiz, questions: list });
    setActive(j);
  };

  const save = async () => {
    const errs = localErrors(quiz);
    if (errs.length) return setError(errs[0]);
    setSaving(true);
    setError('');
    try {
      const body = { title: quiz.title, description: quiz.description, questions: quiz.questions };
      if (isNew) await api.post('/quizzes', body);
      else await api.put(`/quizzes/${id}`, body);
      navigate('/dashboard');
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">{isNew ? 'Нова вікторина' : 'Редагування вікторини'}</h1>
        <div className="flex gap-2">
          <Button variant="secondary" to="/dashboard">Скасувати</Button>
          <Button onClick={save} loading={saving}>Зберегти</Button>
        </div>
      </div>
      <Alert>{error}</Alert>

      <div className="card grid gap-4 p-5 md:grid-cols-2">
        <div>
          <label className="label" htmlFor="title">Назва</label>
          <input id="title" className="input" maxLength={120} value={quiz.title} onChange={(e) => setQuiz({ ...quiz, title: e.target.value })} placeholder="Напр., Основи JavaScript" />
        </div>
        <div>
          <label className="label" htmlFor="desc">Опис</label>
          <input id="desc" className="input" maxLength={500} value={quiz.description} onChange={(e) => setQuiz({ ...quiz, description: e.target.value })} placeholder="Необов'язково" />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        {/* Список питань */}
        <aside className="flex min-w-0 flex-col gap-2">
          {quiz.questions.map((item, i) => (
            <div key={i} className={`card flex items-center gap-2 p-2 ${i === active ? 'ring-2 ring-brand-500' : ''}`}>
              <button type="button" onClick={() => setActive(i)} className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-100 text-sm font-extrabold text-brand-700">{i + 1}</span>
                <span className="truncate text-sm font-semibold">{item.text || 'Без тексту'}</span>
              </button>
              <div className="flex flex-col">
                <button type="button" aria-label="Вгору" className="px-1 text-xs text-ink/40 hover:text-ink" onClick={() => moveQuestion(i, -1)}>▲</button>
                <button type="button" aria-label="Вниз" className="px-1 text-xs text-ink/40 hover:text-ink" onClick={() => moveQuestion(i, 1)}>▼</button>
              </div>
            </div>
          ))}
          <Button variant="secondary" onClick={addQuestion} disabled={quiz.questions.length >= 50}>+ Додати питання</Button>
        </aside>

        {/* Редагування питання */}
        <section className="grid min-w-0 gap-6 xl:grid-cols-[1fr_360px]">
          <div className="card flex min-w-0 flex-col gap-5 p-5">
            <div>
              <label className="label" htmlFor="qtext">Питання {active + 1}</label>
              <textarea id="qtext" rows={2} maxLength={300} className="input resize-none" value={q.text} onChange={(e) => updateQuestion({ text: e.target.value })} placeholder="Введіть текст питання" />
            </div>

            <div className="flex flex-col gap-3">
              <span className="label !mb-0">Варіанти відповіді (позначте правильні)</span>
              {q.options.map((o, oi) => (
                <div key={oi} className="flex items-center gap-2">
                  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-white ${ANSWER_STYLES[oi].bg}`}>
                    <AnswerShape shape={ANSWER_STYLES[oi].shape} className="h-5 w-5" />
                  </span>
                  <input className="input min-w-0" maxLength={120} value={o.text} onChange={(e) => updateOption(oi, { text: e.target.value })} placeholder={`Варіант ${oi + 1}`} />
                  <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-sm font-semibold">
                    <input type="checkbox" className="h-5 w-5 accent-emerald-500" checked={o.correct} onChange={(e) => updateOption(oi, { correct: e.target.checked })} />
                    <span className="hidden sm:inline">Правильна</span>
                  </label>
                  {q.options.length > 2 && (
                    <button type="button" aria-label="Видалити варіант" className="px-2 text-ink/40 hover:text-rose-500" onClick={() => updateQuestion({ options: q.options.filter((_, k) => k !== oi) })}>✕</button>
                  )}
                </div>
              ))}
              {q.options.length < 4 && (
                <Button variant="ghost" size="sm" className="self-start" onClick={() => updateQuestion({ options: [...q.options, { text: '', correct: false }] })}>+ Варіант</Button>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="time">Ліміт часу</label>
                <select id="time" className="input" value={q.timeLimit} onChange={(e) => updateQuestion({ timeLimit: Number(e.target.value) })}>
                  {TIME_LIMITS.map((t) => <option key={t} value={t}>{t} с</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="mult">Бали</label>
                <select id="mult" className="input" value={q.multiplier} onChange={(e) => updateQuestion({ multiplier: Number(e.target.value) })}>
                  <option value={1}>Стандартні</option>
                  <option value={2}>Подвійні (×2)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="label" htmlFor="expl">Пояснення після відповіді</label>
              <input id="expl" className="input" maxLength={300} value={q.explanation} onChange={(e) => updateQuestion({ explanation: e.target.value })} placeholder="Необов'язково" />
            </div>

            <Button variant="danger" size="sm" className="self-start" onClick={() => removeQuestion(active)} disabled={quiz.questions.length === 1}>
              Видалити питання
            </Button>
          </div>

          {/* Попередній перегляд */}
          <div className="flex min-w-0 flex-col gap-3">
            <span className="text-sm font-bold uppercase tracking-wide text-ink/45">Попередній перегляд</span>
            <div className="card flex flex-col gap-4 p-4">
              <QuestionCard index={active} total={quiz.questions.length} text={q.text} multiplier={q.multiplier} size="sm" />
              <div className="flex justify-center"><Timer seconds={q.timeLimit} running={false} size={64} onLight /></div>
              <div className="grid grid-cols-2 gap-2 [&>*]:min-w-0">
                {q.options.map((o, oi) => <AnswerButton key={oi} index={oi} text={o.text || '…'} reveal={o.correct ? true : null} compact />)}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
