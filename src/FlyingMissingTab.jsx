import React from 'react';
import { doc, updateDoc, deleteDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { s } from './styles.js';

export default function FlyingMissingTab({ db, uid, missing }) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const daysAway = (d) => (!d ? '0d' : Math.max(0, Math.floor((new Date() - new Date(d)) / 86400000)) + 'd away');

  const deleteBird = async (m) => {
    if (!window.confirm(`Delete "${m.pigeonName}" permanently from Missing & Flying Loft?`)) return;
    await deleteDoc(doc(db, 'flight_logs', m.id));
    if (uid) {
      const snap = await getDocs(query(collection(db, 'flying_pigeons'), where('loftId', '==', uid), where('name', '==', m.pigeonName)));
      await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
    }
  };

  return (
    <div style={s.card}>
      <h3 style={{ margin: '0 0 10px', color: '#991b1b' }}>3. Missing / Lost Pigeons ({missing.length})</h3>
      {missing.length === 0 ? (
        <div style={{ color: '#64748b', fontSize: 13 }}>All released pigeons have returned safely!</div>
      ) : (
        missing.map((m) => {
          const isFalcon = m.missingReason === 'Falcon' || m.missingReason === 'Taken by Falcon';
          return (
            <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', marginBottom: 8, marginLeft: 4, borderRadius: 8, background: isFalcon ? '#fef2f2' : '#fffbeb', border: '1px solid #cbd5e1', borderLeft: `4px solid ${isFalcon ? '#dc2626' : '#d97706'}`, gap: 6 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{isFalcon ? '🦅' : '⏳'} {m.pigeonName}</div>
                <div style={{ fontSize: 11, color: '#475569', paddingLeft: 18 }}>
                  {isFalcon ? 'Falcon' : 'Pending'} • {m.date} ({m.startTime} • {daysAway(m.date)})
                </div>
              </div>
              <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                {!isFalcon && <button style={{ ...s.greenBtn, padding: '5px 8px', fontSize: 11 }} onClick={() => updateDoc(doc(db, 'flight_logs', m.id), { status: 'RETURNED', returnedDate: todayStr })}>Came Back</button>}
                <button style={{ ...s.logoutBtn, padding: '5px 8px', fontSize: 11 }} onClick={() => deleteBird(m)}>🗑️ Delete Bird</button>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
