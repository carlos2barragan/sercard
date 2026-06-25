import { useEffect, useState } from 'react';
import api from '../../api/client';

const KEY_TYPES = ['EMAIL', 'PHONE', 'CEDULA'];

export default function Keys() {
  const [keys, setKeys] = useState([]);
  const [form, setForm] = useState({ key_type: 'PHONE', key_value: '' });
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const load = () => api.get('/payments/keys/').then(r => { setKeys(r.data); setLoading(false); });
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault(); setMsg(null);
    try {
      await api.post('/payments/keys/', form);
      setMsg({ type: 'success', text: 'Llave creada.' });
      setShowForm(false); setForm({ key_type: 'PHONE', key_value: '' }); load();
    } catch (err) {
      const d = err.response?.data;
      setMsg({ type: 'error', text: d ? Object.values(d).flat().join(' ') : 'Error.' });
    }
  };

  const del = async (id) => {
    if (!confirm('Eliminar esta llave?')) return;
    try { await api.delete(`/payments/keys/${id}/`); load(); }
    catch (err) { setMsg({ type: 'error', text: err.response?.data?.detail || 'No se puede eliminar.' }); }
  };

  return (
    <div>
      <div className="flex-between" style={{ marginBottom: 20 }}>
        <div className="page-sub">Gestiona tus llaves para recibir transferencias</div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>+ Nueva llave</button>
      </div>

      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      {showForm && (
        <div className="card" style={{ maxWidth: 420, marginBottom: 20 }}>
          <div className="card-title">Nueva llave</div>
          <form onSubmit={create}>
            <div className="form-group">
              <label className="form-label">Tipo</label>
              <select className="form-input" value={form.key_type} onChange={e => setForm({ ...form, key_type: e.target.value })}>
                {KEY_TYPES.map(k => <option key={k}>{k}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Valor</label>
              <input className="form-input" value={form.key_value} onChange={e => setForm({ ...form, key_value: e.target.value })} required
                placeholder={form.key_type === 'EMAIL' ? 'correo@ejemplo.com' : form.key_type === 'PHONE' ? '+573001234567' : '123456789'} />
            </div>
            <div className="flex gap-2 flex-end">
              <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancelar</button>
              <button type="submit" className="btn btn-primary">Crear</button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        {loading ? <div className="empty">Cargando...</div> : keys.length === 0 ? (
          <div className="empty">Sin llaves registradas</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Tipo</th><th>Valor</th><th>Origen</th><th></th></tr></thead>
              <tbody>
                {keys.map(k => (
                  <tr key={k.id}>
                    <td><span className="badge badge-purple">{k.key_type}</span></td>
                    <td style={{ fontFamily: 'monospace', fontSize: 13 }}>{k.key_value}</td>
                    <td>{k.is_system_generated ? <span className="badge badge-blue">Sistema</span> : <span className="badge badge-green">Manual</span>}</td>
                    <td>
                      {!k.is_system_generated && (
                        <button className="btn btn-danger btn-sm" onClick={() => del(k.id)}>Eliminar</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
