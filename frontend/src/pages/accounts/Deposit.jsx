import { useState } from 'react';
import api from '../../api/client';

const TYPES = [
  { value: 'DEPOSIT_ATM', label: 'Cajero automatico' },
  { value: 'DEPOSIT_BANK', label: 'Consignacion bancaria' },
  { value: 'DEPOSIT_DIRECT', label: 'Deposito directo (simulacion)' },
];

export default function Deposit() {
  const [form, setForm] = useState({ amount: '', deposit_type: 'DEPOSIT_DIRECT', atm_code: '', bank_account_number: '' });
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(false);

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault(); setMsg(null); setLoading(true);
    try {
      const { data } = await api.post('/accounts/deposit/', form);
      const fmt = (n) => `$${Number(n).toLocaleString('es-CO', { minimumFractionDigits: 2 })}`;
      setMsg({ type: 'success', text: `${data.detail} Nuevo saldo: ${fmt(data.new_balance)}` });
      setForm({ amount: '', deposit_type: 'DEPOSIT_DIRECT', atm_code: '', bank_account_number: '' });
    } catch (err) {
      const d = err.response?.data;
      setMsg({ type: 'error', text: d ? Object.values(d).flat().join(' ') : 'Error al depositar.' });
    } finally { setLoading(false); }
  };

  return (
    <div>
      <div className="card" style={{ maxWidth: 480 }}>
        <div className="card-title">Realizar deposito</div>
        {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}
        <form onSubmit={submit}>
          <div className="form-group">
            <label className="form-label">Tipo de deposito</label>
            <select name="deposit_type" className="form-input" value={form.deposit_type} onChange={handle}>
              {TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Monto (COP)</label>
            <input name="amount" type="number" min="1" className="form-input" value={form.amount} onChange={handle} required placeholder="50000" />
          </div>
          {form.deposit_type === 'DEPOSIT_ATM' && (
            <div className="form-group">
              <label className="form-label">Codigo del cajero</label>
              <input name="atm_code" className="form-input" value={form.atm_code} onChange={handle} placeholder="ATM-12345" />
            </div>
          )}
          {form.deposit_type === 'DEPOSIT_BANK' && (
            <div className="form-group">
              <label className="form-label">Numero de cuenta bancaria</label>
              <input name="bank_account_number" className="form-input" value={form.bank_account_number} onChange={handle} placeholder="123456789" />
            </div>
          )}
          <button type="submit" className="btn btn-success w-full mt-2" disabled={loading}>
            {loading ? 'Procesando...' : 'Realizar deposito'}
          </button>
        </form>
      </div>
    </div>
  );
}
