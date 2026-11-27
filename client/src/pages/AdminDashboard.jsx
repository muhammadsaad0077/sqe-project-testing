import { Link } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import Spinner, { ErrorState } from '../components/Spinner';
import useFetch from '../hooks/useFetch';
import { dashboardApi } from '../services/endpoints';

export default function AdminDashboard() {
  const { data, loading, error, reload } = useFetch(dashboardApi.admin);
  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const stats = [
    ['Examinations', data.totalExams, 'stat-exams'],
    ['Registered students', data.totalStudents, 'stat-students'],
    ['Submitted attempts', data.totalAttempts, 'stat-attempts'],
  ];

  return (
    <div>
      <h1 className="text-3xl">Dashboard</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {stats.map(([label, value, id]) => (
          <div key={id} className="card p-5" data-testid={id}>
            <p className="text-sm text-ink-mute">{label}</p>
            <p className="mt-1 font-serif text-4xl font-semibold">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-xl">Recent examinations</h2>
        <div className="flex gap-2">
          <Link to="/admin/exams" className="btn-secondary btn-sm">Manage examinations</Link>
          <Link to="/admin/results" className="btn-secondary btn-sm">View results</Link>
        </div>
      </div>
      <div className="card mt-3 overflow-x-auto">
        {data.recentExams.length === 0 ? (
          <p className="p-6 text-sm text-ink-mute">No examinations yet. <Link className="text-ballpoint underline" to="/admin/exams/new">Create the first one</Link>.</p>
        ) : (
          <table className="w-full" data-testid="recent-exams">
            <thead className="border-b border-paper-line"><tr><th className="th">Title</th><th className="th">Category</th><th className="th">Status</th></tr></thead>
            <tbody className="divide-y divide-paper-line">
              {data.recentExams.map((e) => (
                <tr key={e._id}>
                  <td className="td"><Link to={`/admin/exams/${e._id}/questions`} className="font-medium hover:underline">{e.title}</Link></td>
                  <td className="td text-ink-mute">{e.category}</td>
                  <td className="td"><StatusBadge value={e.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
