import { Link, useParams } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import Spinner, { ErrorState } from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import useFetch from '../hooks/useFetch';
import { resultApi } from '../services/endpoints';

const LETTERS = ['A', 'B', 'C', 'D'];
const outcomeStyle = { correct: 'text-pass', incorrect: 'text-fail', unanswered: 'text-amber' };

export default function ResultDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => resultApi.get(id), [id]);
  const back = user.role === 'admin' ? '/admin/results' : '/student/results';

  if (loading) return <Spinner />;
  if (error) return <div><ErrorState message={error} onRetry={reload} /><Link to={back} className="mt-4 inline-block text-sm text-ballpoint underline">Back to results</Link></div>;

  const { result: r, review } = data;
  const cards = [
    ['Total marks', r.totalMarks, 'total-marks'],
    ['Obtained marks', r.obtainedMarks, 'obtained-marks'],
    ['Percentage', `${r.percentage}%`, 'percentage'],
  ];

  return (
    <div>
      <Link to={back} className="text-sm text-ballpoint underline">Back to results</Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl" data-testid="result-exam-title">{r.examTitle}</h1>
        <StatusBadge value={r.result} />
      </div>
      <p className="mt-1 text-sm text-ink-mute">
        <span data-testid="result-student">{r.studentName}</span> · Submitted {new Date(r.submittedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
        {r.attemptStatus === 'auto_submitted' && ' (submitted automatically when time ran out)'} · Pass mark {r.passingMarks}
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {cards.map(([label, value, tid]) => (
          <div key={tid} className="card p-5"><p className="text-sm text-ink-mute">{label}</p><p className="mt-1 font-serif text-4xl font-semibold" data-testid={tid}>{value}</p></div>
        ))}
      </div>

      <h2 className="mb-3 mt-8 text-xl">Answer review</h2>
      <ol className="space-y-3">
        {review.map((q, i) => (
          <li key={q.questionId} className="card p-4" data-testid="review-item">
            <div className="flex justify-between gap-3">
              <p className="font-medium">{i + 1}. {q.statement}</p>
              <span className={`shrink-0 text-xs font-medium capitalize ${outcomeStyle[q.outcome]}`}>{q.outcome}</span>
            </div>
            <ul className="mt-2 space-y-1 text-sm">
              {q.options.map((o, idx) => (
                <li key={o} className={o === q.correctAnswer ? 'font-medium text-pass' : o === q.selected ? 'text-fail' : 'text-ink-soft'}>
                  {LETTERS[idx]}. {o}{o === q.correctAnswer && ' (correct)'}{o === q.selected && o !== q.correctAnswer && ' (your answer)'}{o === q.selected && o === q.correctAnswer && ' (your answer)'}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  );
}
