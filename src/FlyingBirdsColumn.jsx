import React, { useState } from 'react';
import { collection, addDoc, deleteDoc, doc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { s } from './styles.js';
import { getBabies, getAgeDays } from './pedigree.js';

export default function FlyingBirdsColumn({ db, uid, birds, pairs, onPickBird }) {
  const [single, setSingle] = useState('');
  const [bulk, setBulk] = useState('');
  const [showBulk, setShowBulk] = useState(false);
  const [search, setSearch] = useState('');

  const addSingle = async (e) => {
    e.preventDefault();
    if (!single.trim()) return;
    if (!uid) return alert('Loading account—try again in 1 second.');
    try {
      await addDoc(collection(db, 'flying_pigeons'), { loftId: uid, name: single.trim(), createdAt: serverTimestamp() });
      setSingle('');
    } catch (err) { alert('Could not add pigeon: ' + err.message); }
  };

  const addBulk = async () => {
    const items = bulk.split(/[\n,]+/).map((x) => x.trim()).filter(Boolean);
    if (!items.length || !uid) return alert('Paste pigeon names or ring numbers first.');
    try {
      for (let i = 0; i < items.length; i += 450) {
        const batch = writeBatch(db);
        items.slice(i, i + 450).forEach((name) => batch.set(doc(collection(db, 'flying_pigeons')), { loftId: uid, name, createdAt: serverTimestamp() }));
        await batch.commit();
      }
      setBulk(''); setShowBulk(false);
    } catch (err) { alert('Bulk add failed: ' + err.message); }
  };

  const map = new Map();
  birds.forEach((b) => b.name && map.set(b.name.toLowerCase(), { id: b.id, name: b.name, group: 'Flying Roster', canDelete: true }));
  pairs.forEach((p) => getBabies(p).forEach((b) => {
    if (!b?.name || b.promotedToBreeder || map.has(b.name.toLowerCase())) return;
    const days = getAgeDays(b.comeDate);
    const group = days === null || days <= 104 ? 'Baby Pigeon (0-104d)' : 'Adult Pigeon (>104d)';
    map.set(b.name.toLowerCase(), { id: null, name: b.name, group, canDelete: false });
  }));

  const rows = Array.from(map.values()).filter((x) => x.name.toLowerCase().includes(search.toLowerCase()));

  const removeBird = async (item) => {
    if (!item.canDelete || !item.id) return alert('Remove this bird from its Breeding Pair in Breeding Loft.');
    if (window.confirm(`Delete "${item.name}" from Flying Pigeons?`)) await deleteDoc(doc(db, 'flying_pigeons', item.id));
  };

  return (
    <section style={s.card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <h3 style={{ margin: 0 }}>All Flying, Baby & Adult Pigeons ({rows.length})</h3>
        <button type="button" onClick={() => setShowBulk(!showBulk)} style={s.darkBtn}>{showBulk ? 'Single Add' : 'Bulk Add 500+'}</button>
      </div>
      {!showBulk ? (
        <form onSubmit={addSingle} style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
          <input type="text" placeholder="Enter Pigeon Name or Ring No..." value={single} onChange={(e) => setSingle(e.target.value)} style={s.input} />
          <button type="submit" style={s.greenBtn}>+ Add</button>
        </form>
      ) : (
        <div style={{ ...s.col, marginBottom: 10 }}>
          <textarea rows={3} placeholder="Paste names/rings separated by commas or new lines..." value={bulk} onChange={(e) => setBulk(e.target.value)} style={s.input} />
          <button type="button" onClick={addBulk} style={s.greenBtn}>Import All Birds</button>
        </div>
      )}
      <input type="text" placeholder="Search pigeon name or ring..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ ...s.input, marginBottom: 10 }} />
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead><tr style={{ background: '#064e3b', color: '#fff', textAlign: 'left' }}><th style={{ padding: 8 }}>#</th><th style={{ padding: 8 }}>Pigeon Name / Ring</th><th style={{ padding: 8 }}>Category</th><th style={{ padding: 8 }}>Actions</th></tr></thead>
          <tbody>
            {rows.map((item, i) => (
              <tr key={item.name + i} style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: 8 }}>{i + 1}</td>
                <td style={{ padding: 8, fontWeight: 700 }}>{item.name}</td>
                <td style={{ padding: 8, fontSize: 12, color: '#475569' }}>{item.group}</td>
                <td style={{ padding: 8, display: 'flex', gap: 6 }}>
                  <button type="button" onClick={() => onPickBird(item.name)} style={{ ...s.greenBtn, padding: '4px 8px', fontSize: 11 }}>+ Fly</button>
                  {item.canDelete && <button type="button" onClick={() => removeBird(item)} style={{ ...s.logoutBtn, padding: '4px 8px', fontSize: 11 }}>Delete</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
