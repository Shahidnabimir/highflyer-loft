import React from 'react';
import { calcBirdMinutes, calcBestBirdsTotal, formatHrsMins, formatTime12h } from './tournamentUtils.js';

export default function MunsifLoftSummary({ loft, releaseTime, borderLine, endTime, totalBirds, countedBirds }) {
  const { totalMinutes, countedSet } = calcBestBirdsTotal(loft.birds || [], releaseTime, borderLine, endTime, countedBirds);

  return (
    <div style={{ marginTop: '12px', border: '1px solid #cbd5e1', borderRadius: '8px', overflow: 'hidden' }}>
      <div style={{ background: '#1e3a8a', color: '#fff', padding: '6px 10px', fontSize: '12px', fontWeight: 800, display: 'flex', justifyContent: 'space-between' }}>
        <span>📊 Live Loft Scoreboard — {loft.loftName}</span>
        <span>Best {countedBirds}/{totalBirds}: {formatHrsMins(totalMinutes)}</span>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
        <thead>
          <tr style={{ background: '#f1f5f9' }}>
            <th style={{ padding: '5px' }}>#</th>
            <th style={{ padding: '5px', textAlign: 'left' }}>Bird</th>
            <th style={{ padding: '5px' }}>Live Status</th>
            <th style={{ padding: '5px' }}>Flight</th>
          </tr>
        </thead>
        <tbody>
          {(loft.birds || []).map((t, idx) => {
            const m = calcBirdMinutes(releaseTime, borderLine, endTime, t);
            const isDropped = m > 0 && !countedSet.has(idx);
            const fTime = loft.firstRoofTimes?.[idx], st = loft.birdStatuses?.[idx];
            const statusLabel = st === 'FALCON' ? '🦅 FALCON (VOID)'
              : st === 'WRONG_LANDING' ? '🚫 WRONG LANDING (VOID)'
              : st === 'IN_CAGE' ? `✅ ${formatTime12h(t)}`
              : st === 'FLEW_AGAIN' ? `🔄 FLEW AGAIN (1st: ${formatTime12h(fTime)})`
              : fTime ? `⏳ ON ROOF (${formatTime12h(fTime)})` : '-';
            return (
              <tr key={idx} style={{ borderTop: '1px solid #e2e8f0', background: isDropped ? '#fffbeb' : '#fff' }}>
                <td style={{ padding: '5px', textAlign: 'center', fontWeight: 700 }}>{idx + 1}</td>
                <td style={{ padding: '5px' }}>{loft.pigeonList?.[idx]?.breed || '-'} ({loft.pigeonList?.[idx]?.ring || '-'})</td>
                <td style={{ padding: '5px', textAlign: 'center', fontWeight: 700 }}>{statusLabel}</td>
                <td style={{ padding: '5px', textAlign: 'center', fontWeight: 800, color: isDropped ? '#b45309' : m > 0 ? '#15803d' : '#64748b' }}>
                  {isDropped ? `${formatHrsMins(m)} (SKIP)` : m > 0 ? formatHrsMins(m) : '-'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
