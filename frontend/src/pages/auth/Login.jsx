import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../api/client';

export default function Login() {
  const nav = useNavigate();
  const [form, setForm] = useState({ credential: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login/', form);
      localStorage.setItem('access', data.access);
      localStorage.setItem('refresh', data.refresh);
      nav('/dashboard');
    } catch (err) {
      const d = err.response?.data;
      setError(d?.non_field_errors?.[0] || d?.detail || 'Credenciales incorrectas.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-title">SerCard</div>
        <div className="auth-sub">Inicia sesion en tu cuenta</div>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={submit}>
          <div className="form-group">
            <label className="form-label">Email o numero de documento</label>
            <input name="credential" className="form-input" value={form.credential} onChange={handle} required placeholder="correo@email.com o 1234567890" />
          </div>
          <div className="form-group">
            <label className="form-label">Contrasena</label>
            <input name="password" type="password" className="form-input" value={form.password} onChange={handle} required placeholder="••••••••" />
          </div>
          <button type="submit" className="btn btn-primary w-full mt-2" disabled={loading}>
            {loading ? 'Ingresando...' : 'Iniciar sesion'}
          </button>
        </form>
        <div className="text-center mt-4 text-muted">
          No tienes cuenta? <Link to="/register">Registrate</Link>
        </div>
        <div className="text-center mt-2 text-muted">
          <Link to="/login-pin">Ingresar con PIN</Link>
        </div>
      </div>
    </div>
  );
}
