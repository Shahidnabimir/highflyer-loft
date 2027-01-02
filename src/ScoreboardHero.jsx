import React from 'react';
import { getReleaseStatus, getBahadurPigeon, getDoubleStampWinner, formatHrsMins, formatTime12h } from './tournamentUtils.js';

const getOrdinal = (n) => {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  if (n % 10 === 1) return `${n}st`;
  if (n % 10 === 2) return `${n}nd`;
  if (n % 10 === 3) return `${n}rd`;
  return `${n}th`;
};

export default function ScoreboardHero({ tournament, sorted, totalBirds, countedBirds, isMatchDay, isFinalCompleted, isRainCancelled, onSelectLoft }) {
  const extraPrizes = (tournament.extraPrizes || []).map((p) => String(p || '').trim()).filter(Boolean);
  const activeLeaders = sorted.filter((l) => !getReleaseStatus(tournament, l).isCancelled && l.liveTotal > 0).slice(0, 3);
  const cleanRules = (tournament.underRules || '').replace(/Piegon/gi, 'Pigeon').replace(/Federarion/gi, 'Federation');
  const windowStr = tournament.matchEndDate && tournament.matchEndDate !== tournament.matchDate
    ? `${tournament.matchDate} → ${tournament.matchEndDate}` : tournament.matchDate;
  const fallbackPrize = tournament.bahadurPigeon || tournament.bahadurPigeonPrize;
  const firstBahadur = tournament.firstBahadurPrize || fallbackPrize;
  const lastBahadur = tournament.lastBahadurPrize || fallbackPrize;
  const bahadurWinners = getBahadurPigeon(tournament);
  const dsStats = getDoubleStampWinner(tournament);

  return (
    <div style={{ background: 'linear-gradient(145deg, #022c22 0%, #064e3b 55%, #0f172a 100%)', border: '2px solid #f59e0b', borderRadius: '16px', padding: '16px', marginBottom: '12px', color: '#ffffff', boxShadow: '0 10px 26px rgba(2, 44, 34, 0.25)', textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '6px' }}>
        {isRainCancelled ? (
          <span style={{ background: '#2563eb', color: '#ffffff', fontSize: '11px', fontWeight: 900, padding: '4px 12px', borderRadius: '999px', letterSpacing: '0.6px' }}>
            🌧️ RAIN HALTED / CANCELLED
          </span>
        ) : isFinalCompleted ? (
          <span style={{ background: '#fbbf24', color: '#022c22', fontSize: '11px', fontWeight: 900, padding: '4px 12px', borderRadius: '999px', letterSpacing: '0.6px' }}>
            🏁 FINAL OFFICIAL RESULTS
          </span>
        ) : (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(239, 68, 68, 0.22)', border: '1px solid #ef4444', color: '#fecaca', fontSize: '11px', fontWeight: 900, padding: '4px 12px', borderRadius: '999px', letterSpacing: '0.6px' }}>
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#ef4444', display: 'inline-block', animation: 'livePulse 1.2s infinite' }} />
            {isMatchDay ? 'LIVE CHAMPIONSHIP SCOREBOARD' : 'UPCOMING TOURNAMENT'}
          </span>
        )}
        <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#a7f3d0', background: 'rgba(255,255,255,0.08)', padding: '4px 11px', borderRadius: '999px' }}>
          🏠 {sorted.length} {sorted.length === 1 ? 'Loft' : 'Lofts'} • 🎯 Best {countedBirds}/{totalBirds} Birds
        </span>
      </div>

      <h1 style={{ margin: '4px 0 6px', fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif", fontSize: 'clamp(20px, 4vw, 28px)', fontWeight: 800, letterSpacing: '0.5px', textTransform: 'uppercase', color: '#ffffff', textShadow: '0 2px 10px rgba(0,0,0,0.45)', lineHeight: 1.2 }}>
        🏆 {tournament.name || 'High-Flyer Tournament'}
      </h1>

      {cleanRules && (
        <div style={{ fontSize: '12px', fontWeight: 700, color: '#6ee7b7', marginBottom: '10px' }}>
          📜 Under Rules: <span style={{ color: '#f8fafc' }}>{cleanRules}</span>
        </div>
      )}

      {(tournament.organiser || tournament.organiser2) && (
        <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
          {tournament.organiser && (
            <a href={tournament.phone ? `tel:${tournament.phone}` : undefined} style={{ textDecoration: 'none', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(251,191,36,0.45)', borderRadius: '999px', padding: '5px 12px', fontSize: '11.5px', fontWeight: 700, color: '#fef3c7' }}>
              🏆 Org 1: {tournament.organiser}{tournament.phone ? ` (📞 ${tournament.phone})` : ''}
            </a>
          )}
          {(tournament.organiser2 || tournament.phone2) && (
            <a href={tournament.phone2 ? `tel:${tournament.phone2}` : undefined} style={{ textDecoration: 'none', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(251,191,36,0.45)', borderRadius: '999px', padding: '5px 12px', fontSize: '11.5px', fontWeight: 700, color: '#fef3c7' }}>
              🤝 Org 2: {tournament.organiser2 || '-'}{tournament.phone2 ? ` (📞 ${tournament.phone2})` : ''}
            </a>
          )}
        </div>
      )}


            <div style={{ background: 'rgba(0, 0, 0, 0.28)', border: '1px solid rgba(255, 255, 255, 0.14)', borderRadius: '10px', padding: '9px 12px', fontSize: '11.5px', color: '#e2e8f0', lineHeight: 1.7, marginBottom: '10px' }}>
        <div>
          {windowStr && <span>📅 Window: <strong>{windowStr}</strong> • </span>}
          <span>🕊️ Lofts: <strong>{sorted.length}</strong> • </span>
          <span>💰 Fee/Loft: <strong style={{ color: '#fbbf24' }}>₹{tournament.feePerLoft || '0'}</strong></span>
          {Number(tournament.doubleStampFee) > 0 && (
            <span> • 🏅 Double Stamp Fee: <strong style={{ color: '#fcd34d' }}>₹{tournament.doubleStampFee}</strong></span>
          )}
        </div>
        <div>
          <span>🦅 Birds: <strong>{totalBirds} Total ({countedBirds === totalBirds ? `All ${totalBirds} Counted` : `Best ${countedBirds} Counted`})</strong></span>
          {tournament.releaseTime && <span> • ⏰ Udaan: <strong style={{ color: '#6ee7b7' }}>{formatTime12h(tournament.releaseTime)}</strong></span>}
          {tournament.borderLine && <span> • Border: <strong>{formatTime12h(tournament.borderLine)}</strong></span>}
          {tournament.endTime && <span> • Cut-off: <strong>{formatTime12h(tournament.endTime)}</strong></span>}
        </div>
      </div>

      <div style={{ background: 'linear-gradient(90deg, rgba(245,158,11,0.18) 0%, rgba(251,191,36,0.28) 50%, rgba(245,158,11,0.18) 100%)', border: '1px solid rgba(251, 191, 36, 0.5)', borderRadius: '10px', padding: '8px 12px', fontSize: '11.5px', fontWeight: 800, color: '#fef3c7', lineHeight: 1.65 }}>
        <div>
          💰 Prizes: 🥇 1st: <strong style={{ color: '#fbbf24' }}>{tournament.prize1 || '-'}</strong> | 🥈 2nd: <strong style={{ color: '#fff' }}>{tournament.prize2 || '-'}</strong> | 🥉 3rd: <strong style={{ color: '#fcd34d' }}>{tournament.prize3 || '-'}</strong>
          {extraPrizes.map((p, idx) => <span key={idx}> | 🏅 {getOrdinal(idx + 4)}: <strong style={{ color: '#ffffff' }}>{p}</strong></span>)}
        </div>
        {(firstBahadur || lastBahadur || (dsStats && dsStats.prizePool > 0)) && (
          <div style={{ color: '#6ee7b7', marginTop: '2px' }}>
            {firstBahadur && <span>🥇 1st Bahadur: <strong style={{ color: '#fff' }}>{firstBahadur}</strong></span>}
            {firstBahadur && lastBahadur && <span> | </span>}
            {lastBahadur && <span>🦅 Last Bahadur: <strong style={{ color: '#fbbf24' }}>{lastBahadur}</strong></span>}
            {dsStats && dsStats.prizePool > 0 && (
              <span>{(firstBahadur || lastBahadur) ? ' | ' : ''}🏅 Double Stamp Pool: <strong style={{ color: '#fde047' }}>₹{dsStats.prizePool}</strong></span>
            )}
          </div>
        )}
      </div>

      {bahadurWinners && (bahadurWinners.firstBahadur || bahadurWinners.lastBahadur) && (
        <div style={{ marginTop: '8px', background: 'rgba(16, 185, 129, 0.14)', border: '1px solid rgba(52, 211, 153, 0.5)', borderRadius: '10px', padding: '8px 12px', textAlign: 'left', fontSize: '11.5px', color: '#ecfdf5', lineHeight: 1.55 }}>
          {bahadurWinners.firstBahadur && (
            <div>
              🥇 <strong style={{ color: '#6ee7b7' }}>1ST BAHADUR (Day 1):</strong>{' '}
              <strong>{bahadurWinners.firstBahadur.birdName}</strong>
              {bahadurWinners.firstBahadur.ring ? ` (${bahadurWinners.firstBahadur.ring})` : ''} —{' '}
              <strong>{bahadurWinners.firstBahadur.loftName}</strong> ({formatHrsMins(bahadurWinners.firstBahadur.mins)})
            </div>
          )}
          {bahadurWinners.lastBahadur && (
            <div>
              🦅 <strong style={{ color: '#fbbf24' }}>LAST BAHADUR:</strong>{' '}
              <strong>{bahadurWinners.lastBahadur.birdName}</strong>
              {bahadurWinners.lastBahadur.ring ? ` (${bahadurWinners.lastBahadur.ring})` : ''} —{' '}
              <strong>{bahadurWinners.lastBahadur.loftName}</strong> ({formatHrsMins(bahadurWinners.lastBahadur.mins)})
            </div>
          )}
        </div>
      )}

      {dsStats && (
        <div style={{ marginTop: '8px', background: 'rgba(245, 158, 11, 0.16)', border: '1.5px solid #fbbf24', borderRadius: '10px', padding: '9px 12px', textAlign: 'left', fontSize: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
            <span style={{ fontWeight: 900, color: '#fde047', letterSpacing: '0.3px' }}>
              🏅 {isFinalCompleted ? 'DOUBLE STAMP WINNER (LAST TO LAND)' : 'DOUBLE STAMP POOL LEADER'}
              {dsStats.prizePool > 0 ? ` • ₹${dsStats.prizePool} PRIZE` : ''}
            </span>
            <span style={{ fontSize: '11px', fontWeight: 800, color: '#fef3c7' }}>
              🕊️ {dsStats.entries.length} Nominated • {dsStats.stillFlying.length} In Air
            </span>
          </div>
          {dsStats.winner ? (
            <div style={{ marginTop: '4px', color: '#ffffff', fontWeight: 800 }}>
              👑 {dsStats.winner.loftName} — #{dsStats.winner.birdNo} {dsStats.winner.birdName} ({dsStats.winner.ring || 'No Ring'}) • <span style={{ color: '#6ee7b7' }}>⏱ {formatHrsMins(dsStats.winner.mins)}</span> <span style={{ color: '#fde68a', fontSize: '11px' }}>(Landed {formatTime12h(dsStats.winner.landTime)})</span>
            </div>
          ) : (
            <div style={{ marginTop: '4px', color: '#fef3c7', fontSize: '11.5px', fontWeight: 700 }}>
              ⏳ Waiting for first Double Stamp bird to land validly before cut-off...
            </div>
          )}
        </div>
      )}

      {activeLeaders.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${activeLeaders.length}, 1fr)`, gap: '8px', marginTop: '10px', textAlign: 'left' }}>
          {activeLeaders.map((leader, idx) => {
            const medals = ['🥇 1ST LEADER', '🥈 2ND PLACE', '🥉 3RD PLACE'];
            const borders = ['#fbbf24', '#cbd5e1', '#d97706'];
            return (
              <div key={leader.id} onClick={() => onSelectLoft({ ...leader, rank: idx + 1, out: false })} style={{ background: 'rgba(255, 255, 255, 0.1)', border: `1.5px solid ${borders[idx]}`, borderRadius: '10px', padding: '8px 10px', cursor: 'pointer' }}>
                <div style={{ fontSize: '9.5px', fontWeight: 900, color: borders[idx] }}>{medals[idx]}</div>
                <div style={{ fontSize: '12px', fontWeight: 800, color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', margin: '2px 0' }}>{leader.loftName}</div>
                <div style={{ fontSize: '13px', fontWeight: 900, color: '#6ee7b7' }}>⏱ {formatHrsMins(leader.liveTotal)}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
