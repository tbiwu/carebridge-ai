export default function Disclaimer({ compact = false }) {
  return (
    <aside className={`disclaimer-panel ${compact ? 'compact' : ''}`} role="note">
      <p className="disclaimer-kicker">Academic prototype</p>
      <h2>This is not medical care</h2>
      <p>
        CareBridge AI is an educational prototype that uses <strong>fictional healthcare
        information only</strong>. It does not diagnose, prescribe treatment, change medication
        doses, or replace a licensed healthcare professional. Answers are restated from an
        approved fictional discharge packet. If the packet does not support an answer, contact
        the care team listed on this record — or seek emergency care for urgent warning signs.
      </p>
    </aside>
  );
}
