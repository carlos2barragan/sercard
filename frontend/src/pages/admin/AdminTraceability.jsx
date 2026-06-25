import { useEffect, useState } from 'react';
import api from '../../api/client';

export default function AdminTraceability() {
  const [data, setData] = useState(null);
  const [rate, setRate] = useState(null);
  const [rateForm, setRateForm] = useState({ cop_per_usd: '' });
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    api.get('/auth/admin/traceability/').then(r => setData(r.data));
    api.get('/accounts/exchange-rate/').then(r => setRate(r.data)).catch(() => {});
  }, []);

  const updateRate = async (e) => {
    e.preventDefault();
    try {
      const { data: d } = await api.put('/accounts/admin/exchange-rate/', rateForm);
      setRate(d);
      setMsg({ type: 'success', text: `Tasa actualizada a $${d.cop_per_usd} COP/USD` });
      setRateForm({ cop_per_usd: '' });
    } catch { setMsg({ type: 'error', text: 'Error al actualizar.' }); }
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Trazabilidad</div>
        <div className="page-sub">Estadisticas de actividad de usuarios</div>
      </div>

      {data && (
        <div className="stat-grid">
          {[
            ['Total usuarios', data.total_users, ''],
            ['Activos (30d)', data.active_last_30_days, 'green'],
            ['En linea ahora', data.online_now, 'purple'],
            ['Inactivos (+30d)', data.inactive_over_30_days, ''],
          ].map(([label, value, cls]) => (
            <div key={label} className="stat-card">
              <div className="stat-label">{label}</div>
              <div className={`stat-value ${cls}`}>{value}</div>
            </div>
          ))}
        </div>
      )}

      <div className="card" style={{ maxWidth: 420 }}>
        <div className="card-title">Tasa de cambio COP/USD</div>
        {rate && (
          <div style={{ marginBottom: 16, padding: '12px 16px', background: 'rgba(109,40,217,0.2)', borderRadius: 10, border: '1px solid rgba(139,92,246,0.25)' }}>
            <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13 }}>Tasa actual: </span>
            <strong style={{ fontSize: 20, color: '#fff' }}>${Number(rate.cop_per_usd).toLocaleString('es-CO')}</strong>
            <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}> COP / 1 USD</span>
          </div>
        )}
        {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}
        <form onSubmit={updateRate}>
          <div className="form-group">
            <label className="form-label">Nueva tasa (COP por 1 USD)</label>
            <input type="number" min="1" className="form-input" value={rateForm.cop_per_usd} onChange={e => setRateForm({ cop_per_usd: e.target.value })} required placeholder="4200" />
          </div>
          <button type="submit" className="btn btn-primary">Actualizar tasa</button>
        </form>
      </div>
    </div>
  );
}
