import React from 'react';
import { s } from './styles.js';
import { calcBirdMinutes, formatHrsMins, calcDistanceMeters } from './tournamentUtils.js';
import { printEntrySheet } from './printEntrySheet.js';

export default function LoftFlightCard({ loft, rank, tournament, canEdit, isRegClosed, onLogLanding, onRemove }) {
  const validCount = loft.birds.filter((t) => calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, t) > 0).length;

  const handleGpsLand = (idx) => {
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    if (!navigator.geolocation) return onLogLanding(loft.id, idx, hhmm, { ok: false, dist: null });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const dist = calcDistanceMeters(loft.lat, loft.lng, pos.coords.latitude, pos.coords.longitude);
        onLogLanding(loft.id, idx, hhmm, { ok: dist !== null && dist <= 100, dist });
      },
      () => onLogLanding(loft.id, idx, hhmm, { ok: false, dist: null })
    );
  };

  return (
    <div style={s.card}>
      <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <strong>#{rank + 1} {loft.loftName}</strong> {loft.serialNo && <span>(Form #{loft.serialNo})</span>}
          <div style={{ fontSize: '12px', color: '#475569' }}>Ustad: {loft.ustad || '-'} | Munsif: {loft.munsif || '-'} | Fee: {loft.payStatus || 'PAID'}</div>
          <div style={{ fontSize: '11px', color: '#0369a1' }}>📍 Loft GPS: {loft.lat || '-'}, {loft.lng || '-'}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <strong>{formatHrsMins(loft.totalMinutes)}</strong>
          <div style={{ fontSize: '12px' }}>Valid: {validCount}/{loft.birds.length}</div>
        </div>
      </div>
      <div style={{ overflowX: 'auto', marginTop: '8px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
          <thead>
            <tr style={{ background: '#e2e8f0', textAlign: 'left' }}>
              <th style={{ padding: '4px' }}>#</th><th>Breed / Ring</th><th>Baithak</th><th>Flight</th><th>GPS Anti-Cheat</th>
            </tr>
          </thead>
          <tbody>
            {loft.birds.map((time, i) => {
              const p = loft.pigeonList?.[i] || {};
              const mins = calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, time);
              const gps = loft.gpsChecks?.[i];
              return (
                <tr key={i} style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '4px' }}>{i + 1}</td>
                  <td>{p.breed || '-'} / {p.ring || '-'}</td>
                  <td>
                    {time || '-'}
                    {canEdit && <button style={{ ...s.greenBtn, padding: '2px 6px', fontSize: '11px', marginLeft: '4px' }} onClick={() => handleGpsLand(i)}>📍 Land</button>}
                  </td>
                  <td>{mins > 0 ? formatHrsMins(mins) : time ? 'CUT' : '-'}</td>
                  <td>{gps ? (gps.ok ? `✅ Match (${gps.dist}m)` : `⚠️ Mismatch (${gps.dist ?? '?'}m)`) : '-'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div style={{ ...s.row, marginTop: '8px' }}>
        <button style={{ ...s.darkBtn, padding: '5px 10px', fontSize: '12px' }} onClick={() => printEntrySheet(loft, tournament)}>🖨️ Print Official Sheet</button>
        {isRegClosed === false && onRemove && (
          <button style={{ ...s.logoutBtn, padding: '5px 10px', fontSize: '12px' }} onClick={() => onRemove(loft.id)}>Remove Loft</button>
        )}
      </div>
    </div>
  );
}
