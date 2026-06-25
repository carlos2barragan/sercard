import { useState } from 'react';
import api from '../../api/client';

export default function Transfer() {
  const [step, setStep] = useState(1);
  const [lookup, setLookup] = useState({ key_type: 'EMAIL', key_value: '' });
  const [recipient, setRecipient] = useState(null);
  const [form, setForm] = useState({ key_type: '', key_value: '', amount: '', pin: '', description: '' });
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(false);

  const findRecipient = async (e) => {
    e.preventDefault(); setMsg(null); setLoading(true);
    try {
      const { data } = await api.post('/payments/lookup/', lookup);
      setRecipient(data);
      setForm({ ...form, key_type: lookup.key_type, key_value: lookup.key_value });
      setStep(2);
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.detail || 'Destinatario no encontrado.' });
    } finally { setLoading(false); }
  };

  const transfer = async (e) => {
    e.preventDefault(); setMsg(null); setLoading(true);
    try {
      await api.post('/payments/transfer/', form);
      setMsg({ type: 'success', text: 'Transferencia realizada exitosamente.' });
      setStep(1); setRecipient(null);
      setLookup({ key_type: 'EMAIL', key_value: '' });
      setForm({ key_type: '', key_value: '', amount: '', pin: '', description: '' });
    } catch (err) {
      const d = err.response?.data;
      setMsg({ type: 'error', text: d?.detail || Object.values(d || {}).flat().join(' ') || 'Error.' });
    } finally { setLoading(false); }
  };

  const fmt = (n) => n ? `$${Number(n).toLocaleString('es-CO', { minimumFractionDigits: 2 })}` : '';

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <div className="page-sub">Envia dinero a otro usuario de SerCard</div>
      </div>

      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      {step === 1 && (
        <div className="card" style={{ maxWidth: 460 }}>
          <div className="card-title">Paso 1 — Buscar destinatario</div>
          <form onSubmit={findRecipient}>
            <div className="form-group">
              <label className="form-label">Tipo de llave</label>
              <select className="form-input" value={lookup.key_type} onChange={e => setLookup({ ...lookup, key_type: e.target.value })}>
                {['EMAIL','PHONE','CEDULA','ALIAS'].map(k => <option key={k}>{k}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Llave del destinatario</label>
              <input className="form-input" value={lookup.key_value} onChange={e => setLookup({ ...lookup, key_value: e.target.value })} required placeholder="correo, telefono, cedula..." />
            </div>
            <button type="submit" className="btn btn-primary w-full" disabled={loading}>
              {loading ? 'Buscando...' : 'Buscar destinatario'}
            </button>
          </form>
        </div>
      )}

      {step === 2 && recipient && (
        <div className="card" style={{ maxWidth: 460 }}>
          <div className="card-title">Paso 2 — Confirmar transferencia</div>
          <div style={{ background: 'rgba(109,40,217,0.2)', border: '1px solid rgba(139,92,246,0.3)', borderRadius: 12, padding: '16px 18px', marginBottom: 20 }}>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Destinatario</div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>{recipient.name}</div>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', marginTop: 2 }}>{recipient.key_value}</div>
          </div>
          <form onSubmit={transfer}>
            <div className="form-group">
              <label className="form-label">Monto (COP)</label>
              <input type="number" min="1" className="form-input" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} required placeholder="50000" />
            </div>
            <div className="form-group">
              <label className="form-label">Descripcion (opcional)</label>
              <input className="form-input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Pago de..." />
            </div>
            <div className="form-group">
              <label className="form-label">PIN de seguridad</label>
              <input type="password" maxLength={4} className="form-input" value={form.pin} onChange={e => setForm({ ...form, pin: e.target.value })} required placeholder="••••" />
            </div>
            <div className="flex gap-2 flex-end">
              <button type="button" className="btn btn-secondary" onClick={() => setStep(1)}>Atras</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Enviando...' : `Transferir${form.amount ? ' ' + fmt(form.amount) : ''}`}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
