import React, { useState, useEffect } from 'react';
import { getFirestore, collection, doc, updateDoc, deleteDoc, onSnapshot, query, where, getDocs } from 'firebase/firestore';
import { s } from './styles.js';

export default function AdminOrganiserBox() {
  const db = getFirestore();
  const [requests, setRequests] = useState([]);
  const [manualEmail, setManualEmail] = useState('');

  useEffect(() => {
    return onSnapshot(collection(db, 'organiser_requests'), (snap) => {
      setRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((r) => r.status === 'pending'));
    }, (err) => alert('Organiser read error: ' + err.message));
  }, [db]);

  const approve = async (req) => {
    if (!window.confirm(`Approve "${req.fullName}" (${req.clubName}) to organise tournaments?`)) return;
    try {
      const byMail = await getDocs(query(collection(db, 'users'), where('email', '==', (req.email || '').toLowerCase())));
      if (!byMail.empty) {
        await Promise.all(byMail.docs.map((d) => updateDoc(doc(db, 'users', d.id), { isOrganiser: true })));
      } else {
        await updateDoc(doc(db, 'users', req.uid), { isOrganiser: true });
      }
      await updateDoc(doc(db, 'organiser_requests', req.id), { status: 'approved' });
      alert(`✅ Approved! ${req.fullName} can now organise tournaments.`);
    } catch (err) {
      alert('Approve failed (check Firestore role=admin): ' + err.message);
    }
  };

  const approveByEmail = async (e) => {
    e.preventDefault();
    const clean = manualEmail.trim().toLowerCase();
    if (!clean) return;
    try {
      const snap = await getDocs(query(collection(db, 'users'), where('email', '==', clean)));
      if (snap.empty) return alert('User not found! Ask them to create an account first.');
      await Promise.all(snap.docs.map((d) => updateDoc(doc(db, 'users', d.id), { isOrganiser: true })));
      alert(`✅ Approved! ${clean} can now organise tournaments.`);
      setManualEmail('');
    } catch (err) { alert('Error: ' + err.message); }
  };

  const reject = async (req) => {
    if (!window.confirm(`Reject and remove request from "${req.fullName}"?`)) return;
    await deleteDoc(doc(db, 'organiser_requests', req.id));
  };

  return (
    <section style={{ ...s.card, marginBottom: 16, borderColor: '#0284c7', background: '#f0f9ff' }}>
      <h3 style={{ margin: '0 0 8px', fontSize: 15, color: '#0369a1' }}>
        🏆 Organiser Approvals ({requests.length} Pending)
      </h3>
      <form onSubmit={approveByEmail} style={{ display: 'flex', gap: 6, marginBottom: requests.length ? 10 : 0 }}>
        <input type="email" placeholder="Approve organiser by Gmail..." value={manualEmail} onChange={(e) => setManualEmail(e.target.value)} style={{ ...s.input, background: '#fff', color: '#0f172a' }} required />
        <button type="submit" style={{ ...s.greenBtn, padding: '8px 12px', fontSize: 12 }}>Approve</button>
      </form>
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
