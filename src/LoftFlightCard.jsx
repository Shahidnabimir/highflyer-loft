import React, { useState } from 'react';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getLoftDate, getLoftTimes, getTourneyStatus, calcBestBirdsTotal, formatHrsMins, calcDistanceMeters, formatTime12h } from './tournamentUtils.js';
import { printEntrySheet } from './printEntrySheet.js';
import LoftBirdTable from './LoftBirdTable.jsx';

export default function LoftFlightCard({ loft, rank, tournament, expanded, onToggle, canEdit, isOwner, onLogLanding, onRemove }) {
  const db = getFirestore();
  const [fillOpen, setFillOpen] = useState(false);
  const [munsif, setMunsif] = useState(loft.munsif || '');
  const [munsifId, setMunsifId] = useState(loft.munsifId || '');
  const [flightDate, setFlightDate] = useState(getLoftDate(tournament, loft));

  const birdsArr = Array.isArray(loft.birds) ? loft.birds : [];
  const totalBirds = Number(tournament.totalBirds || tournament.birdsCount) || birdsArr.length || 7;
  const countedBirds = Math.min(Number(tournament.countedBirds) || totalBirds, totalBirds);

  const { releaseTime, borderLine, delay } = getLoftTimes(tournament, loft);
  const { totalMinutes, countedSet, validCount } = calcBestBirdsTotal(birdsArr, releaseTime, borderLine, tournament.endTime, countedBirds);

  const activeFlightDate = getLoftDate(tournament, loft);
  const { isEnded } = getTourneyStatus(tournament);
  const isMunsifLocked = Boolean(loft.birdsLocked || isEnded);
  const isTop3 = rank < 3 && totalMinutes > 0;
  const rankBadge = rank === 0 ? '🥇 #1' : rank === 1 ? '🥈 #2' : rank === 2 ? '🥉 #3' : `#${rank + 1}`;

  const saveMunsif = async () => {
    if (isMunsifLocked) return alert('Munsif is locked.');
    if (!munsif.trim() || !munsifId.trim()) return alert('Enter Munsif Name and User ID.');
    const updated = (tournament.lofts || []).map((l) => l.id === loft.id ? { ...l, munsif: munsif.trim(), munsifId: munsifId.trim(), flightDate, rescheduledDate: '' } : l);
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: updated });
    setFillOpen(false);
  };

  const deleteMunsif = async () => {
    if (isMunsifLocked || !window.confirm(`Remove Munsif (${loft.munsif})?`)) return;
    const updated = (tournament.lofts || []).map((l) => l.id === loft.id ? { ...l, munsif: '', munsifId: '' } : l);
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: updated });
    setMunsif(''); setMunsifId(''); setFillOpen(false);
  };

  const handleGpsLand = (idx) => {
    const now = new Date(), hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    navigator.geolocation?.getCurrentPosition(
      (pos) => { const lat = pos.coords.latitude.toFixed(6), lng = pos.coords.longitude.toFixed(6), dist = calcDistanceMeters(loft.lat, loft.lng, lat, lng); onLogLanding(loft.id, idx, hhmm, { ok: dist !== null && dist <= 100, dist, lat, lng }); },
      () => onLogLanding(loft.id, idx, hhmm, { ok: false, dist: null, lat: null, lng: null })
    );
  };

  return (
    <div style={{ ...s.card, color: '#0f172a', borderLeft: isTop3 ? '5px solid #16a34a' : '4px solid #1e3a8a', background: isTop3 ? 'linear-gradient(180deg, #dcfce7 0%, #f0fdf4 100%)' : '#ffffff', marginBottom: '8px', padding: '10px 12px' }}>
      <div onClick={onToggle} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '15px', fontWeight: 900, color: isTop3 ? '#14532d' : '#0f172a' }}>
            {expanded ? '▼' : '▶'} {rankBadge} {loft.loftName} <span style={{ fontSize: '11.5px', color: '#475569' }}>(#{loft.serialNo || '01'})</span>
          </div>
          <div style={{ fontSize: '11.5px', color: '#334155', marginTop: '2px' }}>
            {loft.district || '-'} • Ustad: <strong>{loft.ustad || '-'}</strong> • Munsif: <strong style={{ color: loft.munsif ? '#065f46' : '#dc2626' }}>{loft.munsif || 'Unassigned'}</strong>
          </div>
        </div>
        <div style={{ textAlign: 'right', background: isTop3 ? '#bbf7d0' : '#f0fdf4', padding: '4px 9px', borderRadius: '8px', border: '1px solid #4ade80', flexShrink: 0 }}>
          <strong style={{ fontSize: '14px', color: '#14532d' }}>{formatHrsMins(totalMinutes)}</strong>
          <div style={{ fontSize: '10.5px', color: '#15803d', fontWeight: 700 }}>{Math.min(validCount, countedBirds)}/{countedBirds} Birds</div>
        </div>
      </div>

      {expanded && (
        <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '11.5px', color: '#0369a1', marginBottom: '6px' }}>
            📅 Date: <strong>{activeFlightDate || 'TBD'}</strong> | ⏰ Udaan: <strong>{formatTime12h(releaseTime)}</strong> | Border: <strong>{formatTime12h(borderLine)}</strong>{delay > 0 ? ` (+${delay}m)` : ''}
          </div>

          {fillOpen && !isMunsifLocked && (
            <div style={{ background: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginBottom: '8px' }}>
              <input type="date" min={tournament.matchDate} max={tournament.matchEndDate || tournament.matchDate} style={{ ...s.input, marginBottom: '6px' }} value={flightDate} onChange={(e) => setFlightDate(e.target.value)} />
              <div style={s.row}><input style={s.input} placeholder="Munsif Name *" value={munsif} onChange={(e) => setMunsif(e.target.value)} /><input style={s.input} placeholder="Munsif User ID *" value={munsifId} onChange={(e) => setMunsifId(e.target.value)} /></div>
              <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                <button type="button" style={{ ...s.greenBtn, flex: 1 }} onClick={saveMunsif}>💾 Save Munsif</button>
                {(loft.munsif || loft.munsifId) && <button type="button" style={{ padding: '8px 12px', fontSize: '12px', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontWeight: 700 }} onClick={deleteMunsif}>🗑️ Delete</button>}
              </div>
            </div>
          )}

          <LoftBirdTable loft={loft} isTop3={isTop3} countedBirds={countedBirds} countedSet={countedSet} releaseTime={releaseTime} borderLine={borderLine} endTime={tournament.endTime} canEdit={canEdit} onGpsLand={handleGpsLand} />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" style={{ ...s.darkBtn, width: 'auto', padding: '6px 12px', fontSize: '12px' }} onClick={() => printEntrySheet(loft, tournament)}>🖨️ Print Form</button>
              {isOwner && (isMunsifLocked ? <span style={{ padding: '6px 12px', fontSize: '12px', borderRadius: '8px', background: '#fef3c7', color: '#92400e', fontWeight: 800 }}>🔒 Munsif Locked</span>
                : <button type="button" style={{ ...s.greenBtn, width: 'auto', padding: '6px 12px', fontSize: '12px' }} onClick={() => setFillOpen(!fillOpen)}>{fillOpen ? '✕ Close' : loft.munsif ? '✏️ Edit Munsif' : '🛡️ Assign Munsif'}</button>)}
            </div>
            {onRemove && <button type="button" style={{ padding: '6px 10px', fontSize: '11px', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontWeight: 700 }} onClick={() => onRemove(loft.id)}>Remove Loft</button>}
          </div>
        </div>
      )}
    </div>
  );
}
