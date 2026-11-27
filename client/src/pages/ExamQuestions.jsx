import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ConfirmDialog from '../components/ConfirmDialog';
import Field from '../components/Field';
import StatusBadge from '../components/StatusBadge';
import Spinner, { ErrorState } from '../components/Spinner';
import { useToast } from '../context/ToastContext';
import useFetch from '../hooks/useFetch';
import { errorMessage, fieldErrors } from '../services/api';
import { examApi, questionApi } from '../services/endpoints';

const BLANK = { statement: '', options: ['', '', '', ''], correctAnswer: '', marks: '' };
const LETTERS = ['A', 'B', 'C', 'D'];

export function validateQuestion(f) {
  const e = {};
  if (!f.statement.trim()) e.statement = 'Question statement is required';
  if (f.options.some((o) => !o.trim())) e.options = 'All four options must be provided';
  else if (new Set(f.options.map((o) => o.trim())).size !== 4) e.options = 'Options must be different from each other';
  if (!f.correctAnswer) e.correctAnswer = 'Select the correct answer';
  else if (!f.options.map((o) => o.trim()).includes(f.correctAnswer.trim())) e.correctAnswer = 'Correct answer must match one of the options';
  if (f.marks === '' || !(Number(f.marks) > 0)) e.marks = 'Marks must be a positive number';
  return e;
}

export default function ExamQuestions() {
  const { id } = useParams();
  const toast = useToast();
  const exam = useFetch(() => examApi.get(id), [id]);
  const qs = useFetch(() => questionApi.list(id), [id]);
  const [form, setForm] = useState(BLANK);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const reloadAll = () => { exam.reload(); qs.reload(); };

  if (exam.loading || qs.loading) return <Spinner />;
  if (exam.error || qs.error) return <ErrorState message={exam.error || qs.error} onRetry={reloadAll} />;

  const e = exam.data.exam;
  const { questions, totalMarks } = qs.data;
  const isDraft = e.status === 'Draft';
  const matches = Math.abs(totalMarks - e.totalMarks) < 1e-9;

  const setOption = (i, v) => {
    const options = form.options.map((o, idx) => (idx === i ? v : o));
    const correctAnswer = form.options[i] && form.correctAnswer === form.options[i] ? v : form.correctAnswer;
    setForm({ ...form, options, correctAnswer });
  };

  const save = async (ev) => {
    ev.preventDefault();
    const errs = validateQuestion(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const payload = { statement: form.statement.trim(), options: form.options.map((o) => o.trim()), correctAnswer: form.correctAnswer.trim(), marks: Number(form.marks) };
    setBusy(true);
    try {
      if (editingId) await questionApi.update(editingId, payload);
      else await questionApi.create(id, payload);
      toast.success(editingId ? 'Question updated' : 'Question added');
      setForm(BLANK); setEditingId(null); setErrors({});
      reloadAll();
    } catch (err) {
      setErrors(fieldErrors(err));
      toast.error(errorMessage(err));
    } finally { setBusy(false); }
  };

  const startEdit = (q) => {
    setEditingId(q._id);
    setForm({ statement: q.statement, options: [...q.options], correctAnswer: q.correctAnswer, marks: String(q.marks) });
    setErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = async () => {
    setBusy(true);
    try { await questionApi.remove(deleting._id); toast.success('Question deleted'); reloadAll(); }
    catch (err) { toast.error(errorMessage(err)); }
    finally { setBusy(false); setDeleting(null); }
  };

  const changeStatus = async (status) => {
    setBusy(true);
    try { await examApi.update(id, { status }); toast.success(status === 'Published' ? 'Examination published' : `Examination set to ${status}`); reloadAll(); }
    catch (err) { toast.error(errorMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <div>
      <Link to="/admin/exams" className="text-sm text-ballpoint underline">Back to examinations</Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3"><h1 className="text-3xl">{e.title}</h1><StatusBadge value={e.status} /></div>
        <div className="flex gap-2">
          {isDraft && <button className="btn-primary" disabled={busy} onClick={() => changeStatus('Published')} data-testid="publish">Publish</button>}
          {e.status === 'Published' && <button className="btn-secondary" disabled={busy} onClick={() => changeStatus('Closed')} data-testid="close-exam">Close examination</button>}
          {!isDraft && <button className="btn-secondary" disabled={busy} onClick={() => changeStatus('Draft')} data-testid="to-draft">Move to Draft</button>}
        </div>
      </div>

      <div className={`mt-4 rounded-md border px-4 py-3 text-sm ${matches ? 'border-pass bg-pass-tint text-pass' : 'border-amber bg-amber-tint text-amber'}`} data-testid="marks-summary">
        Question marks: {totalMarks} of {e.totalMarks}. {matches ? 'Ready to publish.' : 'These must match before the examination can be published.'}
      </div>

      {isDraft ? (
        <form onSubmit={save} noValidate className="card mt-6 space-y-4 p-6" data-testid="question-form">
          <h2 className="text-lg">{editingId ? 'Edit question' : 'Add a question'}</h2>
          <Field label="Question" name="statement" error={errors.statement}>
            <textarea id="statement" name="statement" rows={2} className={`input ${errors.statement ? 'input-error' : ''}`} value={form.statement} onChange={(ev) => setForm({ ...form, statement: ev.target.value })} />
          </Field>
          <fieldset>
            <legend className="label">Options. Select the radio button beside the correct one.</legend>
            <div className="space-y-2">
              {form.options.map((o, i) => (
                <div key={LETTERS[i]} className="flex items-center gap-3">
                  <input type="radio" name="correct" aria-label={`Option ${LETTERS[i]} is correct`} data-testid={`correct-${i}`} disabled={!o.trim()} checked={Boolean(o) && form.correctAnswer === o} onChange={() => setForm({ ...form, correctAnswer: o })} />
                  <span className="w-5 text-sm text-ink-mute">{LETTERS[i]}</span>
                  <input name={`option${i}`} id={`option${i}`} aria-label={`Option ${LETTERS[i]}`} className="input" value={o} onChange={(ev) => setOption(i, ev.target.value)} />
                </div>
              ))}
            </div>
            {errors.options && <p className="field-error" data-testid="error-options">{errors.options}</p>}
            {errors.correctAnswer && <p className="field-error" data-testid="error-correctAnswer">{errors.correctAnswer}</p>}
          </fieldset>
          <div className="max-w-[10rem]">
            <Field label="Marks" name="marks" error={errors.marks}>
              <input id="marks" name="marks" type="number" min="0" step="any" className={`input ${errors.marks ? 'input-error' : ''}`} value={form.marks} onChange={(ev) => setForm({ ...form, marks: ev.target.value })} />
            </Field>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary" disabled={busy} data-testid="question-submit">{editingId ? 'Save question' : 'Add question'}</button>
            {editingId && <button type="button" className="btn-secondary" onClick={() => { setEditingId(null); setForm(BLANK); setErrors({}); }}>Cancel edit</button>}
          </div>
        </form>
      ) : (
        <p className="mt-6 rounded-md border border-paper-line bg-white px-4 py-3 text-sm text-ink-mute">Questions are locked while the examination is {e.status}. Move it back to Draft to change them.</p>
      )}

      <h2 className="mb-3 mt-8 text-xl">Questions ({questions.length})</h2>
      {questions.length === 0 ? <p className="text-sm text-ink-mute">No questions yet.</p> : (
        <ol className="space-y-3" data-testid="question-list">
          {questions.map((q, i) => (
            <li key={q._id} className="card p-4" data-testid="question-item">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium">{i + 1}. {q.statement}</p>
                <span className="shrink-0 text-xs text-ink-mute">{q.marks} marks</span>
              </div>
              <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
                {q.options.map((o, idx) => (
                  <li key={o} className={o === q.correctAnswer ? 'font-medium text-pass' : 'text-ink-soft'}>{LETTERS[idx]}. {o}{o === q.correctAnswer && ' (correct)'}</li>
                ))}
              </ul>
              {isDraft && (
                <div className="mt-3 flex gap-2">
                  <button className="btn-secondary btn-sm" onClick={() => startEdit(q)}>Edit</button>
                  <button className="btn-secondary btn-sm text-fail" onClick={() => setDeleting(q)} data-testid="delete-question">Delete</button>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}

      <ConfirmDialog open={Boolean(deleting)} danger busy={busy} title="Delete question?" message="This question will be removed from the examination."
        confirmLabel="Delete" onCancel={() => setDeleting(null)} onConfirm={remove} />
    </div>
  );
}
