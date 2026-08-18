import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import FeedbackButtons from '../components/FeedbackButtons.jsx';
import PatientSwitcher from '../components/PatientSwitcher.jsx';
import SourceCitation from '../components/SourceCitation.jsx';
import SubmitButton from '../components/SubmitButton.jsx';
import { QUESTION_MAX, isDuplicateQuestion, validateQuestionInput } from '../utils/validation.js';

const SUGGESTIONS = [
  'When should I take my medications?',
  'What activity limits do I have?',
  'What warning signs should I watch for?',
  'When is my follow-up appointment?',
  'How do I care for my incision or dressing?'
];

export default function Assistant() {
  const { selectedPatientId, setSelectedPatientId } = useAuth();
  const [patients, setPatients] = useState([]);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [lastSubmitted, setLastSubmitted] = useState('');
  const [failedQuestion, setFailedQuestion] = useState('');
  const lockRef = useRef(false);
  const endRef = useRef(null);

  useEffect(() => {
    api.patients().then((data) => {
      setPatients(data.patients);
      if (!selectedPatientId && data.patients[0]) setSelectedPatientId(data.patients[0].id);
    }).catch((err) => setError(err.message || 'We could not load patient records. Please try again.'));
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  async function ask(nextQuestion, { isRetry = false } = {}) {
    if (lockRef.current) return;

    const checked = validateQuestionInput(nextQuestion ?? question);
    if (!checked.ok) {
      setFieldError(checked.error);
      return;
    }
    if (!selectedPatientId) {
      setFieldError('Select a patient record first.');
      return;
    }
    const lastMessage = messages[messages.length - 1];
    const pendingSame = lastMessage?.role === 'user' && lastMessage.text === checked.value;
    const retrying = isRetry || pendingSame;

    if (!retrying && isDuplicateQuestion(lastSubmitted, checked.value)) {
      setFieldError('That question was just submitted. Please wait for the answer or try a different question.');
      return;
    }

    lockRef.current = true;
    setFieldError('');
    setError('');
    setFailedQuestion('');
    if (!retrying) {
      setQuestion('');
      setMessages((prev) => [...prev, { role: 'user', text: checked.value }]);
    }
    setLoading(true);
    try {
      const result = await api.ask(selectedPatientId, checked.value);
      setMessages((prev) => [...prev, { role: 'assistant', result }]);
      setLastSubmitted(checked.value);
      setQuestion('');
    } catch (err) {
      setFailedQuestion(checked.value);
      setQuestion(checked.value);
      setError(err.message || 'We could not check the discharge packet. Please try again.');
    } finally {
      lockRef.current = false;
      setLoading(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    ask();
  }

  const submitDisabled = loading || !question.trim();

  return (
    <div className="assistant-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Grounded assistant</p>
          <h1>Ask CareBridge</h1>
          <p className="muted">
            Questions are matched only against this record’s approved discharge instructions.
          </p>
        </div>
        <PatientSwitcher patients={patients} compact />
      </div>
      <ErrorAlert
        message={error}
        onDismiss={() => setError('')}
        onRetry={failedQuestion ? () => ask(failedQuestion, { isRetry: true }) : undefined}
        retrying={loading}
      />

      <div className="chat-window">
        {messages.length === 0 && !loading ? (
          <div className="empty-chat">
            <p>Try a question from the approved topics below.</p>
            <div className="chip-row">
              {SUGGESTIONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  className="chip"
                  disabled={loading}
                  onClick={() => ask(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {messages.map((message, index) =>
          message.role === 'user' ? (
            <div key={`u-${index}`} className="bubble user">
              {message.text}
            </div>
          ) : (
            <article key={message.result.id} className="bubble assistant">
              {message.result.escalated ? (
                <div className="alert alert-warn">No approved source supported this answer.</div>
              ) : null}
              <p className="answer-text">{message.result.answer}</p>
              {!message.result.escalated ? <SourceCitation sources={message.result.sources} /> : null}
              <FeedbackButtons questionId={message.result.id} />
            </article>
          )
        )}

        {loading ? (
          <div className="bubble assistant loading-bubble" role="status" aria-live="polite">
            <div className="typing" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            Checking the approved discharge packet…
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      <form className="composer" onSubmit={handleSubmit} noValidate aria-busy={loading}>
        <label className="sr-only" htmlFor="question">
          Question
        </label>
        <textarea
          id="question"
          rows={2}
          maxLength={QUESTION_MAX}
          value={question}
          disabled={loading}
          onChange={(e) => {
            setQuestion(e.target.value.slice(0, QUESTION_MAX));
            if (fieldError) setFieldError('');
          }}
          placeholder="Ask about medications, activity, warning signs, or follow-up visits…"
        />
        <div className="composer-bar">
          {fieldError ? (
            <p className="field-error">{fieldError}</p>
          ) : (
            <span className="muted">
              {question.length}/{QUESTION_MAX}
            </span>
          )}
          <SubmitButton
            processing={loading}
            disabled={submitDisabled}
            idleLabel="Ask"
            busyLabel="Reviewing…"
          />
        </div>
      </form>
    </div>
  );
}
