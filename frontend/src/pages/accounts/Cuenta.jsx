import { useState } from 'react';
import Balance from './Balance';
import Deposit from './Deposit';
import Transactions from './Transactions';

const SUBTABS = ['Saldo', 'Depositar', 'Transacciones'];

export default function Cuenta() {
  const [tab, setTab] = useState(0);
  return (
    <div>
      <div className="page-header">
        <div className="page-title">Cuenta</div>
      </div>
      <div className="subtabs">
        {SUBTABS.map((t, i) => (
          <button key={t} className={`subtab${tab === i ? ' active' : ''}`} onClick={() => setTab(i)}>{t}</button>
        ))}
      </div>
      {tab === 0 && <Balance />}
      {tab === 1 && <Deposit />}
      {tab === 2 && <Transactions />}
    </div>
  );
}
