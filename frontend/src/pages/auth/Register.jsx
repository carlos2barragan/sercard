import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../api/client';

export default function Register() {
  const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', document_type: 'CC', document_number: '', password: '', password2: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.password2) { setError('Las contrasenas no coinciden.'); return; }
    setLoading(true);
    try {
      await api.post('/auth/register/', {
        name: form.name, email: form.email,
        document_type: form.document_type, document_number: form.document_number,
        password: form.password,
      });
      setSuccess('Registro exitoso. Ya puedes iniciar sesion.');
      setTimeout(() => nav('/login'), 2000);
    } catch (err) {
      const d = err.response?.data;
      setError(d ? Object.values(d).flat().join(' ') : 'Error al registrarse.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-title">SerCard</div>
        <div className="auth-sub">Crea tu cuenta</div>
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}
        <form onSubmit={submit}>
          <div className="form-group">
            <label className="form-label">Nombre completo</label>
            <input name="name" className="form-input" value={form.name} onChange={handle} required placeholder="Carlos Barragan" />
          </div>
          <div className="form-group">
            <label className="form-label">Correo electronico</label>
            <input name="email" type="email" className="form-input" value={form.email} onChange={handle} required placeholder="correo@ejemplo.com" />
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 2fr', gap:12 }}>
            <div className="form-group">
              <label className="form-label">Tipo doc.</label>
              <select name="document_type" className="form-input" value={form.document_type} onChange={handle}>
                <option value="CC">CC</option>
                <option value="CE">CE</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Numero de documento</label>
              <input name="document_number" className="form-input" value={form.document_number} onChange={handle} required placeholder="1234567890" />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Contrasena (min. 8 caracteres)</label>
            <input name="password" type="password" className="form-input" value={form.password} onChange={handle} required />
          </div>
          <div className="form-group">
            <label className="form-label">Confirmar contrasena</label>
            <input name="password2" type="password" className="form-input" value={form.password2} onChange={handle} required />
          </div>
          <button type="submit" className="btn btn-primary w-full mt-2" disabled={loading}>
            {loading ? 'Registrando...' : 'Crear cuenta'}
          </button>
        </form>
        <div className="text-center mt-4 text-muted">
          Ya tienes cuenta? <Link to="/login">Iniciar sesion</Link>
        </div>
      </div>
    </div>
  );
}
