import React from 'react';
import { calcBirdMinutes, formatHrsMins, formatTime12h } from './tournamentUtils.js';

export default function HomeScoreTable({ loft, tourney, releaseTime, borderLine }) {
  const dsIdx =
    loft.doubleStampIdx !== null && loft.doubleStampIdx !== undefined && loft.doubleStampIdx !== ''
      ? Number(loft.doubleStampIdx)
      : null;

  return (
    <div style={{ marginTop: '12px', border: '1px solid #cbd5e1', borderRadius: '8px', overflow: 'hidden' }}>
      <div style={{ background: '#1e3a8a', color: '#fff', padding: '6px 10px', fontSize: '12px', fontWeight: 800, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px' }}>
        <span>📊 Live Loft Scoreboard — {loft.loftName}</span>
        <span>Total: {formatHrsMins(loft.totalMinutes)}</span>
      </div>
      <div style={{ padding: '6px 8px', background: '#f8fafc', fontSize: '11px', fontWeight: 800, display: 'grid', gridTemplateColumns: '32px 1fr 1.2fr 70px', borderBottom: '1px solid #e2e8f0' }}>
        <span>#</span>
        <span>Bird</span>
        <span>Live Status</span>
        <span style={{ textAlign: 'right' }}>Flight</span>
      </div>
      {(loft.birds || []).map((t, idx) => {
        const m = calcBirdMinutes(releaseTime, borderLine, tourney.endTime, t);
        const fTime = loft.firstRoofTimes?.[idx];
        const st = loft.birdStatuses?.[idx];
        const isDS = dsIdx === idx;
        const statusLabel = st === 'FALCON' ? '🦅 FALCON (VOID)' : st === 'WRONG_LANDING' ? '🚫 WRONG (VOID)' : st === 'IN_CAGE' ? `✅ ${formatTime12h(t)}` : st === 'FLEW_AGAIN' ? `🔄 FLEW (1st: ${formatTime12h(fTime)})` : fTime ? `⏳ ROOF (${formatTime12h(fTime)})` : '-';
        return (
          <div
            key={idx}
            style={{
              padding: '6px 8px',
              fontSize: '11px',
              display: 'grid',
              gridTemplateColumns: '32px 1fr 1.2fr 70px',
              borderTop: '1px solid #e2e8f0',
              alignItems: 'center',
              background: isDS ? '#fffbeb' : '#fff',
            }}
          >
            <strong>{idx + 1}</strong>
            <span>
              {loft.pigeonList?.[idx]?.breed || '-'} ({loft.pigeonList?.[idx]?.ring || '-'})
              {isDS && (
                <span style={{ marginLeft: '5px', padding: '1px 5px', borderRadius: '4px', background: '#d97706', color: '#fff', fontSize: '9.5px', fontWeight: 800 }}>
                  🏅 DS
                </span>
              )}
            </span>
            <strong>{statusLabel}</strong>
            <strong style={{ textAlign: 'right', color: m > 0 ? '#15803d' : '#64748b' }}>{m > 0 ? formatHrsMins(m) : '-'}</strong>
          </div>
        );
      })}
    </div>
  );
}
