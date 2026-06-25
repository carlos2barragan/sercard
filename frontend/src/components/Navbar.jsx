import { NavLink, useNavigate } from 'react-router-dom';

const TABS = [
  { to: '/dashboard', label: 'Inicio' },
  { to: '/cuenta', label: 'Cuenta' },
  { to: '/pagos', label: 'Pagos' },
  { to: '/savings', label: 'Cajitas' },
  { to: '/support', label: 'Soporte' },
];

const ADMIN_TABS = [
  { to: '/admin/users', label: 'Usuarios' },
  { to: '/admin/traceability', label: 'Trazabilidad' },
  { to: '/admin/tickets', label: 'Tickets' },
];

export default function Navbar({ user }) {
  const nav = useNavigate();

  const logout = () => {
    localStorage.clear();
    nav('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="navbar-brand">SerCard</div>

        <nav className="navbar-tabs">
          {TABS.map(t => (
            <NavLink key={t.to} to={t.to} className={({ isActive }) => `navbar-tab${isActive ? ' active' : ''}`}>
              {t.label}
            </NavLink>
          ))}
          {user?.is_staff && ADMIN_TABS.map(t => (
            <NavLink key={t.to} to={t.to} className={({ isActive }) => `navbar-tab admin-tab${isActive ? ' active' : ''}`}>
              {t.label}
            </NavLink>
          ))}
        </nav>

        <div className="navbar-right">
          <NavLink to="/profile" className={({ isActive }) => `navbar-avatar${isActive ? ' active' : ''}`}>
            <div className="avatar-circle">{user?.name?.[0]?.toUpperCase() || '?'}</div>
            <span className="avatar-name">{user?.name?.split(' ')[0] || ''}</span>
          </NavLink>
          <button className="navbar-logout" onClick={logout}>Salir</button>
        </div>
      </div>
    </header>
  );
}
