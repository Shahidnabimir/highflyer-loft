import React from 'react';
import { getTourneyStatus, getReleaseStatus, getLoftTimes, calcBirdMinutes, calcBestBirdsTotal, getBahadurPigeon, getDoubleStampWinner, formatHrsMins, formatTime12h } from './tournamentUtils.js';
import CardLiveStrip from './CardLiveStrip.jsx';
import RainShowerOverlay from './RainShowerOverlay.jsx';

const toMins = (str) => {
  if (!str || typeof str !== 'string' || !str.includes(':')) return -1;
  const [h, m] = str.split(':').map(Number);
  return Number.isNaN(h) || Number.isNaN(m) ? -1 : h * 60 + m;
};

export default function TournamentCard({ t, onSelect }) {
  const { badge, isEnded, isMatchDay } = getTourneyStatus(t);
  const bahadur = getBahadurPigeon(t);
  const dsStats = getDoubleStampWinner(t);
  const totalBirds = Number(t.totalBirds || t.birdsCount) || 7;
  const countedBirds = Math.min(Number(t.countedBirds) || totalBirds, totalBirds);
  const lofts = Array.isArray(t.lofts) ? t.lofts : [];
  const windowStr = t.matchEndDate && t.matchEndDate !== t.matchDate ? `${t.matchDate} → ${t.matchEndDate}` : t.matchDate;
  const cleanRules = (t.underRules || '').replace(/Piegon/gi, 'Pigeon').replace(/Federarion/gi, 'Federation');

  const activeLofts = lofts.filter((l) => !getReleaseStatus(t, l).isCancelled && !(l.rescheduledDate && !l.birdsLocked));
  const endStr = t.matchEndDate || t.matchDate || '';
  const todayStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const isMultiDayOngoing = Boolean(endStr && todayStr < endStr);
  const isRainCancelled = Boolean(t.rainCancelled);
  const allLocked = !isMultiDayOngoing && activeLofts.length > 0 && activeLofts.every((l) => Boolean(l.birdsLocked));
  const isDone = Boolean(isEnded || allLocked);
  const isLiveNow = Boolean(isMatchDay && !isDone && !isRainCancelled);

  let released = 0;
  let inAir = 0;
  const arrivals = [];

  if (isLiveNow) {
    activeLofts.forEach((loft) => {
      const { releaseTime, borderLine } = getLoftTimes(t, loft);
      for (let i = 0; i < totalBirds; i += 1) {
        released += 1;
        const land = loft.birds?.[i];
        const roof = loft.firstRoofTimes?.[i];
        const st = loft.birdStatuses?.[i];
        if (!land && !['FALCON', 'WRONG_LANDING'].includes(st)) inAir += 1;
        const ts = land && land !== 'VOID' ? land : roof;
        if (ts && !['FALCON', 'WRONG_LANDING'].includes(st)) {
          arrivals.push({
            id: `${loft.id}-${i}`,
            loftName: loft.loftName,
            birdNo: i + 1,
            rawTime: ts,
            sortM: toMins(ts),
            confirmed: Boolean(land && land !== 'VOID'),
            flewAgain: st === 'FLEW_AGAIN',
            mins: calcBirdMinutes(releaseTime, borderLine, t.endTime, ts),
          });
        }
      }
    });
    arrivals.sort((a, b) => b.sortM - a.sortM);
  }

  const ranked = lofts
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
        position: 'relative',
        overflow: 'hidden',
        cursor: 'pointer',
        background: isRainCancelled
          ? 'linear-gradient(145deg, #0f172a 0%, #1e3a8a 60%, #0f172a 100%)'
          : 'linear-gradient(145deg, #022c22 0%, #064e3b 55%, #0f172a 100%)',
        border: isRainCancelled ? '2px solid #60a5fa' : '1.5px solid #f59e0b',
        borderRadius: '14px',
        padding: '15px',
        marginBottom: '12px',
        color: '#ffffff',
        boxShadow: '0 8px 20px rgba(2, 44, 34, 0.22)',
        fontFamily: "'Inter', 'Segoe UI', Roboto, sans-serif",
        fontVariantNumeric: 'tabular-nums',
        boxSizing: 'border-box',
        width: '100%',
      }}
    >
      {isRainCancelled && <RainShowerOverlay />}

      <div style={{ position: 'relative', zIndex: 2 }}>
        {/* Top Row: Tournament Name FIRST + Status Badge */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
          <div>
            <strong style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif", fontSize: '20px', fontWeight: 800, letterSpacing: '0.3px', color: '#ffffff', textTransform: 'uppercase', lineHeight: 1.2, display: 'block' }}>
              {t.name}
            </strong>
            {cleanRules && (
              <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#6ee7b7', marginTop: '4px' }}>
                📜 Under Rules: <span style={{ color: '#f8fafc' }}>{cleanRules}</span>
              </div>
            )}
          </div>
          <span style={{ padding: '4px 10px', borderRadius: '999px', fontSize: '10px', fontWeight: 900, letterSpacing: '0.5px', background: isRainCancelled ? '#2563eb' : isDone ? '#fbbf24' : isLiveNow ? '#ef4444' : '#10b981', color: isRainCancelled || isLiveNow ? '#ffffff' : '#022c22', whiteSpace: 'nowrap', flexShrink: 0 }}>
            {isRainCancelled ? '🌧️ RAIN SHOWERING' : isDone ? '🏁 COMPLETED' : isLiveNow ? '🔴 LIVE IN FLIGHT' : badge}
          </span>
        </div>

        {isRainCancelled && (
          <div style={{ marginTop: '8px', padding: '7px 10px', borderRadius: '8px', background: 'rgba(30, 58, 138, 0.75)', border: '1px solid #93c5fd', fontSize: '11.5px', fontWeight: 800, color: '#dbeafe' }}>
            🌧️ Live Rain Alert: Tournament Paused / Cancelled Due to Rain
          </div>
        )}

        {(t.organiser || t.organiser2) && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
            {t.organiser && (
              <a href={t.phone ? `tel:${t.phone}` : undefined} onClick={(e) => e.stopPropagation()} style={{ textDecoration: 'none', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(251,191,36,0.35)', borderRadius: '999px', padding: '3px 10px', fontSize: '11px', fontWeight: 700, color: '#fef3c7' }}>
                📞 {t.organiser}{t.phone ? ` • ${t.phone}` : ''}
              </a>
            )}
            {t.organiser2 && (
              <a href={t.phone2 ? `tel:${t.phone2}` : undefined} onClick={(e) => e.stopPropagation()} style={{ textDecoration: 'none', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(251,191,36,0.35)', borderRadius: '999px', padding: '3px 10px', fontSize: '11px', fontWeight: 700, color: '#fef3c7' }}>
                📞 {t.organiser2}{t.phone2 ? ` • ${t.phone2}` : ''}
              </a>
            )}
          </div>
        )}

        <CardLiveStrip isLiveNow={isLiveNow} released={released} cameDown={Math.max(0, released - inAir)} inAir={inAir} arrivals={arrivals} />

        <div style={{ marginTop: '8px', padding: '8px 10px', borderRadius: '8px', background: 'rgba(0, 0, 0, 0.28)', border: '1px solid rgba(255, 255, 255, 0.14)', fontSize: '11.5px', color: '#e2e8f0', lineHeight: 1.6 }}>
          <div>
            📅 <strong>{windowStr}</strong> • 🕊️ <strong>{lofts.length} {lofts.length === 1 ? 'Loft' : 'Lofts'}</strong> • 🦅 <strong>{totalBirds} Birds (Best {countedBirds})</strong>
            {t.feePerLoft && <span> • 💰 Fee: <strong style={{ color: '#fbbf24' }}>₹{t.feePerLoft}</strong></span>}
            {dsStats && dsStats.prizePool > 0 && <span> • 🏅 DS Pool: <strong style={{ color: '#fde047' }}>₹{dsStats.prizePool}</strong></span>}
          </div>
          <div style={{ fontSize: '11px', color: '#cbd5e1', marginTop: '2px' }}>
            ⏰ Udaan: <strong style={{ color: '#6ee7b7' }}>{formatTime12h(t.releaseTime)}</strong> • Border: <strong>{formatTime12h(t.borderLine)}</strong> • Cut-off: <strong>{formatTime12h(t.endTime)}</strong>
          </div>
        </div>

        {winner && (
          <div style={{ marginTop: '8px', padding: '7px 10px', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.18)', border: '1px solid #34d399', fontSize: '11.5px', color: '#ecfdf5', lineHeight: 1.5 }}>
            <div>🥇 <strong style={{ color: '#fbbf24' }}>{isDone ? 'WINNER' : 'CURRENT LEADER'}:</strong> <strong>{winner.loftName}</strong> — <strong style={{ color: '#6ee7b7' }}>{formatHrsMins(winner.liveTotal)}</strong></div>
            {runnerUp && <div>🥈 <strong>{isDone ? 'RUNNER-UP' : '2ND PLACE'}:</strong> <strong>{runnerUp.loftName}</strong> — <strong>{formatHrsMins(runnerUp.liveTotal)}</strong></div>}
          </div>
        )}

        {(bahadur || dsStats) && (
          <div style={{ marginTop: '6px', padding: '7px 10px', borderRadius: '8px', background: 'rgba(245, 158, 11, 0.16)', border: '1px solid rgba(251, 191, 36, 0.55)', fontSize: '11px', color: '#fef3c7', lineHeight: 1.55 }}>
            {bahadur?.firstBahadur && <div>🥇 <strong>1ST BAHADUR (Day 1):</strong> <strong>{bahadur.firstBahadur.birdName}</strong>{bahadur.firstBahadur.ring ? ` (${bahadur.firstBahadur.ring})` : ''} — <strong>{bahadur.firstBahadur.loftName}</strong> ({formatHrsMins(bahadur.firstBahadur.mins)})</div>}
            {bahadur?.lastBahadur && <div>🦅 <strong>LAST BAHADUR:</strong> <strong>{bahadur.lastBahadur.birdName}</strong>{bahadur.lastBahadur.ring ? ` (${bahadur.lastBahadur.ring})` : ''} — <strong>{bahadur.lastBahadur.loftName}</strong> ({formatHrsMins(bahadur.lastBahadur.mins)})</div>}
            {dsStats && (
              <div style={{ color: '#fde047', marginTop: '1px' }}>
                🏅 <strong>{isDone ? 'DOUBLE STAMP WINNER' : 'DOUBLE STAMP LEADER'}{dsStats.prizePool > 0 ? ` (₹${dsStats.prizePool})` : ''}:</strong>{' '}
                {dsStats.winner ? (
                  <><strong>{dsStats.winner.birdName}</strong>{dsStats.winner.ring ? ` (${dsStats.winner.ring})` : ''} — <strong>{dsStats.winner.loftName}</strong> ({formatHrsMins(dsStats.winner.mins)})</>
                ) : (
                  <span>{dsStats.entries.length} Nominated • {dsStats.stillFlying.length} In Air</span>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

