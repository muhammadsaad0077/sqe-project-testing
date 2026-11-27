const styles = {
  Draft: 'bg-paper text-ink-mute border-paper-line',
  Published: 'bg-ballpoint-tint text-ballpoint border-ballpoint/30',
  Closed: 'bg-amber-tint text-amber border-amber/30',
  Pass: 'bg-pass-tint text-pass border-pass/30',
  Fail: 'bg-fail-tint text-fail border-fail/30',
};

export default function StatusBadge({ value }) {
  return (
    <span data-testid="status-badge" className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${styles[value] || styles.Draft}`}>
      {value}
    </span>
  );
}
