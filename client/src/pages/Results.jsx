import { useState } from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import Spinner, { ErrorState } from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import useFetch from '../hooks/useFetch';
import { examApi, resultApi } from '../services/endpoints';

export default function Results() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [examId, setExamId] = useState('');
  const exams = useFetch(() => (isAdmin ? examApi.list() : Promise.resolve({ exams: [] })), [isAdmin]);
  const { data, loading, error, reload } = useFetch(() => resultApi.list(examId), [examId]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">{isAdmin ? 'All results' : 'My results'}</h1>
        {isAdmin && (
          <div>
            <label htmlFor="examFilter" className="sr-only">Filter by examination</label>
            <select id="examFilter" className="input" value={examId} onChange={(e) => setExamId(e.target.value)} data-testid="exam-filter">
              <option value="">All examinations</option>
              {(exams.data?.exams || []).map((e) => <option key={e._id} value={e._id}>{e.title}</option>)}
            </select>
          </div>
        )}
      </div>
      <div className="card mt-6 overflow-x-auto">
        {loading ? <Spinner /> : error ? <ErrorState message={error} onRetry={reload} /> : data.results.length === 0 ? (
          <p className="p-6 text-sm text-ink-mute">No results yet.</p>
        ) : (
          <table className="w-full" data-testid="results-table">
            <thead className="border-b border-paper-line">
              <tr>
                {isAdmin && <th className="th">Student</th>}
                <th className="th">Examination</th><th className="th">Marks</th><th className="th">Percentage</th><th className="th">Result</th><th className="th">Submitted</th><th className="th"><span className="sr-only">Open</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-paper-line">
              {data.results.map((r) => (
                <tr key={r.id} data-testid="result-row">
                  {isAdmin && <td className="td">{r.studentName}<p className="text-xs text-ink-mute">{r.studentEmail}</p></td>}
                  <td className="td font-medium">{r.examTitle}</td>
                  <td className="td">{r.obtainedMarks} / {r.totalMarks}</td>
                  <td className="td">{r.percentage}%</td>
                  <td className="td"><StatusBadge value={r.result} /></td>
                  <td className="td text-xs text-ink-mute">{new Date(r.submittedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</td>
                  <td className="td text-right"><Link className="btn-secondary btn-sm" to={`/results/${r.id}`}>Details</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
