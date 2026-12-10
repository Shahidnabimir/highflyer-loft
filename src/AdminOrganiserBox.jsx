import React, { useState, useEffect } from 'react';
import { getFirestore, collection, doc, updateDoc, deleteDoc, onSnapshot } from 'firebase/firestore';
import { s } from './styles.js';

export default function AdminOrganiserBox() {
  const db = getFirestore();
  const [requests, setRequests] = useState([]);

  useEffect(() => {
    return onSnapshot(collection(db, 'organiser_requests'), (snap) => {
      setRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((r) => r.status === 'pending'));
    });
  }, [db]);

  const approve = async (req) => {
    if (!window.confirm(`Approve "${req.fullName}" (${req.clubName}) to organise tournaments?`)) return;
    await updateDoc(doc(db, 'users', req.uid), { isOrganiser: true });
    await updateDoc(doc(db, 'organiser_requests', req.id), { status: 'approved' });
    alert(`Approved! ${req.fullName} can now organise tournaments.`);
  };

  const reject = async (req) => {
    if (!window.confirm(`Reject and remove request from "${req.fullName}"?`)) return;
    await deleteDoc(doc(db, 'organiser_requests', req.id));
  };

  if (requests.length === 0) return null;

  return (
    <section style={{ ...s.card, marginBottom: 16, borderColor: '#0284c7', background: '#f0f9ff' }}>
      <h3 style={{ margin: '0 0 10px', fontSize: 15, color: '#0369a1' }}>
        🏆 Pending Organiser Requests ({requests.length})
      </h3>
      <div style={{ display: 'grid', gap: 8 }}>
        {requests.map((r) => (
          <div key={r.id} style={{ padding: 10, background: '#fff', borderRadius: 8, border: '1px solid #bae6fd', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ fontSize: 12 }}>
              <strong style={{ fontSize: 14, color: '#0f172a' }}>{r.fullName}</strong> — <span style={{ color: '#0369a1', fontWeight: 700 }}>{r.clubName}</span>
              <div style={{ color: '#475569', marginTop: 2 }}>📍 {r.city} | 📞 {r.phone} | ✉️ {r.email}</div>
              {r.notes && <div style={{ color: '#64748b', marginTop: 2 }}>Note: {r.notes}</div>}
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" onClick={() => approve(r)} style={{ ...s.greenBtn, padding: '6px 10px', fontSize: 12 }}>✅ Approve</button>
              <button type="button" onClick={() => reject(r)} style={{ ...s.logoutBtn, padding: '6px 10px', fontSize: 12 }}>✕ Reject</button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
