export default function Spinner({ label = 'Loading' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-ink-mute" role="status" data-testid="loading">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-paper-line border-t-ballpoint" aria-hidden="true" />
      {label}…
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="card p-6 text-sm" role="alert">
      <p className="text-fail">{message}</p>
      {onRetry && <button className="btn-secondary btn-sm mt-3" onClick={onRetry}>Try again</button>}
    </div>
  );
}
