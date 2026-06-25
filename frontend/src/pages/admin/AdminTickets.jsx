import { useEffect, useState } from 'react';
import api from '../../api/client';

const STATUS_OPTS = ['OPEN', 'IN_PROGRESS', 'CLOSED'];
const STATUS_BADGE = { OPEN: 'badge-green', IN_PROGRESS: 'badge-yellow', CLOSED: 'badge-red' };

export default function AdminTickets() {
  const [tickets, setTickets] = useState([]);
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [reply, setReply] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    const q = filter ? `?status=${filter}` : '';
    api.get(`/support/admin/tickets/${q}`).then(r => { setTickets(r.data); setLoading(false); });
  };

  useEffect(() => { load(); }, [filter]);

  const loadTicket = (id) => api.get(`/support/tickets/${id}/`).then(r => setSelected(r.data));

  const changeStatus = async (id, s) => {
    await api.patch(`/support/admin/tickets/${id}/status/`, { status: s });
    load();
    if (selected?.id === id) loadTicket(id);
  };

  const sendReply = async (e) => {
    e.preventDefault();
    await api.post(`/support/tickets/${selected.id}/reply/`, { message: reply });
    setReply(''); loadTicket(selected.id);
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Tickets de soporte</div>
        <div className="page-sub">Gestion de solicitudes de usuarios</div>
      </div>

      <div className="tabs">
        <button className={`tab${filter === '' ? ' active' : ''}`} onClick={() => setFilter('')}>Todos</button>
        {STATUS_OPTS.map(s => (
          <button key={s} className={`tab${filter === s ? ' active' : ''}`} onClick={() => setFilter(s)}>{s}</button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr 1fr' : '1fr', gap: 20 }}>
        <div className="card" style={{ marginBottom: 0 }}>
          {loading ? <div className="empty">Cargando...</div> : tickets.length === 0 ? (
            <div className="empty">Sin tickets</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {tickets.map(t => (
                <div key={t.id} onClick={() => loadTicket(t.id)}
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
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.35)', marginTop: 4 }}>
                    {t.user_email} · {new Date(t.created_at).toLocaleDateString('es-CO')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {selected && (
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="flex-between" style={{ marginBottom: 12 }}>
              <div className="card-title" style={{ marginBottom: 0 }}>{selected.subject}</div>
              <select className="form-input" style={{ width: 'auto', padding: '5px 12px', fontSize: 13 }}
                value={selected.status} onChange={e => changeStatus(selected.id, e.target.value)}>
                {STATUS_OPTS.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginBottom: 12 }}>Usuario: {selected.user_email}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 280, overflowY: 'auto', marginBottom: 12 }}>
              <div className="bubble-staff" style={{ padding: '12px 16px', fontSize: 14 }}>{selected.body}</div>
              {(selected.replies || []).map((r, i) => (
                <div key={i} className={r.is_staff ? 'bubble-staff' : 'bubble-user'}
                  style={{ padding: '12px 16px', fontSize: 14, alignSelf: r.is_staff ? 'flex-start' : 'flex-end', maxWidth: '85%' }}>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginBottom: 4 }}>{r.is_staff ? 'Soporte' : 'Usuario'}</div>
                  {r.message}
                </div>
              ))}
            </div>
            {selected.status !== 'CLOSED' && (
              <form onSubmit={sendReply}>
                <div className="flex gap-2">
                  <input className="form-input" value={reply} onChange={e => setReply(e.target.value)} required placeholder="Responder..." />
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
