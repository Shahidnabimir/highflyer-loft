import React, { useState } from 'react';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getLoftDate, calcBirdMinutes, formatHrsMins, calcDistanceMeters } from './tournamentUtils.js';
import { printEntrySheet } from './printEntrySheet.js';

export default function LoftFlightCard({ loft, rank, tournament, canEdit, isOwner, isRegClosed, onLogLanding, onRemove }) {
  const db = getFirestore();
  const [fillOpen, setFillOpen] = useState(false);
  const [munsif, setMunsif] = useState(loft.munsif || '');
  const [munsifId, setMunsifId] = useState(loft.munsifId || '');
  const [flightDate, setFlightDate] = useState(getLoftDate(tournament, loft));
  const validCount = loft.birds.filter((t) => calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, t) > 0).length;

  const saveScheduleAndMunsif = async () => {
    const updated = (tournament.lofts || []).map((l) =>
      l.id === loft.id ? { ...l, munsif: munsif.trim(), munsifId: munsifId.trim(), flightDate, rescheduledDate: '' } : l
    );
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: updated });
    setFillOpen(false);
  };

  const handleGpsLand = (idx) => {
    const now = new Date(), hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    navigator.geolocation?.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6), lng = pos.coords.longitude.toFixed(6);
        const dist = calcDistanceMeters(loft.lat, loft.lng, lat, lng);
        onLogLanding(loft.id, idx, hhmm, { ok: dist !== null && dist <= 100, dist, lat, lng });
      },
      () => onLogLanding(loft.id, idx, hhmm, { ok: false, dist: null, lat: null, lng: null })
    );
  };

  return (
    <div style={s.card}>
      <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <strong>#{rank + 1} {loft.loftName}</strong> (Form #{loft.serialNo || '01'})
          <div style={{ fontSize: '12px', color: '#475569' }}>District: {loft.district || '-'} | Ustad: {loft.ustad || '-'} | Munsif: {loft.munsif || 'Not Assigned'}</div>
          <div style={{ fontSize: '11px', color: '#0369a1' }}>📅 Flight Date: <strong>{getLoftDate(tournament, loft) || 'TBD'}</strong> | 📍 GPS: {loft.lat}, {loft.lng}</div>
        </div>
        <div style={{ textAlign: 'right' }}><strong>{formatHrsMins(loft.totalMinutes)}</strong><div style={{ fontSize: '12px' }}>Valid: {validCount}/{loft.birds.length}</div></div>
      </div>
      {fillOpen && (
        <div style={{ background: '#f8fafc', padding: '8px', borderRadius: '6px', marginTop: '8px' }}>
          <div style={{ marginBottom: '6px' }}>
            <label style={s.label}>Loft Flight Date ({tournament.matchDate} → {tournament.matchEndDate || tournament.matchDate})</label>
            <input type="date" min={tournament.matchDate} max={tournament.matchEndDate || tournament.matchDate} style={s.input} value={flightDate} onChange={(e) => setFlightDate(e.target.value)} />
          </div>
          <div style={s.row}>
            <input style={s.input} placeholder="Assigned Munsif Name *" value={munsif} onChange={(e) => setMunsif(e.target.value)} />
            <input style={s.input} placeholder="Munsif User ID (Email or UID) *" value={munsifId} onChange={(e) => setMunsifId(e.target.value)} />
          </div>
          <button style={{ ...s.greenBtn, marginTop: '6px' }} onClick={saveScheduleAndMunsif}>Save Flight Date & Munsif</button>
        </div>
      )}
      <div style={{ overflowX: 'auto', marginTop: '8px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
          <thead><tr style={{ background: '#e2e8f0', textAlign: 'left' }}><th>#</th><th>Breed / Ring</th><th>Baithak</th><th>Flight</th><th>GPS</th></tr></thead>
          <tbody>
            {loft.birds.map((time, i) => {
              const p = loft.pigeonList?.[i] || {}, mins = calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, time), gps = loft.gpsChecks?.[i];
              return (
                <tr key={i} style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td>{i + 1}</td><td>{p.breed || '-'} / {p.ring || '-'}</td>
                  <td>{time || '-'}{canEdit && <button style={{ ...s.greenBtn, padding: '2px 6px', fontSize: '11px', marginLeft: '4px' }} onClick={() => handleGpsLand(i)}>📍 Land</button>}</td>
                  <td>{mins > 0 ? formatHrsMins(mins) : time ? 'CUT' : '-'}</td>
                  <td>{gps ? (gps.ok ? `✅ ${gps.dist}m` : `⚠️ ${gps.dist ?? '?'}m`) : '-'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div style={{ ...s.row, marginTop: '8px', flexWrap: 'wrap', gap: '6px' }}>
        <button style={{ ...s.darkBtn, padding: '5px 10px', fontSize: '12px' }} onClick={() => printEntrySheet(loft, tournament)}>🖨️ Print Form</button>
        {isOwner && !loft.birdsLocked && <button style={{ ...s.greenBtn, padding: '5px 10px', fontSize: '12px' }} onClick={() => setFillOpen(!fillOpen)}>📅 {fillOpen ? 'Close' : 'Flight Date & Munsif'}</button>}
        {!isRegClosed && onRemove && <button style={{ ...s.logoutBtn, padding: '5px 10px', fontSize: '12px' }} onClick={() => onRemove(loft.id)}>Remove</button>}
      </div>
    </div>
  );
}
