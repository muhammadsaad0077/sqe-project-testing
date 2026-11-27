export default function Field({ label, name, error, children, hint }) {
  return (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-ink-mute">{hint}</p>}
      {error && <p className="field-error" data-testid={`error-${name}`}>{error}</p>}
    </div>
  );
}
