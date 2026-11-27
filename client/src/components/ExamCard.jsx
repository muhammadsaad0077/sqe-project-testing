import StatusBadge from './StatusBadge';

const fmt = (d) => new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

export default function ExamCard({ exam, action }) {
  return (
    <article className="card flex flex-col p-5" data-testid="exam-card">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg leading-snug">{exam.title}</h3>
        {exam.attemptStatus && exam.attemptStatus !== 'in_progress' && <StatusBadge value="Closed" />}
      </div>
      <p className="mt-1 text-xs text-ink-mute">{exam.category}</p>
      {exam.description && <p className="mt-3 text-sm text-ink-soft">{exam.description}</p>}
      <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
        <div><dt className="text-xs text-ink-mute">Duration</dt><dd>{exam.duration} min</dd></div>
        <div><dt className="text-xs text-ink-mute">Total marks</dt><dd>{exam.totalMarks}</dd></div>
        <div><dt className="text-xs text-ink-mute">Pass at</dt><dd>{exam.passingMarks}</dd></div>
      </dl>
      <p className="mt-3 text-xs text-ink-mute">Open {fmt(exam.startTime)} to {fmt(exam.endTime)}</p>
      {action && <div className="mt-4 pt-1">{action}</div>}
    </article>
  );
}
