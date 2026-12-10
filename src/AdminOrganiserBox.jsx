import React, { useState, useEffect } from 'react';
import { getFirestore, collection, doc, updateDoc, deleteDoc, onSnapshot, query, where, getDocs } from 'firebase/firestore';
import { s } from './styles.js';

export default function AdminOrganiserBox() {
  const db = getFirestore();
  const [requests, setRequests] = useState([]);
  const [organisers, setOrganisers] = useState([]);
  const [manualEmail, setManualEmail] = useState('');
  const [quota, setQuota] = useState(1);

  useEffect(() => {
    const u1 = onSnapshot(collection(db, 'organiser_requests'), (snap) => {
      setRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((r) => r.status === 'pending'));
    });
    const u2 = onSnapshot(collection(db, 'users'), (snap) => {
      setOrganisers(snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((u) => u.isOrganiser));
    });
    return () => { u1(); u2(); };
  }, [db]);

  const setUserQuota = async (email, uid, count) => {
    const byMail = await getDocs(query(collection(db, 'users'), where('email', '==', (email || '').toLowerCase())));
    const payload = { isOrganiser: count > 0, tournamentsAllowed: Number(count) };
    if (!byMail.empty) await Promise.all(byMail.docs.map((d) => updateDoc(doc(db, 'users', d.id), payload)));
    else if (uid) await updateDoc(doc(db, 'users', uid), payload);
  };

  const approve = async (req) => {
    const count = Number(window.prompt(`How many tournaments can "${req.fullName}" organise? (Type 999 for Unlimited)`, '1'));
    if (!count || count < 1) return;
    await setUserQuota(req.email, req.uid, count);
    await updateDoc(doc(db, 'organiser_requests', req.id), { status: 'approved', tournamentsAllowed: count });
    alert(`✅ Approved ${req.fullName} for ${count === 999 ? 'Unlimited' : count} tournament(s)!`);
  };

  const approveByEmail = async (e) => {
    e.preventDefault();
    const clean = manualEmail.trim().toLowerCase();
    if (!clean) return;
    const snap = await getDocs(query(collection(db, 'users'), where('email', '==', clean)));
    if (snap.empty) return alert('User not found! Ask them to create an account first.');
    await setUserQuota(clean, null, Number(quota));
    alert(`✅ Granted ${quota === 999 ? 'Unlimited' : quota} tournament(s) to ${clean}!`);
    setManualEmail('');
  };

  return (
    <section style={{ ...s.card, marginBottom: 16, borderColor: '#0284c7', background: '#f0f9ff' }}>
      <h3 style={{ margin: '0 0 8px', fontSize: 15, color: '#0369a1' }}>🏆 Organiser Control & Limits ({requests.length} Pending)</h3>
      <form onSubmit={approveByEmail} style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
        <input type="email" placeholder="Organiser Gmail..." value={manualEmail} onChange={(e) => setManualEmail(e.target.value)} style={{ ...s.input, flex: 2, background: '#fff', color: '#0f172a' }} required />
        <select value={quota} onChange={(e) => setQuota(Number(e.target.value))} style={{ ...s.input, flex: 1, background: '#fff', color: '#0f172a' }}>
          <option value={1}>1 Tourney</option>
          <option value={2}>2 Tourneys</option>
          <option value={3}>3 Tourneys</option>
          <option value={5}>5 Tourneys</option>
          <option value={999}>Unlimited</option>
        </select>
        <button type="submit" style={{ ...s.greenBtn, padding: '8px 12px', fontSize: 12 }}>Grant</button>
      </form>

      {requests.map((r) => (
        <div key={r.id} style={{ padding: 10, background: '#fff', borderRadius: 8, border: '1px solid #bae6fd', marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ fontSize: 12 }}>
            <strong>{r.fullName}</strong> ({r.clubName}) • 📞 {r.phone} • ✉️ {r.email}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" onClick={() => approve(r)} style={{ ...s.greenBtn, padding: '6px 10px', fontSize: 12 }}>✅ Approve & Set Limit</button>
            <button type="button" onClick={() => deleteDoc(doc(db, 'organiser_requests', r.id))} style={{ ...s.logoutBtn, padding: '6px 10px', fontSize: 12 }}>✕</button>
          </div>
        </div>
      ))}

      {organisers.length > 0 && (
        <div style={{ marginTop: 8, borderTop: '1px solid #bae6fd', paddingTop: 8 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#0369a1', marginBottom: 6 }}>Active Organisers & Remaining Limits:</div>
          {organisers.map((o) => (
            <div key={o.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, padding: '6px 8px', background: '#fff', borderRadius: 6, marginBottom: 4 }}>
              <span>{o.email} — <strong>{o.tournamentsAllowed >= 999 ? 'Unlimited' : `${o.tournamentsAllowed ?? 0} left`}</strong></span>
              <div style={{ display: 'flex', gap: 4 }}>
                <button type="button" onClick={() => setUserQuota(o.email, o.id, (o.tournamentsAllowed || 0) + 1)} style={{ ...s.greenBtn, padding: '3px 8px', fontSize: 11 }}>+1</button>
                <button type="button" onClick={() => setUserQuota(o.email, o.id, 0)} style={{ ...s.logoutBtn, padding: '3px 8px', fontSize: 11 }}>Revoke</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
