import React from 'react';
import { doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { s } from './styles.js';

export default function FlyingMissingTab({ db, missing }) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const daysAway = (d) => {
    if (!d) return '0d';
    const diff = Math.floor((new Date() - new Date(d)) / 86400000);
    return diff <= 0 ? 'Today' : `${diff}d away`;
  };

  return (
    <div style={s.card}>
      <h3 style={{ margin: '0 0 10px', color: '#991b1b' }}>Missing / Unreturned Pigeons ({missing.length})</h3>
      {missing.length === 0 ? (
        <div style={{ color: '#64748b', fontSize: 13 }}>All released pigeons have returned safely!</div>
      ) : (
        missing.map((m) => (
          <div key={m.id} style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderTop: '1px solid #e2e8f0' }}>
            <div><strong>{m.pigeonName}</strong> <span style={{ fontSize: 12, color: '#64748b' }}>({m.date} at {m.startTime} • {daysAway(m.date)})</span></div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button style={s.greenBtn} onClick={() => updateDoc(doc(db, 'flight_logs', m.id), { status: 'RETURNED', returnedDate: todayStr })}>Came Back</button>
              <button style={s.logoutBtn} onClick={() => deleteDoc(doc(db, 'flight_logs', m.id))}>Delete</button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
