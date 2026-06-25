import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import PinLogin from './pages/auth/PinLogin';
import Dashboard from './pages/dashboard/Dashboard';
import Profile from './pages/dashboard/Profile';
import Cuenta from './pages/accounts/Cuenta';
import Pagos from './pages/payments/Pagos';
import Savings from './pages/savings/Savings';
import Support from './pages/support/Support';
import AdminUsers from './pages/admin/AdminUsers';
import AdminTraceability from './pages/admin/AdminTraceability';
import AdminTickets from './pages/admin/AdminTickets';
import api from './api/client';

function PrivateLayout({ children }) {
  const [user, setUser] = useState(null);
  const token = localStorage.getItem('access');
  if (!token) return <Navigate to="/login" replace />;

  useEffect(() => {
    api.get('/auth/profile/').then(r => setUser(r.data)).catch(() => {});
  }, []);

  return (
    <div className="layout">
      <Navbar user={user} />
      <div className="main-content">{children}</div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login-pin" element={<PinLogin />} />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<PrivateLayout><Dashboard /></PrivateLayout>} />
        <Route path="/profile" element={<PrivateLayout><Profile /></PrivateLayout>} />
        <Route path="/cuenta" element={<PrivateLayout><Cuenta /></PrivateLayout>} />
        <Route path="/pagos" element={<PrivateLayout><Pagos /></PrivateLayout>} />
        <Route path="/savings" element={<PrivateLayout><Savings /></PrivateLayout>} />
        <Route path="/support" element={<PrivateLayout><Support /></PrivateLayout>} />
        <Route path="/admin/users" element={<PrivateLayout><AdminUsers /></PrivateLayout>} />
        <Route path="/admin/traceability" element={<PrivateLayout><AdminTraceability /></PrivateLayout>} />
        <Route path="/admin/tickets" element={<PrivateLayout><AdminTickets /></PrivateLayout>} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
