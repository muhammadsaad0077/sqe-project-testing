import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Field from '../components/Field';
import Spinner, { ErrorState } from '../components/Spinner';
import { useToast } from '../context/ToastContext';
import { errorMessage, fieldErrors } from '../services/api';
import { examApi } from '../services/endpoints';

const pad = (n) => String(n).padStart(2, '0');
const toLocalInput = (iso) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const EMPTY = { title: '', description: '', category: '', duration: '', totalMarks: '', passingMarks: '', startTime: '', endTime: '', status: 'Draft' };

export function validateExam(f) {
  const e = {};
  if (!f.title.trim()) e.title = 'Examination title is required';
  if (!f.category.trim()) e.category = 'Subject/category is required';
  const duration = Number(f.duration);
  if (f.duration === '' || !Number.isInteger(duration) || duration <= 0) e.duration = 'Duration must be a positive whole number';
  const total = Number(f.totalMarks);
  if (f.totalMarks === '' || !(total > 0)) e.totalMarks = 'Total marks must be greater than zero';
  const pass = Number(f.passingMarks);
  if (f.passingMarks === '' || pass < 0) e.passingMarks = 'Passing marks must be zero or more';
  else if (total > 0 && pass > total) e.passingMarks = 'Passing marks cannot exceed total marks';
  if (!f.startTime) e.startTime = 'Start date and time is required';
  if (!f.endTime) e.endTime = 'End date and time is required';
  else if (f.startTime && new Date(f.endTime) <= new Date(f.startTime)) e.endTime = 'End time must be later than start time';
  return e;
}

export default function ExamForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(editing);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editing) return;
    examApi.get(id)
      .then(({ exam }) => setForm({
        title: exam.title, description: exam.description || '', category: exam.category,
        duration: String(exam.duration), totalMarks: String(exam.totalMarks), passingMarks: String(exam.passingMarks),
        startTime: toLocalInput(exam.startTime), endTime: toLocalInput(exam.endTime), status: exam.status,
      }))
      .catch((e) => setLoadError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, [id, editing]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = validateExam(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const payload = {
      title: form.title.trim(), description: form.description.trim(), category: form.category.trim(),
      duration: Number(form.duration), totalMarks: Number(form.totalMarks), passingMarks: Number(form.passingMarks),
      startTime: new Date(form.startTime).toISOString(), endTime: new Date(form.endTime).toISOString(),
    };
    if (editing) payload.status = form.status;
    setBusy(true);
    try {
      if (editing) await examApi.update(id, payload);
      else await examApi.create(payload);
      toast.success(editing ? 'Examination updated' : 'Examination created');
      navigate('/admin/exams');
    } catch (err) {
      setErrors(fieldErrors(err));
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner />;
  if (loadError) return <ErrorState message={loadError} />;

  const text = (name, label, type = 'text', extra = {}) => (
    <Field label={label} name={name} error={errors[name]} hint={extra.hint}>
      <input id={name} name={name} type={type} className={`input ${errors[name] ? 'input-error' : ''}`} value={form[name]} onChange={set(name)} {...extra.props} />
    </Field>
  );

  return (
    <div>
      <h1 className="text-3xl">{editing ? 'Edit examination' : 'New examination'}</h1>
      <form onSubmit={onSubmit} noValidate className="card mt-6 space-y-5 p-6" data-testid="exam-form">
        {text('title', 'Title')}
        <Field label="Description" name="description" error={errors.description}>
          <textarea id="description" name="description" rows={3} className="input" value={form.description} onChange={set('description')} />
        </Field>
        {text('category', 'Subject / category')}
        <div className="grid gap-5 sm:grid-cols-3">
          {text('duration', 'Duration (minutes)', 'number', { props: { min: 1, step: 1 } })}
          {text('totalMarks', 'Total marks', 'number', { props: { min: 0, step: 'any' } })}
          {text('passingMarks', 'Passing marks', 'number', { props: { min: 0, step: 'any' } })}
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {text('startTime', 'Opens', 'datetime-local')}
          {text('endTime', 'Closes', 'datetime-local')}
        </div>
        {editing && (
          <Field label="Status" name="status" error={errors.status} hint="Publishing requires questions whose marks add up to the total marks.">
            <select id="status" name="status" className="input" value={form.status} onChange={set('status')}>
              <option>Draft</option><option>Published</option><option>Closed</option>
            </select>
          </Field>
        )}
        <div className="flex justify-end gap-2 border-t border-paper-line pt-5">
          <Link to="/admin/exams" className="btn-secondary">Cancel</Link>
          <button type="submit" className="btn-primary" disabled={busy} data-testid="exam-submit">{busy ? 'Saving…' : editing ? 'Save changes' : 'Create examination'}</button>
        </div>
      </form>
    </div>
  );
}
