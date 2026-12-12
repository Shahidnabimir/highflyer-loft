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

  const todayStr = new Date().toISOString().slice(0, 10);
  const isLoftLocked = (l) => {
    const activeDate = getLoftDate(tournament, l);
    const hasMunsif = Boolean((l.munsif || '').trim() || (l.munsifId || '').trim());
    const isMatchStarted = Boolean(activeDate && todayStr >= activeDate);
    return Boolean(l.birdsLocked || hasMunsif || isMatchStarted);
  };

  const toggleLoft = (l) => {
    if (isLoftLocked(l)) return;
    setSelected({ ...selected, [l.id]: !selected[l.id] });
  };

  const setMunsifField = (id, key, val) => {
    setMunsifs({ ...munsifs, [id]: { ...(munsifs[id] || {}), [key]: val } });
  };

  const applyBatch = async (e) => {
    e.preventDefault();
    const chosenIds = Object.keys(selected).filter((id) => selected[id]);
    if (!chosenIds.length) return alert('Select at least one unlocked loft checkbox.');
    if (!batchDate) return alert('Choose a Flight Date inside the tournament range.');

    const updated = lofts.map((l) => {
      if (!selected[l.id] || isLoftLocked(l)) return l;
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
    <div style={{ ...s.card, padding: '12px', color: '#0f172a', borderLeft: '4px solid #1e3a8a' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <div>
          <strong style={{ fontSize: '14px', color: '#0f172a' }}>🛡️ Munsif & Flight Schedule</strong>
          <div style={{ fontSize: '11px', color: '#64748b' }}>Assign flight dates & Munsifs for multiple lofts at once</div>
        </div>
        <button
          type="button"
          style={open
            ? { padding: '8px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f1f5f9', color: '#0f172a', fontWeight: 700, fontSize: '12px', cursor: 'pointer' }
            : { ...s.darkBtn, width: 'auto', padding: '8px 14px', fontSize: '12px', background: '#1e3a8a', color: '#fff' }}
          onClick={() => setOpen(!open)}
        >
          {open ? '✕ Close Selector' : '📋 Assign Munsifs'}
        </button>
      </div>

      {open && (
        <form onSubmit={applyBatch} style={{ marginTop: '12px', borderTop: '1px solid #e2e8f0', paddingTop: '12px' }}>
          <div style={{ marginBottom: '8px' }}>
            <label style={s.label}>Batch Flight Date ({tournament.matchDate} → {tournament.matchEndDate || tournament.matchDate}) *</label>
            <input type="date" min={tournament.matchDate} max={tournament.matchEndDate || tournament.matchDate} style={s.input} value={batchDate} onChange={(e) => setBatchDate(e.target.value)} required />
          </div>
          {lofts.map((l) => {
            const locked = isLoftLocked(l);
            return (
              <div key={l.id} style={{ padding: '8px', borderBottom: '1px solid #e2e8f0', background: locked ? '#f8fafc' : selected[l.id] ? '#ecfdf5' : '#fff', opacity: locked ? 0.8 : 1 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '13px', color: '#0f172a', cursor: locked ? 'not-allowed' : 'pointer' }}>
                  <input type="checkbox" disabled={locked} checked={Boolean(selected[l.id])} onChange={() => toggleLoft(l)} />
                  <span>Form #{l.serialNo || '01'} — {l.loftName} ({l.district || '-'})</span>
                  <span style={{ marginLeft: 'auto', fontSize: '11px', color: locked ? '#92400e' : '#0369a1' }}>
                    {locked ? `🔒 Locked (${l.munsif || getLoftDate(tournament, l)})` : (getLoftDate(tournament, l) || 'Unscheduled')}
                  </span>
                </label>
                {!locked && selected[l.id] && (
                  <div style={{ ...s.row, marginTop: '6px' }}>
                    <input style={s.input} placeholder="Munsif Name *" value={munsifs[l.id]?.name ?? l.munsif ?? ''} onChange={(e) => setMunsifField(l.id, 'name', e.target.value)} required />
                    <input style={s.input} placeholder="Munsif User ID (Email/UID) *" value={munsifs[l.id]?.uid ?? l.munsifId ?? ''} onChange={(e) => setMunsifField(l.id, 'uid', e.target.value)} required />
                  </div>
                )}
              </div>
            );
          })}
          <button type="submit" style={{ ...s.greenBtn, marginTop: '10px' }}>✅ Save Selected Lofts & Munsifs</button>
        </form>
      )}
    </div>
  );
}
