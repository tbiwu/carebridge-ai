import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import PatientSwitcher from '../components/PatientSwitcher.jsx';

function formatWhen(value) {
  return new Date(value).toLocaleString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

export default function Appointments() {
  const { selectedPatientId, setSelectedPatientId } = useAuth();
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const list = await api.patients();
        if (cancelled) return;
        setPatients(list.patients);
        const id =
          selectedPatientId && list.patients.some((p) => p.id === selectedPatientId)
            ? selectedPatientId
            : list.patients[0]?.id;
        if (id && id !== selectedPatientId) setSelectedPatientId(id);
        if (!id) {
          setAppointments([]);
          return;
        }
        const data = await api.appointments(id);
        if (!cancelled) setAppointments(data.appointments);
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

  if (loading) return <LoadingSpinner label="Loading follow-up visits…" />;

  const upcoming = appointments.filter((item) => !item.isPast);
  const past = appointments.filter((item) => item.isPast);

  return (
    <div className="stack-lg">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Care calendar</p>
          <h1>Follow-up appointments</h1>
          <p className="muted">Reminders highlight visits in the next 48 hours.</p>
        </div>
        <PatientSwitcher patients={patients} />
      </div>
      <ErrorAlert
        message={error}
        onDismiss={() => setError('')}
        onRetry={() => setReloadToken((value) => value + 1)}
        retrying={loading}
      />

      <section className="stack">
        <h2>Upcoming</h2>
        {upcoming.length === 0 ? (
          <div className="card">
            <p>No upcoming visits are listed on this fictional record.</p>
          </div>
        ) : (
          upcoming.map((appt) => (
            <article key={appt.id} className={`card appointment-card ${appt.isSoon ? 'soon' : ''}`}>
              {appt.isSoon ? <span className="tag tag-alert">Within 48 hours</span> : null}
              <h3>{appt.title}</h3>
              <p className="when">{formatWhen(appt.datetime)}</p>
              <p>
                {appt.provider} · {appt.location}
              </p>
              <p className="muted">{appt.instructions}</p>
            </article>
          ))
        )}
      </section>

      {past.length ? (
        <section className="stack">
          <h2>Past</h2>
          {past.map((appt) => (
            <article key={appt.id} className="card muted-card">
              <h3>{appt.title}</h3>
              <p>{formatWhen(appt.datetime)}</p>
            </article>
          ))}
        </section>
      ) : null}
    </div>
  );
}
