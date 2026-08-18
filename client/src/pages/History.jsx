import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import ErrorAlert from '../components/ErrorAlert.jsx';
import FeedbackButtons from '../components/FeedbackButtons.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import SourceCitation from '../components/SourceCitation.jsx';

function formatWhen(value) {
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

export default function History() {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    api
      .history()
      .then((data) => {
        if (!cancelled) setQuestions(data.questions);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'We could not load your question history. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  if (loading && !questions.length && !error) {
    return <LoadingSpinner label="Loading your question history…" />;
  }

  return (
    <div className="stack-lg">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Your questions</p>
          <h1>Question history</h1>
          <p className="muted">Review earlier answers, citations, and the feedback you left.</p>
        </div>
      </div>
      <ErrorAlert
        message={error}
        onDismiss={() => setError('')}
        onRetry={() => setReloadToken((value) => value + 1)}
        retrying={loading}
      />
      {questions.length === 0 && !error ? (
        <div className="card">
          <p>You have not asked CareBridge anything yet. Start from Ask CareBridge.</p>
        </div>
      ) : (
        <div className="stack">
          {questions.map((item) => (
            <article key={item.id} className="card history-card">
              <div className="history-meta">
                <time dateTime={item.createdAt}>{formatWhen(item.createdAt)}</time>
                {item.escalated ? <span className="tag tag-alert">Escalated</span> : <span className="tag">Grounded</span>}
              </div>
              <h2>{item.question}</h2>
              <p className="answer-text">{item.answer}</p>
              {!item.escalated ? <SourceCitation sources={item.sources} /> : null}
              <FeedbackButtons questionId={item.id} initial={item.feedback} />
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
