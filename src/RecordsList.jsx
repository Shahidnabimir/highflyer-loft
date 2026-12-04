import React, { useState } from 'react';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getBabies, getAgeDays, getDaysOld } from './pedigree.js';

export default function RecordsList({
  viewMode,
  savedPairs,
  moultingBabies,
  adultPigeons,
  onDelete,
}) {
  const [editingId, setEditingId] = useState(null);
  const [babyName, setBabyName] = useState('');
  const [babyDate, setBabyDate] = useState('');

  const handleAddConsecutiveBaby = async (pair) => {
    if (!babyName.trim()) return alert('Enter baby name or ring no.');
    const updated = [
      ...getBabies(pair),
      { name: babyName.trim(), comeDate: babyDate || '' },
    ];
    await updateDoc(doc(getFirestore(), 'breeding_pairs', pair.id), {
      babyNames: updated,
    });
    setBabyName('');
    setBabyDate('');
  };

  const handleEndBreeding = async (pair) => {
    if (
      window.confirm(
        `End breeding for ${pair.maleName} x ${pair.femaleName}? Both will turn Green (Free).`
      )
    ) {
      await updateDoc(doc(getFirestore(), 'breeding_pairs', pair.id), {
        endedDate: new Date().toISOString().slice(0, 10),
      });
    }
  };

  const getUnder50DaysBabies = (pair) =>
    getBabies(pair).filter((b) => {
      const days = getAgeDays(b.comeDate);
      return days === null || days <= 50;
    });

  return (
    <section style={{ marginTop: 24 }}>
      <h3 style={{ margin: '0 0 12px' }}>
        {viewMode === 'all' && `Breeding Pairs (${savedPairs.length})`}
        {viewMode === 'babies' &&
          `Moulting Babies: 0 to 104 Days (${moultingBabies.length})`}
        {viewMode === 'adults' &&
          `Adult Stage Pigeons: Exceeded 104 Days (${adultPigeons.length})`}
      </h3>

      {viewMode === 'all' &&
        savedPairs.map((p) => {
          const recentBabies = getUnder50DaysBabies(p);
          return (
            <div
              key={p.id}
              style={{
                ...s.pairCard,
                borderLeft: p.endedDate
                  ? '5px solid #10b981'
                  : '5px solid #ef4444',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 8,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <span style={s.maleTag}>Father: {p.maleName}</span> x{' '}
                  <span style={s.femaleTag}>Mother: {p.femaleName}</span>
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                    Paired: {new Date(p.pairingDate).toLocaleDateString()}{' '}
                    {p.endedDate
                      ? `| Ended: ${p.endedDate} (Free)`
                      : '| Active Breeding'}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {!p.endedDate && (
                    <button
                      type="button"
                      onClick={() => handleEndBreeding(p)}
                      style={{
                        ...s.delBtn,
                        background: '#dcfce7',
                        color: '#15803d',
                      }}
                    >
                      End Breeding
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(editingId === p.id ? null : p.id);
                      setBabyName('');
                      setBabyDate('');
                    }}
                    style={{
                      ...s.delBtn,
                      background: '#e0f2fe',
                      color: '#0369a1',
                    }}
                  >
                    {editingId === p.id ? 'Close' : 'Edit'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(p.id)}
                    style={s.delBtn}
                  >
                    Delete
                  </button>
                </div>
              </div>

              {editingId === p.id && (
                <div
                  style={{
                    marginTop: 10,
                    padding: 10,
                    background: '#f8fafc',
                    borderRadius: 8,
                    border: '1px solid #cbd5e1',
                    display: 'flex',
                    gap: 6,
                    flexWrap: 'wrap',
                  }}
                >
                  <input
                    type="text"
                    placeholder="New Baby Name / Ring"
                    value={babyName}
                    onChange={(e) => setBabyName(e.target.value)}
                    style={{ ...s.input, flex: 2, minWidth: 130 }}
                  />
                  <input
                    type="date"
                    value={babyDate}
                    onChange={(e) => setBabyDate(e.target.value)}
                    style={{ ...s.input, flex: 1, minWidth: 120 }}
                  />
                  <button
                    type="button"
                    onClick={() => handleAddConsecutiveBaby(p)}
                    style={{ ...s.darkBtn, padding: '8px 12px' }}
                  >
                    + Add Baby
                  </button>
                </div>
              )}

              {recentBabies.length > 0 && (
                <div
                  style={{
                    marginTop: 8,
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 6,
                  }}
                >
                  {recentBabies.map((b, i) => (
                    <span key={i} style={s.babyTag}>
                      {b.name} - {getDaysOld(b.comeDate)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}

      {(viewMode === 'babies' || viewMode === 'adults') &&
        ((viewMode === 'babies' ? moultingBabies : adultPigeons).length ===
        0 ? (
          <div style={s.empty}>
            {viewMode === 'babies'
              ? 'No moulting babies (0-104 days).'
              : 'No adult pigeons (>104 days) yet.'}
          </div>
        ) : (
          (viewMode === 'babies' ? moultingBabies : adultPigeons).map(
            (b, i) => (
              <div
                key={i}
                style={{
                  ...s.pairCard,
                  borderLeft:
                    viewMode === 'adults'
                      ? '5px solid #059669'
                      : '5px solid #0284c7',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <strong style={{ fontSize: 15, color: '#0f172a' }}>
                    {viewMode === 'adults' ? 'ADULT:' : 'MOULTING:'} {b.name}
                  </strong>
                  <span
                    style={{
                      ...s.ageBadge,
                      background: viewMode === 'adults' ? '#059669' : '#0284c7',
                    }}
                  >
                    {getDaysOld(b.comeDate)}
                  </span>
                </div>
                <div style={{ fontSize: 13, color: '#334155', marginTop: 6 }}>
                  <strong>Father:</strong> {b.father} &nbsp;|&nbsp;{' '}
                  <strong>Mother:</strong> {b.mother} &nbsp;|&nbsp;{' '}
                  <strong>Come Date:</strong> {b.comeDate || 'Not set'}
                </div>
              </div>
            )
          )
        ))}
    </section>
  );
}
