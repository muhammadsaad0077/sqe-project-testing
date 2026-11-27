import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import Field from '../components/Field';
import { homePath, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { errorMessage, fieldErrors } from '../services/api';
import { authApi } from '../services/endpoints';

export function validateRegistration(f) {
  const e = {};
  if (!f.name.trim()) e.name = 'Full name is required';
  if (!f.email.trim()) e.email = 'Email is required';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Enter a valid email address';
  if (!f.password) e.password = 'Password is required';
  else if (f.password.length < 8) e.password = 'Password must be at least 8 characters';
  if (!f.confirmPassword) e.confirmPassword = 'Confirm your password';
  else if (f.confirmPassword !== f.password) e.confirmPassword = 'Passwords do not match';
  return e;
}

export default function Register() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={homePath(user)} replace />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = validateRegistration(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await authApi.register({ ...form, name: form.name.trim(), email: form.email.trim() });
      toast.success('Account created. Log in to continue.');
      navigate('/login', { replace: true });
    } catch (err) {
      const fe = fieldErrors(err);
      if (Object.keys(fe).length) setErrors(fe);
      else if (err.response?.status === 409) setErrors({ email: errorMessage(err) });
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const input = (name, label, type = 'text', auto) => (
    <Field label={label} name={name} error={errors[name]}>
      <input id={name} name={name} type={type} autoComplete={auto} className={`input ${errors[name] ? 'input-error' : ''}`} value={form[name]} onChange={set(name)} />
    </Field>
  );

  return (
    <AuthShell title="Create your account" subtitle="Student accounts only. Administrators are set up by the institution.">
      <form onSubmit={onSubmit} noValidate className="space-y-4" data-testid="register-form">
        {input('name', 'Full name', 'text', 'name')}
        {input('email', 'Email', 'email', 'email')}
        {input('password', 'Password', 'password', 'new-password')}
        {input('confirmPassword', 'Confirm password', 'password', 'new-password')}
        <button type="submit" className="btn-primary w-full" disabled={busy} data-testid="register-submit">{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
      <p className="mt-6 text-sm text-ink-mute">Already registered? <Link to="/login" className="font-medium text-ballpoint underline">Log in</Link></p>
    </AuthShell>
  );
}
