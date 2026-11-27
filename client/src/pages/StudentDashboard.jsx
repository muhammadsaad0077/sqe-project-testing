import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ConfirmDialog from '../components/ConfirmDialog';
import ExamCard from '../components/ExamCard';
import StatusBadge from '../components/StatusBadge';
import Spinner, { ErrorState } from '../components/Spinner';
import useFetch from '../hooks/useFetch';
import { dashboardApi } from '../services/endpoints';

function Section({ title, empty, children, count, id }) {
  return (
    <section className="mt-8" data-testid={id}>
      <h2 className="mb-3 text-xl">{title} <span className="text-sm font-normal text-ink-mute">({count})</span></h2>
      {count === 0 ? <p className="text-sm text-ink-mute">{empty}</p> : <div className="grid gap-4 md:grid-cols-2">{children}</div>}
    </section>
  );
}

export default function StudentDashboard() {
  const { data, loading, error, reload } = useFetch(dashboardApi.student);
  const navigate = useNavigate();
  const [target, setTarget] = useState(null);

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <div>
      <h1 className="text-3xl">My exams</h1>

      <Section id="available" title="Available now" count={data.available.length} empty="Nothing is open right now. Check upcoming exams below.">
        {data.available.map((e) => (
          <ExamCard key={e._id} exam={e} action={
            <button className="btn-primary" data-testid="start-exam" onClick={() => setTarget(e)}>{e.attemptStatus === 'in_progress' ? 'Resume exam' : 'Start exam'}</button>
          } />
        ))}
      </Section>

      <Section id="upcoming" title="Upcoming" count={data.upcoming.length} empty="No upcoming exams are scheduled.">
        {data.upcoming.map((e) => <ExamCard key={e._id} exam={e} action={<p className="text-xs text-ink-mute">Opens {new Date(e.startTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</p>} />)}
      </Section>

      <Section id="completed" title="Completed" count={data.completed.length} empty="You have not completed any exams yet.">
        {data.completed.map((e) => {
          const r = data.results.find((x) => x.examId === e._id);
          return <ExamCard key={e._id} exam={e} action={r && <Link className="btn-secondary btn-sm" to={`/results/${r.id}`}>View result</Link>} />;
        })}
      </Section>

      <section className="mt-8" data-testid="previous-results">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl">Previous results</h2>
          <Link to="/student/results" className="text-sm text-ballpoint underline">See all</Link>
        </div>
        {data.results.length === 0 ? <p className="text-sm text-ink-mute">Results appear here once you submit an exam.</p> : (
          <div className="card divide-y divide-paper-line">
            {data.results.slice(0, 5).map((r) => (
              <Link key={r.id} to={`/results/${r.id}`} className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-paper">
                <span className="font-medium">{r.examTitle}</span>
                <span className="flex items-center gap-3"><span className="text-ink-mute">{r.obtainedMarks}/{r.totalMarks} ({r.percentage}%)</span><StatusBadge value={r.result} /></span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog open={Boolean(target)} title={target?.attemptStatus === 'in_progress' ? 'Resume examination?' : 'Start examination?'}
        message={target ? (target.attemptStatus === 'in_progress' ? 'Your timer is still running. Continue where you left off.' : `You have ${target.duration} minutes once you start. The timer cannot be paused and you can only attempt this exam once.`) : ''}
        confirmLabel={target?.attemptStatus === 'in_progress' ? 'Resume' : 'Start now'}
        onCancel={() => setTarget(null)} onConfirm={() => navigate(`/student/exams/${target._id}/attempt`)} />
    </div>
  );
}
