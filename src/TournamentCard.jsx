import React from 'react';
import { getTourneyStatus, getReleaseStatus, getLoftTimes, calcBestBirdsTotal, getBahadurPigeon, formatHrsMins, formatTime12h } from './tournamentUtils.js';

export default function TournamentCard({ t, onSelect }) {
  const { badge, isEnded, isMatchDay } = getTourneyStatus(t);
  const bahadur = getBahadurPigeon(t);
  const totalBirds = Number(t.totalBirds || t.birdsCount) || 7;
  const countedBirds = Math.min(Number(t.countedBirds) || totalBirds, totalBirds);
  const loftCount = (t.lofts || []).length;
  const windowStr = t.matchEndDate && t.matchEndDate !== t.matchDate ? `${t.matchDate} → ${t.matchEndDate}` : t.matchDate;
  const cleanRules = (t.underRules || '').replace(/Piegon/gi, 'Pigeon').replace(/Federarion/gi, 'Federation');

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
    <div
      onClick={() => onSelect(t)}
      style={{
        cursor: 'pointer',
        background: 'linear-gradient(145deg, #022c22 0%, #064e3b 55%, #0f172a 100%)',
        border: '1.5px solid #f59e0b',
        borderRadius: '14px',
        padding: '14px 15px',
        marginBottom: '12px',
        color: '#ffffff',
        boxShadow: '0 8px 20px rgba(2, 44, 34, 0.25)',
        fontFamily: "'Inter', 'Segoe UI', Roboto, sans-serif",
        fontVariantNumeric: 'tabular-nums'
      }}
    >
      {/* Top Row: Bold Red Tournament Name at Top Left + Status Pill at Top Right */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
        <strong style={{
          fontFamily: "'Oswald', 'Segoe UI', sans-serif",
          fontSize: '21px',
          fontWeight: 900,
          letterSpacing: '0.7px',
          color: '#ff4d4d',
          textTransform: 'uppercase',
          textShadow: '0 2px 6px rgba(0,0,0,0.6)',
          lineHeight: 1.15
        }}>
          {t.name}
        </strong>

        <span style={{
          padding: '4px 10px',
          borderRadius: '999px',
          fontSize: '10px',
          fontWeight: 900,
          letterSpacing: '0.5px',
          background: isEnded ? '#fbbf24' : isMatchDay ? '#ef4444' : '#10b981',
          color: isEnded || !isMatchDay ? '#022c22' : '#ffffff',
          whiteSpace: 'nowrap',
          flexShrink: 0
        }}>
          {isMatchDay && !isEnded ? `🔴 ${badge}` : badge}
        </span>
      </div>

      {/* Under Rules Directly Beneath Tournament Name */}
      {cleanRules && (
        <div style={{ fontSize: '12px', fontWeight: 700, color: '#6ee7b7', marginTop: '5px', textAlign: 'center' }}>
          📜 Under Rules: <span style={{ color: '#ffffff' }}>{cleanRules}</span>
        </div>
      )}

      {/* Organisers */}
      {orgs && (
        <div style={{ fontSize: '12px', color: '#fef3c7', marginTop: '5px', fontWeight: 700, textAlign: 'center' }}>
          👤 {orgs}
        </div>
      )}

      {/* Date, Lofts, Birds, Fee & Timings Box */}
      <div style={{
        marginTop: '8px',
        padding: '8px 10px',
        borderRadius: '8px',
        background: 'rgba(0, 0, 0, 0.28)',
        border: '1px solid rgba(255, 255, 255, 0.14)',
        fontSize: '11.5px',
        color: '#e2e8f0',
        lineHeight: 1.6,
        textAlign: 'center'
      }}>
        <div>
          📅 <strong>{windowStr}</strong> | 🕊️ <strong>{loftCount} {loftCount === 1 ? 'Loft' : 'Lofts'}</strong> | 🦅 <strong>{totalBirds} Birds (Best {countedBirds})</strong>
          {t.feePerLoft && <span> | 💰 Total Fee / Loft: <strong style={{ color: '#fbbf24' }}>₹{t.feePerLoft}</strong></span>}
        </div>
        <div style={{ fontSize: '11px', color: '#cbd5e1', marginTop: '2px' }}>
          Udaan: <strong style={{ color: '#6ee7b7' }}>{formatTime12h(t.releaseTime)}</strong> | Border: <strong>{formatTime12h(t.borderLine)}</strong> | Cut-off: <strong>{formatTime12h(t.endTime)}</strong>
        </div>
      </div>

      {/* Live Leaders / Winner Strip */}
      {winner && (
        <div style={{ marginTop: '8px', padding: '7px 10px', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.18)', border: '1px solid #34d399', fontSize: '11.5px', color: '#ecfdf5', lineHeight: 1.5 }}>
          <div>🥇 <strong style={{ color: '#fbbf24' }}>{isEnded ? 'WINNER' : 'CURRENT LEADER'}:</strong> <strong>{winner.loftName}</strong> — <strong style={{ color: '#6ee7b7' }}>{formatHrsMins(winner.liveTotal)}</strong></div>
          {runnerUp && <div>🥈 <strong>{isEnded ? 'RUNNER-UP' : '2ND PLACE'}:</strong> <strong>{runnerUp.loftName}</strong> — <strong>{formatHrsMins(runnerUp.liveTotal)}</strong></div>}
        </div>
      )}

      {/* Bahadur Birds Strip */}
      {bahadur && (
        <div style={{ marginTop: '6px', padding: '7px 10px', borderRadius: '8px', background: 'rgba(245, 158, 11, 0.16)', border: '1px solid rgba(251, 191, 36, 0.55)', fontSize: '11px', color: '#fef3c7', lineHeight: 1.5 }}>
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
