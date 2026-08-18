export default function ErrorAlert({ message, onDismiss, onRetry, retrying = false }) {
  if (!message) return null;
  return (
    <div className="alert alert-error" role="alert">
      <div>
        <strong>We hit a snag</strong>
        <p>{message}</p>
      </div>
      <div className="alert-actions">
        {onRetry ? (
          <button type="button" className="ghost-btn" onClick={onRetry} disabled={retrying}>
            {retrying ? 'Retrying…' : 'Retry'}
          </button>
        ) : null}
        {onDismiss ? (
          <button type="button" className="text-btn" onClick={onDismiss} disabled={retrying}>
            Dismiss
          </button>
        ) : null}
      </div>
    </div>
  );
}
