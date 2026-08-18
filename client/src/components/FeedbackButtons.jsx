import { useRef, useState } from 'react';
import { api } from '../services/api.js';

export default function FeedbackButtons({ questionId, initial }) {
  const [rating, setRating] = useState(initial?.rating || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [failedRating, setFailedRating] = useState('');
  const lockRef = useRef(false);

  async function submit(next, { isRetry = false } = {}) {
    if (lockRef.current) return;
    if (!next || !['up', 'down'].includes(next)) {
      setError('Choose thumbs up or thumbs down.');
      return;
    }
    if (!isRetry && rating === next) {
      setError('That feedback was already saved.');
      return;
    }

    lockRef.current = true;
    setSaving(true);
    setError('');
    setFailedRating('');
    try {
      await api.feedback(questionId, next);
      setRating(next);
    } catch (err) {
      setFailedRating(next);
      setError(err.message || 'We could not save your feedback. Please try again.');
    } finally {
      lockRef.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="feedback-row">
      <span>Was this grounded in the discharge packet?</span>
      <div className="feedback-actions">
        <button
          type="button"
          className={`icon-btn ${rating === 'up' ? 'active-up' : ''}`}
          disabled={saving}
          onClick={() => submit('up')}
          aria-label="Thumbs up"
          aria-busy={saving}
        >
          👍
        </button>
        <button
          type="button"
          className={`icon-btn ${rating === 'down' ? 'active-down' : ''}`}
          disabled={saving}
          onClick={() => submit('down')}
          aria-label="Thumbs down"
          aria-busy={saving}
        >
          👎
        </button>
        {saving ? <span className="btn-spinner" aria-hidden="true" /> : null}
      </div>
      {error ? (
        <div className="feedback-error">
          <p className="field-error">{error}</p>
          {failedRating ? (
            <button
              type="button"
              className="text-btn"
              disabled={saving}
              onClick={() => submit(failedRating, { isRetry: true })}
            >
              Retry
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
