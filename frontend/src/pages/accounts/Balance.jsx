import { useEffect, useState } from 'react';
import api from '../../api/client';

export default function Balance() {
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { api.get('/accounts/balance/').then(r => { setAccount(r.data); setLoading(false); }); }, []);

  const fmt = (n) => `$${Number(n).toLocaleString('es-CO', { minimumFractionDigits: 2 })}`;

  return (
    <div>
      {loading ? <div className="empty">Cargando...</div> : account && (
        <div style={{
          background: 'linear-gradient(135deg, rgba(109,40,217,0.5) 0%, rgba(79,70,229,0.4) 50%, rgba(236,72,153,0.25) 100%)',
          border: '1px solid rgba(139,92,246,0.35)', borderRadius: 24, padding: '44px 48px',
          maxWidth: 480, position: 'relative', overflow: 'hidden', backdropFilter: 'blur(20px)',
          boxShadow: '0 24px 64px rgba(0,0,0,0.5), 0 0 80px rgba(109,40,217,0.2)',
        }}>
          <div style={{ position:'absolute', top:0, left:0, right:0, height:1, background:'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)' }} />
          <div style={{ position:'absolute', top:-50, right:-50, width:180, height:180, background:'radial-gradient(circle, rgba(236,72,153,0.25) 0%, transparent 70%)', borderRadius:'50%' }} />
          <div style={{ position:'relative', zIndex:1 }}>
            <div style={{ fontSize:12, fontWeight:700, color:'rgba(255,255,255,0.5)', textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:12 }}>Saldo disponible</div>
            <div style={{ fontSize:58, fontWeight:900, color:'#fff', letterSpacing:'-2px', lineHeight:1, marginBottom:24, textShadow:'0 4px 24px rgba(109,40,217,0.5)' }}>{fmt(account.balance)}</div>
            <div style={{ display:'flex', alignItems:'center', gap:10, background:'rgba(255,255,255,0.08)', borderRadius:12, padding:'12px 18px', border:'1px solid rgba(255,255,255,0.1)', width:'fit-content' }}>
              <span style={{ fontSize:12, color:'rgba(255,255,255,0.5)' }}>N. de cuenta</span>
              <span style={{ fontFamily:'monospace', fontWeight:700, fontSize:14, color:'#fff', letterSpacing:'1px' }}>{account.account_number}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
