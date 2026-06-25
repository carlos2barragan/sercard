import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../api/client';

export default function PinLogin() {
  const nav = useNavigate();
  const [form, setForm] = useState({ credential: '', pin: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login/pin/', form);
      localStorage.setItem('access', data.access);
      localStorage.setItem('refresh', data.refresh);
      nav('/dashboard');
    } catch (err) {
      const d = err.response?.data;
      setError(d?.non_field_errors?.[0] || d?.detail || 'PIN incorrecto.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-title">SerCard</div>
        <div className="auth-sub">Ingresa con tu PIN</div>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={submit}>
          <div className="form-group">
            <label className="form-label">Email o numero de documento</label>
            <input name="credential" className="form-input" value={form.credential} onChange={handle} required />
          </div>
          <div className="form-group">
            <label className="form-label">PIN (4 digitos)</label>
            <input name="pin" type="password" className="form-input" value={form.pin} onChange={handle} required maxLength={4} placeholder="••••" />
          </div>
          <button type="submit" className="btn btn-primary w-full mt-2" disabled={loading}>
            {loading ? 'Ingresando...' : 'Entrar con PIN'}
          </button>
        </form>
        <div className="text-center mt-4 text-muted">
          <Link to="/login">Volver al login</Link>
        </div>
      </div>
    </div>
  );
}
