import { useEffect, useState } from 'react';
import api from '../../api/client';

export default function Profile() {
  const [user, setUser] = useState(null);
  const [pinForm, setPinForm] = useState({ pin: '', confirm_pin: '' });
  const [pinMsg, setPinMsg] = useState(null);

  const loadUser = () => api.get('/auth/profile/').then(r => setUser(r.data));
  useEffect(() => { loadUser(); }, []);

  const setupPin = async (e) => {
    e.preventDefault(); setPinMsg(null);
    if (pinForm.pin !== pinForm.confirm_pin) { setPinMsg({ type: 'error', text: 'Los PIN no coinciden.' }); return; }
    try {
      await api.post('/auth/pin/setup/', pinForm);
      setPinMsg({ type: 'success', text: 'PIN configurado correctamente.' });
      setPinForm({ pin: '', confirm_pin: '' }); loadUser();
    } catch (err) {
      const d = err.response?.data;
      setPinMsg({ type: 'error', text: d?.detail || Object.values(d || {}).flat().join(' ') || 'Error.' });
    }
  };

  if (!user) return <div className="empty">Cargando...</div>;

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Mi perfil</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div className="card">
          <div className="card-title">Informacion personal</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {[
              ['Nombre', user.name],
              ['Email', user.email],
              ['Tipo documento', user.document_type],
              ['Numero documento', user.document_number],
              ['Moneda', user.currency],
              ['Alias del sistema', user.system_alias],
              ['Email verificado', user.is_email_verified ? 'Si' : 'No'],
            ].map(([k, v]) => (
              <div key={k} style={{ display:'flex', justifyContent:'space-between', padding:'11px 0', borderBottom:'1px solid rgba(255,255,255,0.06)', fontSize:14 }}>
                <span style={{ color:'rgba(255,255,255,0.4)' }}>{k}</span>
                <span style={{ color:'#fff', fontWeight:600 }}>{v}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-title">Configurar PIN</div>
          <div className="text-muted" style={{ marginBottom: 16, fontSize:14 }}>El PIN es necesario para realizar transferencias.</div>
          {pinMsg && <div className={`alert alert-${pinMsg.type}`}>{pinMsg.text}</div>}
          <form onSubmit={setupPin}>
            <div className="form-group">
              <label className="form-label">PIN (4 digitos)</label>
              <input type="password" maxLength={4} className="form-input" value={pinForm.pin} onChange={e => setPinForm({ ...pinForm, pin: e.target.value })} required placeholder="••••" />
            </div>
            <div className="form-group">
              <label className="form-label">Confirmar PIN</label>
              <input type="password" maxLength={4} className="form-input" value={pinForm.confirm_pin} onChange={e => setPinForm({ ...pinForm, confirm_pin: e.target.value })} required placeholder="••••" />
            </div>
            <button type="submit" className="btn btn-primary w-full">Configurar PIN</button>
          </form>
        </div>
      </div>
    </div>
  );
}
