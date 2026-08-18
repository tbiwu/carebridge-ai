export default function SubmitButton({
  processing = false,
  disabled = false,
  idleLabel,
  busyLabel,
  type = 'submit'
}) {
  return (
    <button type={type} className="primary-btn" disabled={disabled || processing} aria-busy={processing}>
      {processing ? (
        <>
          <span className="btn-spinner" aria-hidden="true" />
          {busyLabel}
        </>
      ) : (
        idleLabel
      )}
    </button>
  );
}
