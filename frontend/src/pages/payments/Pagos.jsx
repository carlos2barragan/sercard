import { useState } from 'react';
import Keys from './Keys';
import Transfer from './Transfer';

const SUBTABS = ['Llaves de pago', 'Transferir'];

export default function Pagos() {
  const [tab, setTab] = useState(0);
  return (
    <div>
      <div className="page-header">
        <div className="page-title">Pagos</div>
      </div>
      <div className="subtabs">
        {SUBTABS.map((t, i) => (
          <button key={t} className={`subtab${tab === i ? ' active' : ''}`} onClick={() => setTab(i)}>{t}</button>
        ))}
      </div>
      {tab === 0 && <Keys />}
      {tab === 1 && <Transfer />}
    </div>
  );
}
