import { useAuth } from '../context/AuthContext.jsx';

export default function PatientSwitcher({ patients, compact = false }) {
  const { user, selectedPatientId, setSelectedPatientId } = useAuth();
  const isStaff = user?.role === 'nurse' || user?.role === 'coordinator';
  if (!isStaff || !patients?.length) return null;

  return (
    <label className={`patient-switcher ${compact ? 'compact' : ''}`}>
      <span>Viewing record</span>
      <select value={selectedPatientId} onChange={(e) => setSelectedPatientId(e.target.value)}>
        <option value="">Select a patient</option>
        {patients.map((patient) => (
          <option key={patient.id} value={patient.id}>
            {patient.name} · {patient.mrn}
          </option>
        ))}
      </select>
    </label>
  );
}
