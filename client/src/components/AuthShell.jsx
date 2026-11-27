// Shared frame for login and registration. The four bubbles echo an answer sheet.
export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen md:grid md:grid-cols-[2fr_3fr]">
      <aside className="hidden flex-col justify-between bg-ink p-10 text-white md:flex">
        <p className="font-serif text-2xl font-semibold">ExamPro</p>
        <div>
          <div className="mb-6 flex gap-3" aria-hidden="true">
            {['A', 'B', 'C', 'D'].map((l, i) => (
              <span key={l} className={`flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm ${i === 2 ? 'border-white bg-white text-ink' : 'border-white/40 text-white/70'}`}>{l}</span>
            ))}
          </div>
          <p className="max-w-xs font-serif text-2xl leading-snug">Sit your exams online, with the clock and the marking handled for you.</p>
        </div>
        <p className="text-xs text-white/50">Online examination and assessment</p>
      </aside>
      <main className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <h1 className="text-3xl">{title}</h1>
          <p className="mb-6 mt-1 text-sm text-ink-mute">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  );
}
