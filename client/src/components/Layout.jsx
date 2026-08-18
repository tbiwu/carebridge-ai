import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import PrototypeBanner from './PrototypeBanner.jsx';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/instructions', label: 'Instructions' },
  { to: '/assistant', label: 'Ask CareBridge' },
  { to: '/appointments', label: 'Appointments' },
  { to: '/history', label: 'History' }
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="app-shell">
      <PrototypeBanner />
      <header className="topbar">
        <div className="brand">
          <span className="logo-mark" aria-hidden="true">
            +
          </span>
          <div>
            <strong>CareBridge AI</strong>
            <small>Discharge support assistant</small>
          </div>
        </div>
        <nav className="nav-desktop">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end}>
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="session">
          <div className="session-meta">
            <strong>{user.name}</strong>
            <small>{user.role}</small>
          </div>
          <button type="button" className="ghost-btn" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </header>
      <main className="page">
        <Outlet />
      </main>
      <nav className="nav-mobile" aria-label="Primary">
        {links.map((link) => (
          <NavLink key={link.to} to={link.to} end={link.end}>
            {link.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
