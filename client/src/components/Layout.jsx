import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ConfirmDialog from './ConfirmDialog';

const NAV = {
  admin: [
    { to: '/admin', label: 'Dashboard', end: true },
    { to: '/admin/exams', label: 'Examinations' },
    { to: '/admin/results', label: 'Results' },
  ],
  student: [
    { to: '/student', label: 'My exams', end: true },
    { to: '/student/results', label: 'My results' },
  ],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const link = ({ isActive }) =>
    `block rounded-md px-3 py-2 text-sm ${isActive ? 'bg-white/10 font-medium text-white' : 'text-white/70 hover:bg-white/5 hover:text-white'}`;

  return (
    <div className="min-h-screen md:flex">
      <header className="flex items-center justify-between bg-ink px-4 py-3 text-white md:hidden">
        <span className="font-serif text-lg font-semibold">ExamPro</span>
        <button className="btn-secondary btn-sm" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="sidebar">Menu</button>
      </header>

      <aside id="sidebar" data-testid="sidebar" className={`${open ? 'block' : 'hidden'} w-full shrink-0 bg-ink p-4 md:block md:min-h-screen md:w-60`}>
        <div className="mb-8 hidden md:block">
          <p className="font-serif text-xl font-semibold text-white">ExamPro</p>
          <p className="text-xs text-white/60">{user.role === 'admin' ? 'Administration' : 'Student portal'}</p>
        </div>
        <nav className="space-y-1" aria-label="Main">
          {NAV[user.role].map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={link} onClick={() => setOpen(false)}>{n.label}</NavLink>
          ))}
        </nav>
        <div className="mt-8 border-t border-white/10 pt-4 text-sm md:absolute md:bottom-4 md:w-52">
          <p className="truncate font-medium text-white" data-testid="user-name">{user.name}</p>
          <p className="truncate text-xs text-white/60">{user.email}</p>
          <button className="mt-3 text-xs text-white/80 underline hover:text-white" onClick={() => setConfirmLogout(true)} data-testid="logout">Log out</button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4 md:p-8"><div className="mx-auto max-w-5xl"><Outlet /></div></main>

      <ConfirmDialog open={confirmLogout} title="Log out?" message="You will need to sign in again to continue."
        confirmLabel="Log out" onCancel={() => setConfirmLogout(false)}
        onConfirm={() => { logout(); navigate('/login', { replace: true }); }} />
    </div>
  );
}
