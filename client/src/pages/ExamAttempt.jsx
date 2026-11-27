import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ConfirmDialog from '../components/ConfirmDialog';
import Spinner from '../components/Spinner';
import { useToast } from '../context/ToastContext';
import useCountdown, { formatClock } from '../hooks/useCountdown';
import { errorMessage } from '../services/api';
import { attemptApi } from '../services/endpoints';

const LETTERS = ['A', 'B', 'C', 'D'];

export default function ExamAttempt() {
  const { examId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [session, setSession] = useState(null);
  const [error, setError] = useState('');
  const [answers, setAnswers] = useState({}); // questionId -> option text
  const [index, setIndex] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const startedRef = useRef(false);
  const submittedRef = useRef(false);
  const dirtyRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    attemptApi.start(examId)
      .then((d) => {
        setSession({ ...d, offset: new Date(d.attempt.serverTime).getTime() - Date.now(), deadlineMs: new Date(d.attempt.deadline).getTime() });
        setAnswers(Object.fromEntries(d.attempt.answers.map((a) => [a.questionId, a.selected])));
      })
      .catch((e) => setError(errorMessage(e)));
  }, [examId]);

  // Persist progress shortly after each change so a refresh or a late submission keeps the answers.
  useEffect(() => {
    if (!session || !dirtyRef.current || submittedRef.current) return undefined;
    const t = setTimeout(() => {
      attemptApi.saveAnswers(session.attempt.id, toList(answers)).catch(() => {});
    }, 600);
    return () => clearTimeout(t);
  }, [answers, session]);

  const toList = (map) => Object.entries(map).map(([questionId, selected]) => ({ questionId, selected }));

  const submit = useCallback(async (auto = false) => {
    if (submittedRef.current || !session) return;
    submittedRef.current = true;
    setSubmitting(true);
    setConfirming(false);
    try {
      const res = await attemptApi.submit(session.attempt.id, toList(answers));
      toast.success(auto ? 'Time is up. Your exam was submitted automatically.' : 'Examination submitted');
      navigate(`/results/${res.resultId}`, { replace: true });
    } catch (e) {
      toast.error(errorMessage(e));
      navigate('/student/results', { replace: true });
    }
  }, [session, answers, navigate, toast]);

  const remaining = useCountdown(session?.deadlineMs, session?.offset ?? 0, () => submit(true));

  if (error) {
    return (
      <div className="mx-auto mt-24 max-w-md p-4">
        <div className="card p-6" role="alert" data-testid="attempt-error">
          <h1 className="text-xl">You cannot start this exam</h1>
          <p className="mt-2 text-sm text-ink-mute">{error}</p>
          <Link to="/student" className="btn-primary mt-4">Back to my exams</Link>
        </div>
      </div>
    );
  }
  if (!session) return <Spinner label="Starting examination" />;

  const { questions, exam } = session;
  const q = questions[index];
  const answered = questions.filter((x) => answers[x._id]).length;
  const low = remaining !== null && remaining <= 60000;

  const choose = (opt) => { dirtyRef.current = true; setAnswers((a) => ({ ...a, [q._id]: opt })); };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-paper-line bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0"><h1 className="truncate text-lg" data-testid="attempt-title">{exam.title}</h1><p className="text-xs text-ink-mute">{answered} of {questions.length} answered</p></div>
          <div className={`rounded-md border px-3 py-1.5 text-right ${low ? 'border-fail bg-fail-tint text-fail' : 'border-paper-line'}`} role="timer" aria-live="off">
            <p className="text-xs text-ink-mute">Time left</p>
            <p className="font-serif text-2xl font-semibold tabular-nums" data-testid="timer">{formatClock(remaining)}</p>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-6 p-4 md:grid-cols-[1fr_16rem] md:p-8">
        <section className="card p-6" aria-labelledby="q-heading">
          <p className="text-sm text-ink-mute" data-testid="question-number">Question {index + 1} of {questions.length} · {q.marks} marks</p>
          <h2 id="q-heading" className="mt-2 font-serif text-xl leading-snug" data-testid="question-statement">{q.statement}</h2>
          <div className="mt-6 space-y-3" role="radiogroup" aria-labelledby="q-heading">
            {q.options.map((opt, i) => {
              const selected = answers[q._id] === opt;
              return (
                <button key={opt} type="button" role="radio" aria-checked={selected} data-testid={`option-${i}`} onClick={() => choose(opt)}
                  className={`flex w-full items-center gap-4 rounded-md border px-4 py-3 text-left text-sm ${selected ? 'border-ballpoint bg-ballpoint-tint' : 'border-paper-line bg-white hover:bg-paper'}`}>
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold ${selected ? 'border-ballpoint bg-ballpoint text-white' : 'border-ink-mute/50 text-ink-mute'}`}>{LETTERS[i]}</span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-8 flex items-center justify-between">
            <button className="btn-secondary" disabled={index === 0} onClick={() => setIndex(index - 1)} data-testid="prev">Previous</button>
            {index < questions.length - 1
              ? <button className="btn-primary" onClick={() => setIndex(index + 1)} data-testid="next">Next</button>
              : <button className="btn-primary" onClick={() => setConfirming(true)} disabled={submitting} data-testid="submit-exam">Submit examination</button>}
          </div>
        </section>

        <aside className="card h-fit p-4" aria-label="Question navigator">
          <p className="mb-3 text-sm font-medium">Questions</p>
          <div className="grid grid-cols-5 gap-2">
            {questions.map((x, i) => (
              <button key={x._id} onClick={() => setIndex(i)} aria-label={`Go to question ${i + 1}${answers[x._id] ? ', answered' : ''}`} aria-current={i === index}
                className={`h-9 rounded text-xs font-medium ${answers[x._id] ? 'bg-ballpoint text-white' : 'border border-paper-line bg-white text-ink-soft'} ${i === index ? 'ring-2 ring-ink ring-offset-1' : ''}`}>{i + 1}</button>
            ))}
          </div>
          <button className="btn-primary mt-4 w-full" onClick={() => setConfirming(true)} disabled={submitting} data-testid="submit-side">Submit examination</button>
        </aside>
      </div>

      <ConfirmDialog open={confirming} title="Submit examination?" confirmLabel="Submit" busy={submitting}
        message={answered < questions.length ? `You have left ${questions.length - answered} question(s) unanswered. They will score zero. You cannot change your answers after submitting.` : 'You cannot change your answers after submitting.'}
        onCancel={() => setConfirming(false)} onConfirm={() => submit(false)} />
    </div>
  );
}
