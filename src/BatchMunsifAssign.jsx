import React, { useState } from 'react';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getLoftDate } from './tournamentUtils.js';

export default function BatchMunsifAssign({ tournament }) {
  const db = getFirestore();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState({});
  const [batchDate, setBatchDate] = useState(tournament.matchDate || '');
  const [munsifs, setMunsifs] = useState({});

  const lofts = tournament.lofts || [];
  if (!lofts.length) return null;

  const toggleLoft = (id) => setSelected({ ...selected, [id]: !selected[id] });
  const setMunsifField = (id, key, val) => {
    setMunsifs({ ...munsifs, [id]: { ...(munsifs[id] || {}), [key]: val } });
  };

  const applyBatch = async (e) => {
    e.preventDefault();
    const chosenIds = Object.keys(selected).filter((id) => selected[id]);
    if (!chosenIds.length) return alert('Select at least one loft checkbox.');
    if (!batchDate) return alert('Choose a Flight Date inside the tournament range.');

    const updated = lofts.map((l) => {
      if (!selected[l.id]) return l;
      const entry = munsifs[l.id] || {};
      return {
        ...l,
        flightDate: batchDate,
        rescheduledDate: '',
        munsif: (entry.name ?? l.munsif ?? '').trim(),
        munsifId: (entry.uid ?? l.munsifId ?? '').trim()
      };
    });
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: updated });
    setSelected({});
    setOpen(false);
  };

  return (
    <div style={s.card}>
      <button style={open ? s.logoutBtn : s.darkBtn} onClick={() => setOpen(!open)}>
        {open ? 'Close Batch Munsif Selector' : '📋 Select Lofts & Assign Munsifs (Range Schedule)'}
      </button>
      {open && (
        <form onSubmit={applyBatch} style={{ marginTop: '10px' }}>
          <div style={{ marginBottom: '8px' }}>
            <label style={s.label}>Batch Flight Date ({tournament.matchDate} → {tournament.matchEndDate || tournament.matchDate}) *</label>
            <input type="date" min={tournament.matchDate} max={tournament.matchEndDate || tournament.matchDate} style={s.input} value={batchDate} onChange={(e) => setBatchDate(e.target.value)} required />
          </div>
          {lofts.map((l) => (
            <div key={l.id} style={{ padding: '6px', borderBottom: '1px solid #e2e8f0', background: selected[l.id] ? '#ecfdf5' : '#fff' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' }}>
                <input type="checkbox" checked={Boolean(selected[l.id])} onChange={() => toggleLoft(l.id)} />
                <span>Form #{l.serialNo || '01'} — {l.loftName} ({l.district || '-'})</span>
                <span style={{ marginLeft: 'auto', fontSize: '11px', color: '#0369a1' }}>{getLoftDate(tournament, l) || 'Unscheduled'}</span>
              </label>
              {selected[l.id] && (
                <div style={{ ...s.row, marginTop: '6px' }}>
                  <input style={s.input} placeholder="Munsif Name *" value={munsifs[l.id]?.name ?? l.munsif ?? ''} onChange={(e) => setMunsifField(l.id, 'name', e.target.value)} required />
                  <input style={s.input} placeholder="Munsif User ID (Email/UID) *" value={munsifs[l.id]?.uid ?? l.munsifId ?? ''} onChange={(e) => setMunsifField(l.id, 'uid', e.target.value)} required />
                </div>
              )}
            </div>
          ))}
          <button type="submit" style={{ ...s.greenBtn, marginTop: '10px' }}>✅ Save Selected Lofts & Munsifs</button>
        </form>
      )}
    </div>
  );
}
