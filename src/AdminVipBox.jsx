import React, { useState, useEffect } from 'react';
import { getFirestore, doc, setDoc, onSnapshot, arrayUnion, arrayRemove } from 'firebase/firestore';
import { s } from './styles.js';

export default function AdminVipBox() {
  const db = getFirestore();
  const [email, setEmail] = useState('');
  const [vipList, setVipList] = useState([]);
  const vipRef = doc(db, 'settings', 'vip_access');

  useEffect(() => {
    return onSnapshot(vipRef, (snap) => {
      setVipList(snap.exists() ? snap.data().emails || [] : []);
    });
  }, [db]);

  const addVip = async (e) => {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!clean || !clean.includes('@')) return alert('Enter a valid Gmail address.');
    try {
      await setDoc(vipRef, { emails: arrayUnion(clean) }, { merge: true });
      setEmail('');
    } catch (err) {
      alert('Failed to add VIP Gmail: ' + err.message);
    }
  };

  const removeVip = async (target) => {
    if (!window.confirm(`Remove free access for ${target}?`)) return;
    await setDoc(vipRef, { emails: arrayRemove(target) }, { merge: true });
  };

  return (
    <div style={{ ...s.card, borderLeft: '4px solid #059669', marginBottom: 14 }}>
      <h3 style={{ margin: '0 0 8px', color: '#064e3b' }}>🎁 Free VIP Gmail Access ({vipList.length})</h3>
      <form onSubmit={addVip} style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
        <input type="email" placeholder="Enter Gmail (e.g. friend@gmail.com)..." value={email} onChange={(e) => setEmail(e.target.value)} style={s.input} required />
        <button type="submit" style={s.greenBtn}>+ Add Free Gmail</button>
      </form>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {vipList.length === 0 && <span style={{ fontSize: 12, color: '#64748b' }}>No dynamic VIP Gmails added yet.</span>}
        {vipList.map((g) => (
          <span key={g} style={{ padding: '4px 10px', borderRadius: 14, background: '#ecfdf5', border: '1px solid #86efac', color: '#065f46', fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {g}
            <button type="button" onClick={() => removeVip(g)} style={{ border: 'none', background: 'none', color: '#dc2626', fontWeight: 800, cursor: 'pointer', padding: 0 }}>×</button>
          </span>
        ))}
      </div>
    </div>
  );
}
