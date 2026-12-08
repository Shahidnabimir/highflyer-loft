import React from 'react';
import { s } from './styles.js';
import { getReleaseStatus, calcBirdMinutes, formatHrsMins } from './tournamentUtils.js';
import MunsifGate from './MunsifGate.jsx';
import ScoreboardHeader from './ScoreboardHeader.jsx';

export default function LiveScoreboard({ tournament, user, onBack }) {
  const count = Number(tournament.birdsCount) || 7;
  const sorted = [...(tournament.lofts || [])].sort((a, b) => {
    const aOut = getReleaseStatus(tournament, a).isCancelled ? 1 : 0;
    const bOut = getReleaseStatus(tournament, b).isCancelled ? 1 : 0;
    if (aOut !== bOut) return aOut - bOut;
    return (b.totalMinutes || 0) - (a.totalMinutes || 0);
  });

  return (
    <div>
      <style>{`@keyframes blinkRoof{0%,100%{background:#fee2e2;color:#b91c1c}50%{background:#dc2626;color:#fff}}`}</style>
      <div style={{ marginBottom: '8px' }}><button style={s.darkBtn} onClick={onBack}>← Back to Tournaments</button></div>
      <MunsifGate tournament={tournament} user={user} />
      <ScoreboardHeader tournament={tournament} />

      <div style={{ ...s.card, overflowX: 'auto', padding: '10px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', minWidth: '580px' }}>
          <thead>
            <tr style={{ background: '#1e3a8a', color: '#fff', textAlign: 'left' }}>
              <th style={{ padding: '8px' }}>Loft Owner</th>
              {Array.from({ length: count }, (_, i) => <th key={i} style={{ padding: '8px', borderLeft: '1px solid #3b82f6' }}>Bird {i + 1}</th>)}
              <th style={{ padding: '8px', borderLeft: '1px solid #3b82f6', background: '#0f172a' }}>Line Total</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((loft, rank) => {
              const out = getReleaseStatus(tournament, loft).isCancelled;
              const rainNext = loft.rescheduledDate && loft.rescheduledDate > tournament.matchDate && !loft.birdsLocked;
              return (
                <tr key={loft.id} style={{ borderBottom: '1px solid #cbd5e1', background: out ? '#fef2f2' : rainNext ? '#eff6ff' : rank === 0 && loft.totalMinutes > 0 ? '#fefce8' : '#fff' }}>
                  <td style={{ padding: '8px', fontWeight: 'bold' }}>
                    {out ? '❌' : rainNext ? '🌧️' : `#${rank + 1}`} {loft.loftName} (Form #{loft.serialNo || '01'})
                    <div style={{ fontSize: '10px', fontWeight: 'normal', color: '#64748b' }}>District: {loft.district || '-'} | Ustad: {loft.ustad || '-'}</div>
                  </td>
                  {Array.from({ length: count }, (_, i) => {
                    const time = loft.birds?.[i], pend = loft.pendingRoof?.[i], gps = loft.gpsChecks?.[i];
                    const mins = calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, time);
                    const isRoofBlink = Boolean(pend && !time && !out);
                    return (
                      <td key={i} style={{ padding: '6px', borderLeft: '1px solid #e2e8f0', verticalAlign: 'top', animation: isRoofBlink ? 'blinkRoof 1s infinite' : 'none' }}>
                        {out ? <span style={{ color: '#dc2626', fontSize: '10px' }}>OUT</span>
                          : rainNext ? <span style={{ color: '#1d4ed8', fontSize: '10px' }}>RAIN</span>
                          : time === 'VOID' ? <span style={{ color: '#dc2626', fontWeight: 'bold', fontSize: '10px' }}>🦅 LOST</span>
                          : time ? <div><strong>✅ {time}</strong> ({mins > 0 ? formatHrsMins(mins) : 'CUT'}){gps?.lat && <div style={{ fontSize: '9px', color: gps.ok ? '#15803d' : '#b91c1c' }}>📍 {gps.lat}, {gps.lng}</div>}</div>
                          : pend ? <div style={{ fontSize: '10px', fontWeight: 'bold' }}>🚨 ON ROOF: {pend}<br />(Waiting Cage)</div>
                          : <span style={{ color: '#94a3b8' }}>-</span>}
                      </td>
                    );
                  })}
                  <td style={{ padding: '8px', borderLeft: '1px solid #cbd5e1', fontWeight: 'bold', fontSize: '12px', color: out ? '#dc2626' : rainNext ? '#1d4ed8' : '#166534' }}>
                    {out ? '❌ CANCELLED (>7m)' : rainNext ? `🌧️ NEXT DAY (${loft.rescheduledDate})` : formatHrsMins(loft.totalMinutes)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
