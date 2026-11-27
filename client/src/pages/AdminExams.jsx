import { useState } from 'react';
import { Link } from 'react-router-dom';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import Spinner, { ErrorState } from '../components/Spinner';
import { useToast } from '../context/ToastContext';
import useFetch from '../hooks/useFetch';
import { errorMessage } from '../services/api';
import { examApi } from '../services/endpoints';

const fmt = (d) => new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

export default function AdminExams() {
  const { data, loading, error, reload } = useFetch(examApi.list);
  const toast = useToast();
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try {
      await examApi.remove(target._id);
      toast.success('Examination deleted');
      setTarget(null);
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
      setTarget(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Examinations</h1>
        <Link to="/admin/exams/new" className="btn-primary" data-testid="new-exam">New examination</Link>
      </div>

      <div className="card mt-6 overflow-x-auto">
        {loading ? <Spinner /> : error ? <ErrorState message={error} onRetry={reload} /> : data.exams.length === 0 ? (
          <p className="p-6 text-sm text-ink-mute">No examinations yet. Create one to get started.</p>
        ) : (
          <table className="w-full" data-testid="exam-table">
            <thead className="border-b border-paper-line">
              <tr><th className="th">Title</th><th className="th">Status</th><th className="th">Window</th><th className="th">Questions</th><th className="th">Attempts</th><th className="th"><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody className="divide-y divide-paper-line">
              {data.exams.map((e) => (
                <tr key={e._id} data-testid="exam-row">
                  <td className="td"><p className="font-medium">{e.title}</p><p className="text-xs text-ink-mute">{e.category} · {e.duration} min · {e.totalMarks} marks</p></td>
                  <td className="td"><StatusBadge value={e.status} /></td>
                  <td className="td text-xs text-ink-mute">{fmt(e.startTime)}<br />{fmt(e.endTime)}</td>
                  <td className="td">{e.questionCount} <span className="text-xs text-ink-mute">({e.questionMarks}/{e.totalMarks})</span></td>
                  <td className="td">{e.attemptCount}</td>
                  <td className="td">
                    <div className="flex justify-end gap-2">
                      <Link to={`/admin/exams/${e._id}/questions`} className="btn-secondary btn-sm">Questions</Link>
                      <Link to={`/admin/exams/${e._id}/edit`} className="btn-secondary btn-sm">Edit</Link>
                      <button className="btn-secondary btn-sm text-fail" onClick={() => setTarget(e)} data-testid="delete-exam">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <ConfirmDialog open={Boolean(target)} danger busy={busy} title="Delete examination?"
        message={target ? `“${target.title}” and its questions will be permanently removed. This cannot be undone.` : ''}
        confirmLabel="Delete" onCancel={() => setTarget(null)} onConfirm={remove} />
    </div>
  );
}
