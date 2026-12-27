import React from 'react';
import { s } from './styles.js';
import { getTourneyStatus, getReleaseStatus, getLoftTimes, calcBestBirdsTotal, getBahadurPigeon, formatHrsMins, formatTime12h } from './tournamentUtils.js';

export default function TournamentCard({ t, onSelect }) {
  const { badge, isEnded } = getTourneyStatus(t);
  const bahadur = getBahadurPigeon(t);
  const totalBirds = Number(t.totalBirds || t.birdsCount) || 7;
  const countedBirds = Math.min(Number(t.countedBirds) || totalBirds, totalBirds);
  const windowStr = t.matchEndDate && t.matchEndDate !== t.matchDate ? `${t.matchDate} → ${t.matchEndDate}` : t.matchDate;

  const orgs = [
    t.organiser ? `${t.organiser}${t.phone ? ` (${t.phone})` : ''}` : '',
    t.organiser2 ? `${t.organiser2}${t.phone2 ? ` (${t.phone2})` : ''}` : ''
  ].filter(Boolean).join(' • ');

  const ranked = (t.lofts || [])
    .filter((l) => !getReleaseStatus(t, l).isCancelled)
    .map((l) => {
      const { releaseTime, borderLine } = getLoftTimes(t, l);
      const { totalMinutes } = calcBestBirdsTotal(l.birds || [], releaseTime, borderLine, t.endTime, countedBirds);
      return { ...l, liveTotal: totalMinutes };
    })
    .filter((l) => l.liveTotal > 0)
    .sort((a, b) => b.liveTotal - a.liveTotal);

  const winner = ranked[0] || null;
  const runnerUp = ranked[1] || null;

  return (
    <div onClick={() => onSelect(t)} style={{ ...s.card, cursor: 'pointer', borderLeft: '4px solid #dc2626', marginBottom: '10px', color: '#0f172a' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <strong style={{ fontSize: '16px', fontWeight: 900, color: '#dc2626', textTransform: 'uppercase' }}>{t.name}</strong>
        <span style={{ padding: '3px 9px', borderRadius: '12px', fontSize: '10px', fontWeight: 800, background: isEnded ? '#1e293b' : '#16a34a', color: '#fff', whiteSpace: 'nowrap' }}>{badge}</span>
      </div>

      {t.underRules && <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#065f46', marginTop: '3px' }}>📜 Under Rules: {t.underRules}</div>}
      <div style={{ fontSize: '12px', color: '#334155', marginTop: '4px' }}>👤 <strong>{orgs}</strong></div>

      <div style={{ fontSize: '12px', color: '#334155', marginTop: '3px' }}>
        📅 {windowStr} | 🕊️ {(t.lofts || []).length} Lofts | 🦅 {totalBirds} Birds (Best {countedBirds})
        {t.feePerLoft && <span> | 💰 Total Fee / Loft: <strong style={{ color: '#065f46' }}>₹{t.feePerLoft}</strong></span>}
      </div>

      <div style={{ fontSize: '11px', color: '#475569', marginTop: '4px' }}>
        Udaan: <strong>{formatTime12h(t.releaseTime)}</strong> | Border: <strong>{formatTime12h(t.borderLine)}</strong> | Cut-off: <strong>{formatTime12h(t.endTime)}</strong>
      </div>

      {winner && (
        <div style={{ marginTop: '8px', padding: '7px 10px', borderRadius: '8px', background: '#f0fdf4', border: '1.5px solid #16a34a', fontSize: '12px', color: '#14532d', lineHeight: 1.5 }}>
          <div>🥇 <strong>{isEnded ? 'WINNER' : 'CURRENT LEADER'}:</strong> <strong>{winner.loftName}</strong> — <strong>{formatHrsMins(winner.liveTotal)}</strong></div>
          {runnerUp && <div>🥈 <strong>{isEnded ? 'RUNNER-UP' : '2ND PLACE'}:</strong> <strong>{runnerUp.loftName}</strong> — <strong>{formatHrsMins(runnerUp.liveTotal)}</strong></div>}
        </div>
      )}

      {bahadur && (
        <div style={{ marginTop: '6px', padding: '7px 10px', borderRadius: '8px', background: '#fef2f2', border: '1.5px solid #dc2626', fontSize: '11.5px', color: '#991b1b', lineHeight: 1.5 }}>
          {bahadur.firstBahadur && (
            <div>🥇 <strong>1ST BAHADUR (Day 1):</strong> <strong>{bahadur.firstBahadur.birdName}</strong>{bahadur.firstBahadur.ring ? ` (${bahadur.firstBahadur.ring})` : ''} — <strong>{bahadur.firstBahadur.loftName}</strong> ({formatHrsMins(bahadur.firstBahadur.mins)})</div>
          )}
          {bahadur.lastBahadur && (
            <div>🦅 <strong>LAST BAHADUR:</strong> <strong>{bahadur.lastBahadur.birdName}</strong>{bahadur.lastBahadur.ring ? ` (${bahadur.lastBahadur.ring})` : ''} — <strong>{bahadur.lastBahadur.loftName}</strong> ({formatHrsMins(bahadur.lastBahadur.mins)})</div>
          )}
        </div>
      )}
    </div>
  );
}
