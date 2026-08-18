import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import PatientSwitcher from '../components/PatientSwitcher.jsx';

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'medications', label: 'Medications' },
  { id: 'follow-up', label: 'Follow-up' },
  { id: 'activity', label: 'Activity' },
  { id: 'home-care', label: 'Home care' },
  { id: 'warning-signs', label: 'Warning signs' },
  { id: 'recovery', label: 'Recovery' }
];

export default function Instructions() {
  const { selectedPatientId, setSelectedPatientId } = useAuth();
  const [searchParams] = useSearchParams();
  const [patients, setPatients] = useState([]);
  const [packet, setPacket] = useState(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    setCategory(searchParams.get('category') || 'all');
  }, [searchParams]);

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
          setPacket(null);
          return;
        }
        const data = await api.instructions(id);
        if (!cancelled) setPacket(data.instructions);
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

  const sections = useMemo(() => {
    if (!packet) return [];
    const q = query.trim().toLowerCase();
    return packet.sections.filter((section) => {
      const catOk = category === 'all' || section.category === category;
      const text = `${section.heading} ${section.content}`.toLowerCase();
      return catOk && (!q || text.includes(q));
    });
  }, [packet, query, category]);

  if (loading) return <LoadingSpinner label="Loading approved instructions…" />;

  return (
    <div className="stack-lg">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Approved packet</p>
          <h1>Discharge instructions</h1>
          <p className="muted">
            {packet
              ? `${packet.title} · approved by ${packet.approvedBy} on ${packet.approvedOn}`
              : 'Select a record to view the packet.'}
          </p>
        </div>
        <PatientSwitcher patients={patients} />
      </div>
      <ErrorAlert
        message={error}
        onDismiss={() => setError('')}
        onRetry={() => setReloadToken((value) => value + 1)}
        retrying={loading}
      />
      <div className="toolbar">
        <input
          type="search"
          placeholder="Search this packet"
          value={query}
          maxLength={120}
          onChange={(e) => setQuery(e.target.value.slice(0, 120))}
          aria-label="Search discharge instructions"
        />
        <div className="chip-row">
          {CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`chip ${category === item.id ? 'chip-active' : ''}`}
              onClick={() => setCategory(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      {packet ? <p className="lede">{packet.summary}</p> : null}
      {sections.length === 0 ? (
        <div className="card">
          <p>No sections match that filter. Try another category or clear the search.</p>
        </div>
      ) : (
        <div className="stack">
          {sections.map((section) => (
            <article key={section.id} className="card instruction-card" id={section.id}>
              <span className="tag">{section.category.replace('-', ' ')}</span>
              <h2>{section.heading}</h2>
              <p>{section.content}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
