import { useEffect, useState } from 'react';
import api from '../../api/client';

const TYPE_LABELS = {
  DEPOSIT_ATM: 'Cajero', DEPOSIT_BANK: 'Consignacion', DEPOSIT_DIRECT: 'Deposito',
  TRANSFER_OUT: 'Envio', TRANSFER_IN: 'Recibido',
  CAJITA_IN: 'A cajita', CAJITA_OUT: 'De cajita',
};
const isIncoming = (t) => ['DEPOSIT_ATM','DEPOSIT_BANK','DEPOSIT_DIRECT','TRANSFER_IN','CAJITA_OUT'].includes(t.transaction_type);

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/auth/dashboard/').then(r => { setData(r.data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="empty">Cargando...</div>;
  if (!data) return <div className="alert alert-error">Error cargando dashboard.</div>;

  const fmt = (n) => `$${Number(n).toLocaleString('es-CO', { minimumFractionDigits: 2 })}`;

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Dashboard</div>
        <div className="page-sub">Resumen de tu cuenta SerCard</div>
      </div>

      {/* Hero balance card */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(109,40,217,0.5) 0%, rgba(79,70,229,0.4) 50%, rgba(236,72,153,0.25) 100%)',
        border: '1px solid rgba(139,92,246,0.35)',
        borderRadius: 24, padding: '36px 40px', marginBottom: 24,
        position: 'relative', overflow: 'hidden', backdropFilter: 'blur(20px)',
        boxShadow: '0 20px 60px rgba(0,0,0,0.4), 0 0 80px rgba(109,40,217,0.2)',
      }}>
        <div style={{ position:'absolute', top:-60, right:-60, width:200, height:200, background:'radial-gradient(circle, rgba(236,72,153,0.3) 0%, transparent 70%)', borderRadius:'50%' }} />
        <div style={{ position:'absolute', bottom:-40, left:60, width:140, height:140, background:'radial-gradient(circle, rgba(109,40,217,0.35) 0%, transparent 70%)', borderRadius:'50%' }} />
        <div style={{ position:'absolute', top:0, left:0, right:0, height:1, background:'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)' }} />

        <div style={{ position:'relative', zIndex:1 }}>
          <div style={{ fontSize:11, fontWeight:700, color:'rgba(255,255,255,0.5)', textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:10 }}>Saldo disponible</div>
          <div style={{ fontSize:52, fontWeight:900, color:'#fff', letterSpacing:'-2px', lineHeight:1, marginBottom:24, textShadow:'0 2px 20px rgba(109,40,217,0.6)' }}>
            {fmt(data.account.balance)}
          </div>
          <div style={{ display:'flex', gap:12, flexWrap:'wrap' }}>
            {[
              ['Cajitas activas', data.cajitas.length],
              ['Llaves de pago', data.payment_keys.length],
              ['Transacciones hoy', data.recent_transactions.length],
            ].map(([label, val]) => (
              <div key={label} style={{ background:'rgba(255,255,255,0.1)', backdropFilter:'blur(10px)', border:'1px solid rgba(255,255,255,0.15)', borderRadius:12, padding:'10px 18px' }}>
                <div style={{ fontSize:11, color:'rgba(255,255,255,0.5)', marginBottom:2 }}>{label}</div>
                <div style={{ fontSize:20, fontWeight:800, color:'#fff' }}>{val}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
        <div className="card">
          <div className="card-title">Cajitas de ahorro</div>
          {data.cajitas.length === 0 ? (
            <div className="empty" style={{ padding:'20px 0' }}>Sin cajitas aun</div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
              {data.cajitas.map(c => {
                const pct = null;
                return (
                  <div key={c.id} className="mini-card">
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
                      <span style={{ fontWeight:700, fontSize:14 }}>{c.name}</span>
                      <span style={{ color:'#34d399', fontWeight:800, fontSize:15 }}>{fmt(c.balance)}</span>
                    </div>
                    {pct !== null && (
                      <>
                        <div className="progress-track"><div className="progress-fill" style={{ width:`${pct}%` }} /></div>
                        <div style={{ fontSize:11, color:'rgba(255,255,255,0.4)', marginTop:4 }}>{pct.toFixed(0)}% de {fmt(c.goal)}</div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-title">Llaves de pago</div>
          {data.payment_keys.length === 0 ? (
            <div className="empty" style={{ padding:'20px 0' }}>Sin llaves</div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {data.payment_keys.map(k => (
                <div key={k.id} style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 14px', background:'rgba(255,255,255,0.04)', borderRadius:10, border:'1px solid rgba(255,255,255,0.07)' }}>
                  <span className="badge badge-purple">{k.key_type}</span>
                  <span style={{ fontFamily:'monospace', fontSize:13, color:'rgba(255,255,255,0.75)' }}>{k.key_value}</span>
                  {k.is_system_generated && <span className="badge badge-blue" style={{ marginLeft:'auto' }}>Sistema</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-title">Transacciones de hoy</div>
        {data.recent_transactions.length === 0 ? (
          <div className="empty">Sin transacciones hoy</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Tipo</th><th>Descripcion</th><th>Monto</th><th>Estado</th><th>Hora</th></tr></thead>
              <tbody>
                {data.recent_transactions.map(t => (
                  <tr key={t.id}>
                    <td><span className="badge badge-blue">{TYPE_LABELS[t.transaction_type] || t.transaction_type}</span></td>
                    <td style={{ color:'rgba(255,255,255,0.6)', fontSize:13 }}>{t.description || '—'}</td>
                    <td className={isIncoming(t) ? 'amount-in' : 'amount-out'}>{isIncoming(t)?'+':'-'}{fmt(t.amount)}</td>
                    <td><span className={`badge ${t.status==='COMPLETED'?'badge-green':'badge-yellow'}`}>{t.status}</span></td>
                    <td style={{ color:'rgba(255,255,255,0.4)', fontSize:12 }}>{new Date(t.created_at).toLocaleTimeString('es-CO')}</td>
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
