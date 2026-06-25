import { useEffect, useState } from 'react';
import api from '../../api/client';

const STATUS_BADGE = { OPEN: 'badge-green', IN_PROGRESS: 'badge-yellow', CLOSED: 'badge-red' };

export default function Support() {
  const [tickets, setTickets] = useState([]);
  const [selected, setSelected] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ subject: '', body: '' });
  const [reply, setReply] = useState('');
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => api.get('/support/tickets/').then(r => { setTickets(r.data); setLoading(false); });
  useEffect(() => { load(); }, []);
  const loadTicket = (id) => api.get(`/support/tickets/${id}/`).then(r => setSelected(r.data));

  const create = async (e) => {
    e.preventDefault();
    try {
      await api.post('/support/tickets/', createForm);
      setShowCreate(false); setCreateForm({ subject: '', body: '' }); load();
    } catch { setMsg({ type: 'error', text: 'Error al crear ticket.' }); }
  };

  const sendReply = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/support/tickets/${selected.id}/reply/`, { message: reply });
      setReply(''); loadTicket(selected.id);
    } catch (err) { setMsg({ type: 'error', text: err.response?.data?.detail || 'Error.' }); }
  };

  return (
    <div>
      <div className="flex-between page-header">
        <div>
          <div className="page-title">Soporte</div>
          <div className="page-sub">Tienes algun problema? Escribenos</div>
        </div>
        <button className="btn btn-primary" onClick={() => { setShowCreate(!showCreate); setSelected(null); }}>+ Nuevo ticket</button>
      </div>

      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      {showCreate && (
        <div className="card" style={{ maxWidth: 540, marginBottom: 24 }}>
          <div className="card-title">Nuevo ticket</div>
          <form onSubmit={create}>
            <div className="form-group">
              <label className="form-label">Asunto</label>
              <input className="form-input" value={createForm.subject} onChange={e => setCreateForm({ ...createForm, subject: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Descripcion</label>
              <textarea className="form-input" rows={4} value={createForm.body} onChange={e => setCreateForm({ ...createForm, body: e.target.value })} required />
            </div>
            <div className="flex gap-2 flex-end">
              <button type="button" className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancelar</button>
              <button type="submit" className="btn btn-primary">Enviar</button>
            </div>
          </form>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: selected ? '340px 1fr' : '1fr', gap: 20, alignItems: 'start' }}>
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-title">Mis tickets</div>
          {loading ? <div className="empty">Cargando...</div> : tickets.length === 0 ? (
            <div className="empty">Sin tickets aun</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {tickets.map(t => (
                <div key={t.id} onClick={() => { loadTicket(t.id); setShowCreate(false); }}
                  style={{
                    padding: '14px 16px',
                    background: selected?.id === t.id ? 'rgba(109,40,217,0.25)' : 'rgba(255,255,255,0.04)',
                    border: `1px solid ${selected?.id === t.id ? 'rgba(139,92,246,0.4)' : 'rgba(255,255,255,0.07)'}`,
                    borderRadius: 12, cursor: 'pointer', transition: 'all 0.15s',
                  }}>
                  <div className="flex-between">
                    <span style={{ fontWeight: 600, fontSize: 14, color: '#fff' }}>{t.subject}</span>
                    <span className={`badge ${STATUS_BADGE[t.status] || 'badge-blue'}`}>{t.status}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.35)', marginTop: 4 }}>{new Date(t.created_at).toLocaleDateString('es-CO')}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {selected && (
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="flex-between" style={{ marginBottom: 16 }}>
              <div className="card-title" style={{ marginBottom: 0 }}>{selected.subject}</div>
              <span className={`badge ${STATUS_BADGE[selected.status] || 'badge-blue'}`}>{selected.status}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 340, overflowY: 'auto', marginBottom: 16, padding: '4px 0' }}>
              <div className="bubble-staff" style={{ padding: '12px 16px', fontSize: 14, lineHeight: 1.5 }}>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginBottom: 6 }}>Descripcion inicial</div>
                {selected.body}
              </div>
              {(selected.replies || []).map((r, i) => (
                <div key={i} className={r.is_staff ? 'bubble-staff' : 'bubble-user'}
                  style={{ padding: '12px 16px', fontSize: 14, lineHeight: 1.5, alignSelf: r.is_staff ? 'flex-start' : 'flex-end', maxWidth: '85%' }}>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginBottom: 6 }}>{r.is_staff ? 'Soporte' : 'Tu'}</div>
                  {r.message}
                </div>
              ))}
            </div>
            {selected.status !== 'CLOSED' && (
              <form onSubmit={sendReply}>
                <div className="flex gap-2">
                  <input className="form-input" value={reply} onChange={e => setReply(e.target.value)} required placeholder="Escribe tu respuesta..." />
                  <button type="submit" className="btn btn-primary">Enviar</button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
