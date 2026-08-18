import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Disclaimer from '../components/Disclaimer.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import FeedbackButtons from '../components/FeedbackButtons.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import PatientSwitcher from '../components/PatientSwitcher.jsx';
import SourceCitation from '../components/SourceCitation.jsx';
import SubmitButton from '../components/SubmitButton.jsx';
import { QUESTION_MAX, isDuplicateQuestion, validateQuestionInput } from '../utils/validation.js';

const SECTIONS = [
  { id: 'summary', label: 'Discharge Summary' },
  { id: 'instructions', label: 'My Instructions' },
  { id: 'ask', label: 'Ask CareBridge AI' },
  { id: 'appointments', label: 'Follow-Up Appointments' },
  { id: 'history', label: 'Question History' },
  { id: 'feedback', label: 'Feedback' },
  { id: 'contact', label: 'Contact Care Team' }
];

const SUGGESTIONS = [
  'When should I take my medications?',
  'What activity limits do I have?',
  'What warning signs should I watch for?',
  'When is my follow-up appointment?'
];

function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function formatWhen(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

function categoryLabel(category) {
  return category.replace('-', ' ');
}

function hoursUntil(datetime) {
  return (new Date(datetime).getTime() - Date.now()) / (1000 * 60 * 60);
}

export default function Dashboard() {
  const { user, selectedPatientId, setSelectedPatientId } = useAuth();
  const [patients, setPatients] = useState([]);
  const [record, setRecord] = useState(null);
  const [history, setHistory] = useState([]);
  const [question, setQuestion] = useState('');
  const [askResult, setAskResult] = useState(null);
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState('');
  const [lastSubmitted, setLastSubmitted] = useState('');
  const [failedQuestion, setFailedQuestion] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const lockRef = useRef(false);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      setAskResult(null);
      try {
        const [list, historyData] = await Promise.all([api.patients(), api.history()]);
        if (cancelled) return;
        setPatients(list.patients);
        setHistory(historyData.questions || []);
        const preferred =
          selectedPatientId && list.patients.some((p) => p.id === selectedPatientId)
            ? selectedPatientId
            : list.patients[0]?.id;
        if (preferred && preferred !== selectedPatientId) setSelectedPatientId(preferred);
        if (preferred) {
          const detail = await api.patient(preferred);
          if (!cancelled) setRecord(detail);
        } else {
          setRecord(null);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [selectedPatientId, reloadToken]);

  const patient = record?.patient;
  const packet = record?.instructions;
  const upcoming = useMemo(() => {
    return (record?.appointments || [])
      .filter((appt) => new Date(appt.datetime).getTime() >= Date.now() - 60 * 60 * 1000)
      .map((appt) => ({
        ...appt,
        isSoon: hoursUntil(appt.datetime) >= 0 && hoursUntil(appt.datetime) <= 48
      }));
  }, [record]);

  const instructionTopics = useMemo(() => {
    if (!packet?.sections) return [];
    const seen = new Set();
    return packet.sections
      .filter((section) => {
        if (seen.has(section.category)) return false;
        seen.add(section.category);
        return true;
      })
      .map((section) => ({
        id: section.id,
        category: section.category,
        heading: section.heading,
        preview: section.content.slice(0, 140) + (section.content.length > 140 ? '…' : '')
      }));
  }, [packet]);

  const recentQuestions = history.slice(0, 3);
  const feedbackItems = history.filter((item) => item.feedback).slice(0, 3);
  const pendingFeedback = history.filter((item) => !item.feedback).slice(0, 3);

  async function submitQuestion(text, { isRetry = false } = {}) {
    if (lockRef.current) return;
    const checked = validateQuestionInput(text ?? question);
    if (!checked.ok) {
      setAskError(checked.error);
      return;
    }
    if (!selectedPatientId) {
      setAskError('Select a patient record first.');
      return;
    }
    if (!isRetry && isDuplicateQuestion(lastSubmitted, checked.value)) {
      setAskError('That question was just submitted. Please wait for the answer or try a different question.');
      return;
    }

    lockRef.current = true;
    setAskError('');
    setFailedQuestion('');
    setAsking(true);
    try {
      const result = await api.ask(selectedPatientId, checked.value);
      setAskResult(result);
      setQuestion('');
      setLastSubmitted(checked.value);
      const historyData = await api.history();
      setHistory(historyData.questions || []);
    } catch (err) {
      setFailedQuestion(checked.value);
      setQuestion(checked.value);
      setAskError(err.message || 'We could not check the discharge packet. Please try again.');
    } finally {
      lockRef.current = false;
      setAsking(false);
    }
  }

  function handleAsk(event) {
    event.preventDefault();
    submitQuestion();
  }

  if (loading) return <LoadingSpinner label="Loading the patient dashboard…" />;

  return (
    <div className="stack-lg dashboard">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Patient dashboard</p>
          <h1>{patient ? `Welcome, ${patient.preferredName || patient.name}` : user.name}</h1>
          <p className="muted">
            Review approved discharge instructions, ask CareBridge, and keep follow-up care in one place.
          </p>
        </div>
        <PatientSwitcher patients={patients} />
      </div>

      <Disclaimer />
      <ErrorAlert
        message={error}
        onDismiss={() => setError('')}
        onRetry={() => setReloadToken((value) => value + 1)}
        retrying={loading}
      />

      {!patient ? (
        <div className="card">
          <p>Select a patient record to open the dashboard.</p>
        </div>
      ) : (
        <>
          <nav className="dash-nav" aria-label="Dashboard sections">
            {SECTIONS.map((section) => (
              <a key={section.id} href={`#${section.id}`}>
                {section.label}
              </a>
            ))}
          </nav>

          <section id="summary" className="card dash-section">
            <header className="section-head">
              <div>
                <p className="eyebrow">Overview</p>
                <h2>Discharge Summary</h2>
              </div>
              <span className="tag">{patient.status}</span>
            </header>
            <p className="lede">{packet?.summary}</p>
            <dl className="summary-grid">
              <div>
                <dt>Patient</dt>
                <dd>
                  {patient.name}
                  <small>Fictional MRN {patient.mrn}</small>
                </dd>
              </div>
              <div>
                <dt>Discharged</dt>
                <dd>
                  {formatDate(patient.dischargeDate)}
                  <small>
                    {patient.hospital} · {patient.unit}
                  </small>
                </dd>
              </div>
              <div>
                <dt>Reason for stay</dt>
                <dd>
                  {patient.reasonForStay}
                  <small>Attending {patient.attending}</small>
                </dd>
              </div>
              <div>
                <dt>Approved packet</dt>
                <dd>
                  {packet ? `${packet.approvedBy}` : 'Not on file'}
                  <small>{packet ? `Approved ${formatDate(packet.approvedOn)}` : '—'}</small>
                </dd>
              </div>
            </dl>
          </section>

          <section id="instructions" className="card dash-section">
            <header className="section-head">
              <div>
                <p className="eyebrow">Approved packet</p>
                <h2>My Instructions</h2>
              </div>
              <Link className="primary-btn" to="/instructions">
                Open full packet
              </Link>
            </header>
            <p className="muted">
              These topics come only from the approved fictional discharge instructions for this record.
            </p>
            <div className="tile-grid">
              {instructionTopics.map((topic) => (
                <Link
                  key={topic.category}
                  className="topic-tile"
                  to={`/instructions?category=${encodeURIComponent(topic.category)}`}
                >
                  <span className="tag">{categoryLabel(topic.category)}</span>
                  <strong>{topic.heading}</strong>
                  <p>{topic.preview}</p>
                </Link>
              ))}
            </div>
          </section>

          <section id="ask" className="card dash-section">
            <header className="section-head">
              <div>
                <p className="eyebrow">Grounded assistant</p>
                <h2>Ask CareBridge AI</h2>
              </div>
              <Link className="ghost-btn" to="/assistant">
                Open full assistant
              </Link>
            </header>
            <p className="muted">
              CareBridge restates approved instructions only. It will not diagnose, prescribe, or change a dose.
            </p>
            <div className="chip-row">
              {SUGGESTIONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  className="chip"
                  onClick={() => submitQuestion(item)}
                  disabled={asking}
                >
                  {item}
                </button>
              ))}
            </div>
            {askError && failedQuestion ? (
              <ErrorAlert
                message={askError}
                onDismiss={() => {
                  setAskError('');
                  setFailedQuestion('');
                }}
                onRetry={() => submitQuestion(failedQuestion, { isRetry: true })}
                retrying={asking}
              />
            ) : null}
            <form className="dash-ask" onSubmit={handleAsk} noValidate aria-busy={asking}>
              <label htmlFor="dash-question">Your question</label>
              <textarea
                id="dash-question"
                rows={2}
                maxLength={QUESTION_MAX}
                value={question}
                disabled={asking}
                onChange={(e) => {
                  setQuestion(e.target.value.slice(0, QUESTION_MAX));
                  if (askError) setAskError('');
                }}
                placeholder="Ask about medications, activity, warning signs, or follow-up visits…"
              />
              <div className="composer-bar">
                {askError && !failedQuestion ? (
                  <p className="field-error">{askError}</p>
                ) : (
                  <span className="muted">
                    {question.length}/{QUESTION_MAX}
                  </span>
                )}
                <SubmitButton
                  processing={asking}
                  disabled={asking || !question.trim()}
                  idleLabel="Ask CareBridge"
                  busyLabel="Checking packet…"
                />
              </div>
            </form>
            {asking ? (
              <div className="inline-loading" role="status" aria-live="polite">
                <div className="spinner" aria-hidden="true" />
                <p>Checking the approved discharge packet…</p>
              </div>
            ) : null}
            {askResult ? (
              <div className="ask-preview">
                {askResult.escalated ? (
                  <div className="alert alert-warn">No approved source supported this answer.</div>
                ) : null}
                <p className="answer-text">{askResult.answer}</p>
                {!askResult.escalated ? <SourceCitation sources={askResult.sources} /> : null}
                <FeedbackButtons questionId={askResult.id} />
              </div>
            ) : null}
          </section>

          <section id="appointments" className="card dash-section">
            <header className="section-head">
              <div>
                <p className="eyebrow">Care calendar</p>
                <h2>Follow-Up Appointments</h2>
              </div>
              <Link className="text-link" to="/appointments">
                View all
              </Link>
            </header>
            {upcoming.length === 0 ? (
              <p className="muted">No upcoming visits are listed on this fictional record.</p>
            ) : (
              <ul className="plain-list appointment-preview">
                {upcoming.map((appt) => (
                  <li key={appt.id}>
                    <div>
                      <strong>{appt.title}</strong>
                      <span>{formatWhen(appt.datetime)}</span>
                      <small>
                        {appt.provider} · {appt.location}
                      </small>
                    </div>
                    {appt.isSoon ? <span className="tag tag-alert">Within 48 hours</span> : null}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="split">
            <section id="history" className="card dash-section">
              <header className="section-head">
                <div>
                  <p className="eyebrow">Recent questions</p>
                  <h2>Question History</h2>
                </div>
                <Link className="text-link" to="/history">
                  Full history
                </Link>
              </header>
              {recentQuestions.length === 0 ? (
                <p className="muted">You have not asked CareBridge anything yet.</p>
              ) : (
                <ul className="plain-list">
                  {recentQuestions.map((item) => (
                    <li key={item.id}>
                      <strong>{item.question}</strong>
                      <span>{item.escalated ? 'Sent to care-team guidance' : 'Answered from the approved packet'}</span>
                      <small>{formatWhen(item.createdAt)}</small>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section id="feedback" className="card dash-section">
              <header className="section-head">
                <div>
                  <p className="eyebrow">Help us improve</p>
                  <h2>Feedback</h2>
                </div>
              </header>
              <p className="muted">
                Tell us whether each answer stayed grounded in the approved packet. This is prototype feedback only.
              </p>
              {(pendingFeedback.length ? pendingFeedback : feedbackItems).length === 0 ? (
                <p className="muted">Ask a question to leave thumbs-up or thumbs-down feedback.</p>
              ) : (
                <div className="stack">
                  {(pendingFeedback.length ? pendingFeedback : feedbackItems).map((item) => (
                    <div key={item.id} className="feedback-preview">
                      <strong>{item.question}</strong>
                      <FeedbackButtons questionId={item.id} initial={item.feedback} />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <section id="contact" className="card dash-section contact-card">
            <header className="section-head">
              <div>
                <p className="eyebrow">When CareBridge cannot help</p>
                <h2>Contact Care Team</h2>
              </div>
            </header>
            <p>
              Use these fictional numbers from the discharge record if you need a person. For chest pain, trouble
              breathing, fainting, or other urgent warning signs, seek emergency care. CareBridge cannot decide
              whether a symptom is an emergency.
            </p>
            <dl className="contact-grid">
              <div>
                <dt>Clinic</dt>
                <dd>
                  {patient.clinicName || patient.hospital}
                  <small>{patient.clinicPhone || 'See after-visit summary'}</small>
                </dd>
              </div>
              <div>
                <dt>Nurse line</dt>
                <dd>
                  {patient.nurseLine || 'See after-visit summary'}
                  <small>Business hours, fictional prototype</small>
                </dd>
              </div>
              <div>
                <dt>After hours</dt>
                <dd>
                  {patient.afterHoursPhone || 'Seek emergency care if urgent'}
                  <small>Fictional on-call number</small>
                </dd>
              </div>
              <div>
                <dt>Care coordinator</dt>
                <dd>
                  {patient.careCoordinator}
                  <small>Emergency contact on file: {patient.emergencyContact}</small>
                </dd>
              </div>
            </dl>
          </section>
        </>
      )}
    </div>
  );
}
