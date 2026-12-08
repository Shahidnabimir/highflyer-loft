import React, { useState } from 'react';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { calcBirdMinutes, formatHrsMins, calcDistanceMeters } from './tournamentUtils.js';
import { printEntrySheet } from './printEntrySheet.js';

export default function LoftFlightCard({ loft, rank, tournament, canEdit, isOwner, isRegClosed, onLogLanding, onRemove }) {
  const db = getFirestore();
  const [fillOpen, setFillOpen] = useState(false);
  const [munsif, setMunsif] = useState(loft.munsif || '');
  const [pList, setPList] = useState(loft.pigeonList || Array.from({ length: loft.birds.length }, () => ({ breed: '', ring: '' })));
  const validCount = loft.birds.filter((t) => calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, t) > 0).length;

  const savePreMatch = async () => {
    const updated = (tournament.lofts || []).map((l) => (l.id === loft.id ? { ...l, munsif, pigeonList: pList } : l));
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: updated });
    setFillOpen(false);
  };

  const handleGpsLand = (idx) => {
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    navigator.geolocation?.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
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
          <strong>#{rank + 1} {loft.loftName}</strong> {loft.serialNo && <span>(Form #{loft.serialNo})</span>}
          <div style={{ fontSize: '12px', color: '#475569' }}>Ustad: {loft.ustad || '-'} | Munsif: {loft.munsif || 'Pending'} | GPS: {loft.lat}, {loft.lng}</div>
        </div>
        <div style={{ textAlign: 'right' }}><strong>{formatHrsMins(loft.totalMinutes)}</strong><div style={{ fontSize: '12px' }}>Valid: {validCount}/{loft.birds.length}</div></div>
      </div>
      {fillOpen && (
        <div style={{ background: '#f8fafc', padding: '8px', borderRadius: '6px', marginTop: '8px' }}>
          <input style={{ ...s.input, marginBottom: '6px' }} placeholder="Assigned Munsif Name" value={munsif} onChange={(e) => setMunsif(e.target.value)} />
          {pList.map((p, i) => (
            <div key={i} style={{ ...s.row, marginBottom: '4px' }}>
              <span style={{ minWidth: '22px' }}>#{i + 1}</span>
              <input style={s.input} placeholder="Breed / Color" value={p.breed} onChange={(e) => { const n = [...pList]; n[i] = { ...n[i], breed: e.target.value }; setPList(n); }} />
              <input style={s.input} placeholder="Ring / Mohar" value={p.ring} onChange={(e) => { const n = [...pList]; n[i] = { ...n[i], ring: e.target.value }; setPList(n); }} />
            </div>
          ))}
          <button style={s.greenBtn} onClick={savePreMatch}>Save Munsif & Birds</button>
        </div>
      )}
      <div style={{ overflowX: 'auto', marginTop: '8px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
          <thead><tr style={{ background: '#e2e8f0', textAlign: 'left' }}><th>#</th><th>Breed / Ring</th><th>Baithak</th><th>Flight</th><th>GPS</th></tr></thead>
          <tbody>
            {loft.birds.map((time, i) => {
              const p = loft.pigeonList?.[i] || {};
              const mins = calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, time);
              const gps = loft.gpsChecks?.[i];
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
        <button style={{ ...s.darkBtn, padding: '5px 10px', fontSize: '12px' }} onClick={() => printEntrySheet(loft, tournament)}>🖨️ Print Official Form</button>
        {isOwner && <button style={{ ...s.greenBtn, padding: '5px 10px', fontSize: '12px' }} onClick={() => setFillOpen(!fillOpen)}>✍️ {fillOpen ? 'Close' : 'Munsif & Birds'}</button>}
        {!isRegClosed && onRemove && <button style={{ ...s.logoutBtn, padding: '5px 10px', fontSize: '12px' }} onClick={() => onRemove(loft.id)}>Remove Loft</button>}
      </div>
    </div>
  );
}

