import { NavLink, useNavigate } from 'react-router-dom';

const links = [
  { group: 'Principal', items: [
    { to: '/dashboard', label: '🏠 Dashboard' },
  ]},
  { group: 'Cuenta', items: [
    { to: '/accounts/balance', label: '💰 Saldo' },
    { to: '/accounts/deposit', label: '⬇️ Depósito' },
    { to: '/accounts/transactions', label: '📋 Transacciones' },
  ]},
  { group: 'Pagos', items: [
    { to: '/payments/keys', label: '🔑 Llaves de pago' },
    { to: '/payments/transfer', label: '↗️ Transferir' },
  ]},
  { group: 'Ahorro', items: [
    { to: '/savings', label: '🐷 Cajitas' },
  ]},
  { group: 'Soporte', items: [
    { to: '/support', label: '🎫 Tickets' },
  ]},
  { group: 'Perfil', items: [
    { to: '/profile', label: '👤 Mi perfil' },
  ]},
];

export default function Sidebar({ user }) {
  const nav = useNavigate();

  const logout = () => {
    localStorage.clear();
    nav('/login');
  };

  return (
    <div className="sidebar">
      <div className="sidebar-logo">💳 SerCard</div>
      <nav>
        {links.map((g) => (
          <div key={g.group}>
            <div className="nav-group-title">{g.group}</div>
            {g.items.map((l) => (
              <NavLink key={l.to} to={l.to} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                {l.label}
              </NavLink>
            ))}
          </div>
        ))}
        {user?.is_staff && (
          <div>
            <div className="nav-group-title">Admin</div>
            <NavLink to="/admin/users" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>👥 Usuarios</NavLink>
            <NavLink to="/admin/traceability" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>📊 Trazabilidad</NavLink>
            <NavLink to="/admin/tickets" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>🎫 Tickets</NavLink>
            <NavLink to="/admin/exchange" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>💱 Tasa de cambio</NavLink>
          </div>
        )}
      </nav>
      <div className="sidebar-footer">
        <div style={{ marginBottom: 8 }}>
          {user?.name || '...'}
        </div>
        <button style={{ background: 'rgba(255,255,255,0.15)', color: '#fff', border: '1px solid rgba(255,255,255,0.25)', padding: '7px 14px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer', width: '100%' }} onClick={logout}>Cerrar sesión</button>
      </div>
    </div>
  );
}
