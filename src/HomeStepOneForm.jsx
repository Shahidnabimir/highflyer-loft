import React, { useState, useEffect } from 'react';
import { s } from './styles.js';

export default function HomeStepOneForm({ loft, count, hasAllBirds, onSaveStepOne, onCancel }) {
  const [munsif1, setMunsif1] = useState(loft.munsif || '');
  const [munsif2, setMunsif2] = useState(loft.munsif2 || '');
  const [birdDraft, setBirdDraft] = useState([]);
  const [doubleStampIdx, setDoubleStampIdx] = useState(
    loft.doubleStampIdx !== undefined && loft.doubleStampIdx !== null && loft.doubleStampIdx !== ''
      ? Number(loft.doubleStampIdx)
      : null
  );

  useEffect(() => {
    setMunsif1(loft.munsif || '');
    setMunsif2(loft.munsif2 || '');
    setBirdDraft(Array.from({ length: count }, (_, i) => ({
      breed: loft.pigeonList?.[i]?.breed || '',
      ring: loft.pigeonList?.[i]?.ring || '',
    })));
    setDoubleStampIdx(
      loft.doubleStampIdx !== undefined && loft.doubleStampIdx !== null && loft.doubleStampIdx !== ''
        ? Number(loft.doubleStampIdx)
        : null
    );
  }, [loft.id, count]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!munsif1.trim()) return alert('Please enter at least Munsif 1 Name.');
    if (birdDraft.some((b) => !b.breed.trim() || !b.ring.trim())) {
      return alert('Please fill Breed / Color and Ring / Mohar for all birds.');
    }
    onSaveStepOne({
      munsif: munsif1.trim(),
      munsif2: munsif2.trim(),
      pigeonList: birdDraft,
      doubleStampIdx,
    });
  };

  return (
    <form onSubmit={handleSubmit} style={{ ...s.card, borderLeft: '4px solid #1e3a8a', color: '#0f172a' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <strong style={{ fontSize: '14px', color: '#1e3a8a' }}>
          🕊️ Step 1: Assign Munsifs &amp; Add Birds — Form #{loft.serialNo} ({loft.loftName})
        </strong>
        {hasAllBirds && (
          <button type="button" style={{ ...s.logoutBtn, padding: '4px 8px', fontSize: '11px' }} onClick={onCancel}>
            ✕ Cancel
          </button>
        )}
      </div>

      {/* Permanent 2 Munsif Names */}
      <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px', padding: '8px', marginBottom: '10px' }}>
        <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#065f46', marginBottom: '6px' }}>
          🛡️ Assigned Munsifs (Saved Permanently &amp; Shown Everywhere)
        </div>
        <div style={s.row}>
          <input style={s.input} placeholder="1st Munsif Name *" value={munsif1} onChange={(e) => setMunsif1(e.target.value)} required />
          <input style={s.input} placeholder="2nd Munsif Name (Optional)" value={munsif2} onChange={(e) => setMunsif2(e.target.value)} />
        </div>
      </div>

      {/* Double Stamp Selection Info */}
      <div style={{ background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: '8px', padding: '7px 10px', marginBottom: '8px', fontSize: '11.5px', color: '#92400e', fontWeight: 700 }}>
        🏅 Double Stamp Pool (Optional): {doubleStampIdx !== null ? `Bird #${doubleStampIdx + 1} selected as Double Stamp` : 'Tap "+ Double Stamp" on 1 personal bird to enter the separate Double Stamp prize pool.'}
      </div>

      {birdDraft.map((b, i) => {
        const isDS = doubleStampIdx === i;
        return (
          <div key={i} style={{ ...s.row, marginBottom: '5px', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: '12px', minWidth: '24px' }}>#{i + 1}</span>
            <input style={s.input} placeholder="Breed / Color *" value={b.breed} onChange={(e) => { const n = [...birdDraft]; n[i] = { ...n[i], breed: e.target.value }; setBirdDraft(n); }} required />
            <input style={s.input} placeholder="Ring / Mohar *" value={b.ring} onChange={(e) => { const n = [...birdDraft]; n[i] = { ...n[i], ring: e.target.value }; setBirdDraft(n); }} required />
            <button
              type="button"
              onClick={() => setDoubleStampIdx(isDS ? null : i)}
              style={{
                padding: '6px 9px',
                borderRadius: '6px',
                border: isDS ? '1.5px solid #d97706' : '1px solid #cbd5e1',
                background: isDS ? '#fef3c7' : '#f8fafc',
                color: isDS ? '#b45309' : '#64748b',
                fontWeight: 800,
                fontSize: '11px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {isDS ? '🏅 Double Stamp' : '+ Double Stamp'}
            </button>
          </div>
        );
      })}

      <button type="submit" style={{ ...s.greenBtn, marginTop: '8px' }}>
        💾 Save Munsifs &amp; Birds → Open Landing Entry
      </button>
    </form>
  );
}
