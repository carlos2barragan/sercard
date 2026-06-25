import { useEffect, useState } from 'react';
import api from '../../api/client';

const TYPE_LABELS = {
  DEPOSIT_ATM: 'Cajero', DEPOSIT_BANK: 'Consignacion', DEPOSIT_DIRECT: 'Deposito',
  TRANSFER_OUT: 'Envio', TRANSFER_IN: 'Recibido', CAJITA_IN: 'A cajita', CAJITA_OUT: 'De cajita',
};
const isIncoming = (t) => ['DEPOSIT_ATM','DEPOSIT_BANK','DEPOSIT_DIRECT','TRANSFER_IN','CAJITA_OUT'].includes(t.transaction_type);

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [tab, setTab] = useState('info');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);

  const load = () => api.get('/auth/admin/users/').then(r => { setUsers(r.data); setLoading(false); });
  useEffect(() => { load(); }, []);

  const toggleBlock = async (id) => {
    try {
      const { data } = await api.patch(`/auth/admin/users/${id}/block/`);
      setMsg({ type: 'success', text: data.detail });
      load();
    } catch { setMsg({ type: 'error', text: 'Error.' }); }
  };

  const viewReport = (u) => {
    setTab('info');
    api.get(`/auth/admin/users/${u.id}/report/`).then(r => setSelected(r.data));
  };

  const fmt = (n) => `$${Number(n).toLocaleString('es-CO', { minimumFractionDigits: 2 })}`;

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Usuarios</div>
        <div className="page-sub">Gestion de usuarios del sistema</div>
      </div>

      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr 1fr' : '1fr', gap: 20, alignItems: 'start' }}>
        <div className="card" style={{ marginBottom: 0 }}>
          {loading ? <div className="empty">Cargando...</div> : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Nombre</th><th>Email</th><th>Documento</th><th>Estado</th><th>Acciones</th></tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 600 }}>{u.name}</td>
                      <td style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13 }}>{u.email}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 13 }}>{u.document_type} {u.document_number}</td>
                      <td>
                        <span className={`badge ${u.is_blocked ? 'badge-red' : 'badge-green'}`}>
                          {u.is_blocked ? 'Bloqueado' : 'Activo'}
                        </span>
                      </td>
                      <td>
                        <div className="flex gap-2">
                          <button className="btn btn-secondary btn-sm" onClick={() => viewReport(u)}>Ver detalle</button>
                          <button className={`btn btn-sm ${u.is_blocked ? 'btn-success' : 'btn-danger'}`} onClick={() => toggleBlock(u.id)}>
                            {u.is_blocked ? 'Desbloquear' : 'Bloquear'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {selected && (
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="flex-between" style={{ marginBottom: 20 }}>
              <div>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#fff' }}>{selected.profile.name}</div>
                <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>{selected.profile.email}</div>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={() => setSelected(null)}>Cerrar</button>
            </div>

            {/* Resumen */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 20 }}>
              {[
                ['Saldo', fmt(selected.account.balance)],
                ['Llaves', selected.payment_keys.length],
                ['Cajitas', selected.cajitas.length],
              ].map(([label, val]) => (
                <div key={label} style={{ background: 'rgba(109,40,217,0.2)', border: '1px solid rgba(139,92,246,0.25)', borderRadius: 12, padding: '12px 14px', textAlign: 'center' }}>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#fff' }}>{val}</div>
                </div>
              ))}
            </div>

            {/* Tabs */}
            <div className="subtabs" style={{ marginBottom: 16 }}>
              {['info', 'transacciones', 'cajitas', 'llaves'].map(t => (
                <button key={t} className={`subtab${tab === t ? ' active' : ''}`} onClick={() => setTab(t)} style={{ textTransform: 'capitalize' }}>{t}</button>
              ))}
            </div>

            {/* Info */}
            {tab === 'info' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[
                  ['Documento', `${selected.profile.document_type} ${selected.profile.document_number}`],
                  ['Moneda', selected.profile.currency],
                  ['Alias del sistema', selected.profile.system_alias],
                  ['Email verificado', selected.profile.is_email_verified ? 'Si' : 'No'],
                  ['Fecha de registro', new Date(selected.profile.date_joined).toLocaleDateString('es-CO')],
                ].map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)', fontSize: 13 }}>
                    <span style={{ color: 'rgba(255,255,255,0.4)' }}>{k}</span>
                    <span style={{ color: '#fff', fontWeight: 600 }}>{v}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Transacciones */}
            {tab === 'transacciones' && (
              selected.transactions.length === 0 ? <div className="empty">Sin transacciones</div> : (
                <div className="table-wrap" style={{ maxHeight: 360, overflowY: 'auto' }}>
                  <table>
                    <thead><tr><th>Fecha</th><th>Tipo</th><th>Monto</th><th>Estado</th></tr></thead>
                    <tbody>
                      {selected.transactions.map(t => (
                        <tr key={t.id}>
                          <td style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>{new Date(t.created_at).toLocaleString('es-CO')}</td>
                          <td><span className="badge badge-blue">{TYPE_LABELS[t.transaction_type] || t.transaction_type}</span></td>
                          <td className={isIncoming(t) ? 'amount-in' : 'amount-out'}>
                            {isIncoming(t) ? '+' : '-'}{fmt(t.amount)}
                          </td>
                          <td><span className={`badge ${t.status === 'COMPLETED' ? 'badge-green' : 'badge-yellow'}`}>{t.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {/* Cajitas */}
            {tab === 'cajitas' && (
              selected.cajitas.length === 0 ? <div className="empty">Sin cajitas</div> : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {selected.cajitas.map(c => (
                    <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'rgba(255,255,255,0.04)', borderRadius: 10, border: '1px solid rgba(255,255,255,0.07)' }}>
                      <span style={{ fontWeight: 600 }}>{c.name}</span>
                      <span style={{ color: '#34d399', fontWeight: 700 }}>{fmt(c.balance)}</span>
                    </div>
                  ))}
                </div>
              )
            )}

            {/* Llaves */}
            {tab === 'llaves' && (
              selected.payment_keys.length === 0 ? <div className="empty">Sin llaves</div> : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {selected.payment_keys.map(k => (
                    <div key={k.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: 'rgba(255,255,255,0.04)', borderRadius: 10, border: '1px solid rgba(255,255,255,0.07)' }}>
                      <span className="badge badge-purple">{k.key_type}</span>
                      <span style={{ fontFamily: 'monospace', fontSize: 13 }}>{k.key_value}</span>
                      {k.is_system_generated && <span className="badge badge-blue" style={{ marginLeft: 'auto' }}>Sistema</span>}
                    </div>
                  ))}
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
