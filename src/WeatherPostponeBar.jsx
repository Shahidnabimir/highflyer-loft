import React, { useState } from 'react';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getTomorrowStr } from './tournamentUtils.js';

export default function WeatherPostponeBar({ tournament }) {
  const db = getFirestore();
  const [open, setOpen] = useState(false);
  const [nextDate, setNextDate] = useState(getTomorrowStr());
  const [saving, setSaving] = useState(false);

  const lofts = tournament.lofts || [];
  const unflownCount = lofts.filter((l) => !l.birdsLocked && !l.isCancelled && (l.totalMinutes || 0) === 0).length;
  if (!lofts.length || unflownCount === 0) return null;

  const handleShiftAll = async () => {
    if (!nextDate) return alert('Select a new flight date.');
    if (!window.confirm(`🌧️ Weather Postpone: Move all ${unflownCount} unflown loft(s) to ${nextDate}? (Completed lofts will not be touched.)`)) return;
    setSaving(true);
    try {
      const updated = lofts.map((l) => {
        if (l.birdsLocked || l.isCancelled || (l.totalMinutes || 0) > 0) return l;
        return { ...l, rescheduledDate: nextDate };
      });
      const newEnd = !tournament.matchEndDate || nextDate > tournament.matchEndDate ? nextDate : tournament.matchEndDate;
      await updateDoc(doc(db, 'tournaments', tournament.id), {
        lofts: updated,
        matchEndDate: newEnd,
        auditLogs: [...(tournament.auditLogs || []), `🌧️ TOURNAMENT WEATHER POSTPONE (${unflownCount} lofts → ${nextDate})`],
      });
      setOpen(false);
    } catch (err) {
      alert('Error postponing lofts: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ marginBottom: '10px' }}>
      <button type="button" onClick={() => setOpen((v) => !v)} style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #93c5fd', background: '#eff6ff', color: '#1d4ed8', fontWeight: 800, fontSize: '12px', cursor: 'pointer' }}>
        {open ? '✕ Close Weather Postpone' : `🌧️ Weather Postpone: Shift ${unflownCount} Unflown Loft(s)`}
      </button>
      {open && (
        <div style={{ ...s.card, marginTop: '6px', background: '#f8fafc', borderLeft: '4px solid #2563eb' }}>
          <div style={{ fontSize: '11.5px', color: '#1e3a8a', fontWeight: 700, marginBottom: '6px' }}>
            Moves all unflown lofts to the new date and extends the tournament window automatically:
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input type="date" min={getTomorrowStr()} style={{ ...s.input, flex: 1 }} value={nextDate} onChange={(e) => setNextDate(e.target.value)} />
            <button type="button" disabled={saving} onClick={handleShiftAll} style={{ ...s.greenBtn, width: 'auto', padding: '9px 14px', fontSize: '12px', background: '#1d4ed8' }}>
              {saving ? 'Shifting...' : '🌧️ Shift All Unflown'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
