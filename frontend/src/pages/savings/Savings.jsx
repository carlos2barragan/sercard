import { useEffect, useState } from 'react';
import api from '../../api/client';

export default function Savings() {
  const [cajitas, setCajitas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', initial_amount: '' });
  const [modal, setModal] = useState(null);
  const [modalForm, setModalForm] = useState({ amount: '' });
  const [msg, setMsg] = useState(null);

  const load = () => api.get('/savings/').then(r => { setCajitas(r.data); setLoading(false); });
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    try {
      await api.post('/savings/', createForm);
      setShowCreate(false); setCreateForm({ name: '', initial_amount: '' }); load();
    } catch (err) {
      const d = err.response?.data;
      setMsg({ type: 'error', text: d ? Object.values(d).flat().join(' ') : 'Error.' });
    }
  };

  const deleteCajita = async (id) => {
    if (!confirm('Cerrar cajita? El saldo regresara a tu cuenta.')) return;
    try { await api.delete(`/savings/${id}/`); load(); }
    catch { setMsg({ type: 'error', text: 'Error al cerrar cajita.' }); }
  };

  const doAction = async (e) => {
    e.preventDefault(); setMsg(null);
    const { type, id } = modal;
    try {
      const { data } = await api.post(`/savings/${id}/${type}/`, { amount: modalForm.amount });
      const fmt = (n) => `$${Number(n).toLocaleString('es-CO', { minimumFractionDigits:2 })}`;
      setMsg({ type: 'success', text: `${data.detail} Saldo cajita: ${fmt(data.new_balance)}` });
      setModal(null); setModalForm({ amount: '' }); load();
    } catch (err) {
      const d = err.response?.data;
      setMsg({ type: 'error', text: d ? Object.values(d).flat().join(' ') : 'Error.' });
    }
  };

  const fmt = (n) => `$${Number(n).toLocaleString('es-CO', { minimumFractionDigits: 2 })}`;

  const COLORS = [
    ['rgba(109,40,217,0.4)', 'rgba(79,70,229,0.3)'],
    ['rgba(236,72,153,0.35)', 'rgba(139,92,246,0.3)'],
    ['rgba(16,185,129,0.3)', 'rgba(79,70,229,0.25)'],
    ['rgba(245,158,11,0.3)', 'rgba(236,72,153,0.25)'],
  ];

  return (
    <div>
      <div className="flex-between page-header">
        <div>
          <div className="page-title">Cajitas de ahorro</div>
          <div className="page-sub">Organiza tu dinero en cajitas de ahorro</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(!showCreate)}>+ Nueva cajita</button>
      </div>

      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      {showCreate && (
        <div className="card" style={{ maxWidth: 420, marginBottom: 28 }}>
          <div className="card-title">Nueva cajita</div>
          <form onSubmit={create}>
            <div className="form-group">
              <label className="form-label">Nombre</label>
              <input className="form-input" value={createForm.name} onChange={e => setCreateForm({ ...createForm, name: e.target.value })} required placeholder="Vacaciones, emergencias..." />
            </div>
            <div className="form-group">
              <label className="form-label">Deposito inicial (opcional)</label>
              <input type="number" min="0" className="form-input" value={createForm.initial_amount} onChange={e => setCreateForm({ ...createForm, initial_amount: e.target.value })} placeholder="0" />
            </div>
            <div className="flex gap-2 flex-end">
              <button type="button" className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancelar</button>
              <button type="submit" className="btn btn-primary">Crear</button>
            </div>
          </form>
        </div>
      )}

      {loading ? <div className="empty">Cargando...</div> : cajitas.length === 0 ? (
        <div className="empty">Crea tu primera cajita para empezar a ahorrar</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
          {cajitas.map((c, i) => {
            const [c1, c2] = COLORS[i % COLORS.length];
            const pct = null;
            return (
              <div key={c.id} style={{
                background: `linear-gradient(135deg, ${c1} 0%, ${c2} 100%)`,
                border: '1px solid rgba(255,255,255,0.1)', borderRadius: 20, padding: '24px',
                position: 'relative', overflow: 'hidden', backdropFilter: 'blur(20px)',
                boxShadow: '0 12px 40px rgba(0,0,0,0.4)', transition: 'transform 0.25s, box-shadow 0.25s',
              }}
              onMouseEnter={e => { e.currentTarget.style.transform='translateY(-6px)'; e.currentTarget.style.boxShadow='0 24px 60px rgba(0,0,0,0.5), 0 0 40px rgba(109,40,217,0.3)'; }}
              onMouseLeave={e => { e.currentTarget.style.transform='translateY(0)'; e.currentTarget.style.boxShadow='0 12px 40px rgba(0,0,0,0.4)'; }}
              >
                <div style={{ position:'absolute', top:0, left:0, right:0, height:1, background:'linear-gradient(90deg, transparent, rgba(255,255,255,0.25), transparent)' }} />
                <div style={{ position:'absolute', top:-30, right:-30, width:100, height:100, background:'radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)', borderRadius:'50%' }} />
                <div style={{ fontSize:13, fontWeight:700, color:'rgba(255,255,255,0.6)', marginBottom:6 }}>Cajita de ahorro</div>
                <div style={{ fontSize:22, fontWeight:900, color:'#fff', marginBottom:4 }}>{c.name}</div>
                <div style={{ fontSize:36, fontWeight:900, color:'#fff', letterSpacing:'-1px', margin:'12px 0', textShadow:'0 2px 16px rgba(0,0,0,0.3)' }}>{fmt(c.balance)}</div>

                <div style={{ display:'flex', gap:8, marginTop: 16 }}>
                  <button className="btn btn-sm" style={{ background:'rgba(255,255,255,0.15)', color:'#fff', border:'1px solid rgba(255,255,255,0.2)', flex:1 }}
                    onClick={() => { setModal({ type:'deposit', id:c.id, name:c.name }); setMsg(null); }}>Depositar</button>
                  <button className="btn btn-sm" style={{ background:'rgba(255,255,255,0.1)', color:'rgba(255,255,255,0.8)', border:'1px solid rgba(255,255,255,0.15)', flex:1 }}
                    onClick={() => { setModal({ type:'withdraw', id:c.id, name:c.name }); setMsg(null); }}>Retirar</button>
                  <button className="btn btn-sm btn-danger" onClick={() => deleteCajita(c.id)}>Cerrar</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modal && (
        <div className="modal-bg" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal">
            <div className="modal-title">{modal.type==='deposit'?'Depositar en':'Retirar de'} "{modal.name}"</div>
            <form onSubmit={doAction}>
              <div className="form-group">
                <label className="form-label">Monto (COP)</label>
                <input type="number" min="1" className="form-input" value={modalForm.amount} onChange={e => setModalForm({ amount: e.target.value })} required placeholder="50000" autoFocus />
              </div>
              <div className="flex gap-2 flex-end">
                <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>Cancelar</button>
                <button type="submit" className={`btn ${modal.type==='deposit'?'btn-success':'btn-primary'}`}>
                  {modal.type==='deposit'?'Depositar':'Retirar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
