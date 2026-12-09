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
      <h3 style={{ margin: '0 0 10px', color: '#991b1b' }}>Missing / Lost Pigeons Report ({missing.length})</h3>
      {missing.length === 0 ? (
        <div style={{ color: '#64748b', fontSize: 13 }}>All released pigeons have returned safely!</div>
      ) : (
        missing.map((m) => (
          <div key={m.id} style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderTop: '1px solid #e2e8f0', flexWrap: 'wrap', gap: 6 }}>
            <div>
              <strong>{m.pigeonName}</strong>{' '}
              <span style={{ padding: '2px 7px', borderRadius: 10, fontSize: 11, fontWeight: 700, background: m.missingReason === 'Taken by Falcon' ? '#fee2e2' : '#fef3c7', color: m.missingReason === 'Taken by Falcon' ? '#b91c1c' : '#92400e' }}>
                {m.missingReason === 'Taken by Falcon' ? '🦅 Taken by Falcon' : '⏳ Not Coming Back'}
              </span>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{m.date} at {m.startTime} • {daysAway(m.date)}</div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {m.missingReason !== 'Taken by Falcon' && (
                <button style={s.greenBtn} onClick={() => updateDoc(doc(db, 'flight_logs', m.id), { status: 'RETURNED', returnedDate: todayStr })}>Came Back</button>
              )}
              <button style={s.logoutBtn} onClick={() => deleteDoc(doc(db, 'flight_logs', m.id))}>Delete</button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
