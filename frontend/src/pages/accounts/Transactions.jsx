import { useEffect, useState } from 'react';
import api from '../../api/client';

const TYPE_LABELS = {
  DEPOSIT_ATM: 'Cajero', DEPOSIT_BANK: 'Consignacion', DEPOSIT_DIRECT: 'Deposito directo',
  TRANSFER_OUT: 'Envio', TRANSFER_IN: 'Recibido', CAJITA_IN: 'A cajita', CAJITA_OUT: 'De cajita',
};
const isIn = (t) => ['DEPOSIT_ATM','DEPOSIT_BANK','DEPOSIT_DIRECT','TRANSFER_IN','CAJITA_OUT'].includes(t.transaction_type);

export default function Transactions() {
  const [txs, setTxs] = useState([]);
  const [period, setPeriod] = useState('today');
  const [loading, setLoading] = useState(true);

  const load = (p) => {
    setLoading(true);
    api.get(`/accounts/transactions/?period=${p}`).then(r => { setTxs(r.data); setLoading(false); });
  };

  useEffect(() => { load(period); }, [period]);

  const fmt = (n) => `$${Number(n).toLocaleString('es-CO', { minimumFractionDigits: 2 })}`;

  return (
    <div>
      <div className="tabs">
        <button className={`tab${period === 'today' ? ' active' : ''}`} onClick={() => setPeriod('today')}>Hoy</button>
        <button className={`tab${period === '7days' ? ' active' : ''}`} onClick={() => setPeriod('7days')}>Ultimos 7 dias</button>
      </div>
      <div className="card">
        {loading ? <div className="empty">Cargando...</div> : txs.length === 0 ? (
          <div className="empty">Sin transacciones en este periodo</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Fecha</th><th>Tipo</th><th>Descripcion</th><th>Monto</th><th>Estado</th></tr></thead>
              <tbody>
                {txs.map(t => (
                  <tr key={t.id}>
                    <td style={{ color:'rgba(255,255,255,0.4)', fontSize:12 }}>{new Date(t.created_at).toLocaleString('es-CO')}</td>
                    <td><span className="badge badge-blue">{TYPE_LABELS[t.transaction_type] || t.transaction_type}</span></td>
                    <td style={{ color:'rgba(255,255,255,0.5)', fontSize:13 }}>{t.description || '—'}</td>
                    <td className={isIn(t) ? 'amount-in' : 'amount-out'}>{isIn(t)?'+':'-'}{fmt(t.amount)}</td>
                    <td><span className={`badge ${t.status==='COMPLETED'?'badge-green':'badge-yellow'}`}>{t.status}</span></td>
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
