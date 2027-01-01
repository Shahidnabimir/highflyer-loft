import React from 'react';
import { getReleaseStatus, getLoftTimes, calcBirdMinutes, formatHrsMins, formatTime12h } from './tournamentUtils.js';

export default function ScoreboardTable({ tournament, sorted, totalBirds, countedBirds, onSelectLoft }) {
  const extraCount = (tournament.extraPrizes || []).map((p) => String(p || '').trim()).filter(Boolean).length;
  const totalPrizePositions = 3 + extraCount;

  const renderBirdCell = (loft, i, out, releaseTime, borderLine) => {
    const time = loft.birds?.[i];
    const firstTime = loft.firstRoofTimes?.[i];
    const st = loft.birdStatuses?.[i];
    const mins = calcBirdMinutes(releaseTime, borderLine, tournament.endTime, time);
    const isDropped = mins > 0 && !loft.countedSet.has(i);
    const isRoofBlinking = Boolean(!out && !time && firstTime && st !== 'FLEW_AGAIN' && st !== 'FALCON' && st !== 'WRONG_LANDING');
    const isDS = loft.doubleStampIdx !== null && loft.doubleStampIdx !== undefined && loft.doubleStampIdx !== '' && Number(loft.doubleStampIdx) === i;

    let content = <span style={{ color: '#94a3b8' }}>-</span>;
    if (out) content = <span style={{ color: '#dc2626', fontSize: '10px', fontWeight: 700 }}>OUT</span>;
    else if (st === 'FALCON') content = <span style={{ color: '#dc2626', fontWeight: 700, fontSize: '10px' }}>🦅 FALCON</span>;
    else if (st === 'WRONG_LANDING') content = <span style={{ color: '#dc2626', fontWeight: 700, fontSize: '10px' }}>🚫 WRONG</span>;
    else if (st === 'FLEW_AGAIN') content = <span style={{ color: '#d97706', fontWeight: 700, fontSize: '10px' }}>🔄 FLEW</span>;
    else if (time === 'VOID') content = <span style={{ color: '#dc2626', fontWeight: 700, fontSize: '10px' }}>VOID</span>;
    else if (time) {
      content = (
        <>
          <strong style={{ fontSize: '11px' }}>{formatTime12h(time)}</strong>{' '}
          <span style={{ fontSize: '9.5px', color: isDropped ? '#b45309' : '#15803d', fontWeight: 700 }}>
            ({mins > 0 ? `${formatHrsMins(mins)}${isDropped ? ' SKIP' : ''}` : 'CUT'})
          </span>
        </>
      );
    } else if (isRoofBlinking) {
      content = <span style={{ fontSize: '10px', fontWeight: 900 }}>🔴 ROOF {formatTime12h(firstTime)}</span>;
    }

    return (
      <td
        key={i}
        style={{
          padding: '7px 8px',
          borderLeft: isDS ? '1.5px solid #f59e0b' : '1px solid #e2e8f0',
          borderRight: isDS ? '1.5px solid #f59e0b' : undefined,
          textAlign: 'center',
          whiteSpace: 'nowrap',
          background: isDS ? '#fef3c7' : isDropped ? '#fffbeb' : undefined,
          animation: isRoofBlinking ? 'roofBlink 1s infinite' : undefined,
        }}
      >
        {isDS && (
          <div style={{ fontSize: '8.5px', fontWeight: 900, color: '#b45309', letterSpacing: '0.3px', marginBottom: '1px' }}>
            🏅 DS
          </div>
        )}
        {content}
      </td>
    );
  };


    return (
    <div style={{ background: '#ffffff', borderRadius: '12px', border: '1.5px solid #cbd5e1', boxShadow: '0 6px 18px rgba(15, 23, 42, 0.08)', overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11.5px', textAlign: 'left' }}>
        <thead>
          <tr style={{ background: 'linear-gradient(90deg, #022c22 0%, #064e3b 100%)', color: '#fbbf24' }}>
            <th className="sticky-loft" style={{ padding: '10px 12px', whiteSpace: 'nowrap', fontWeight: 800, background: '#022c22' }}>LOFT OWNER</th>
            {Array.from({ length: totalBirds }, (_, i) => (
              <th key={i} style={{ padding: '10px 8px', borderLeft: '1px solid rgba(255,255,255,0.15)', textAlign: 'center', whiteSpace: 'nowrap', color: '#ffffff', fontWeight: 800 }}>B{i + 1}</th>
            ))}
            <th className="sticky-total" style={{ padding: '10px 12px', borderLeft: '1.5px solid #f59e0b', background: '#0f172a', color: '#fbbf24', textAlign: 'center', whiteSpace: 'nowrap', fontWeight: 900 }}>BEST {countedBirds}</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((loft, rank) => {
            const relStatus = getReleaseStatus(tournament, loft);
            const out = relStatus.isCancelled;
            const isPostponed = Boolean(!out && loft.rescheduledDate && !loft.birdsLocked);
            const isPrizeWinner = !out && !isPostponed && rank < totalPrizePositions && loft.liveTotal > 0;
            const { releaseTime, borderLine } = getLoftTimes(tournament, loft);
            const badge = out ? '❌' : isPostponed ? '🌧️' : rank === 0 && isPrizeWinner ? '🥇' : rank === 1 && isPrizeWinner ? '🥈' : rank === 2 && isPrizeWinner ? '🥉' : isPrizeWinner ? `🏅#${rank + 1}` : `#${rank + 1}`;
            const rowBg = out ? '#fef2f2' : isPostponed ? '#eff6ff' : rank === 0 && isPrizeWinner ? '#fefce8' : isPrizeWinner ? '#f0fdf4' : rank % 2 === 1 ? '#f8fafc' : '#ffffff';
            const hasDS = loft.doubleStampIdx !== null && loft.doubleStampIdx !== undefined && loft.doubleStampIdx !== '' && !out;

            return (
              <tr key={loft.id} style={{ borderBottom: '1px solid #e2e8f0', background: rowBg, color: '#0f172a' }}>
                <td className="sticky-loft" onClick={() => onSelectLoft({ ...loft, rank: rank + 1, out })} style={{ padding: '9px 12px', cursor: 'pointer', whiteSpace: 'nowrap', lineHeight: 1.35, background: rowBg, borderRight: '1px solid #e2e8f0' }}>
                  <strong style={{ fontSize: '12.5px', color: isPrizeWinner ? '#064e3b' : '#0f172a' }}>{badge} {loft.loftName}</strong>
                  {loft.district && <span style={{ fontSize: '10px', color: '#64748b', marginLeft: '4px' }}>({loft.district})</span>}
                  {hasDS && (
                    <span style={{ marginLeft: '5px', padding: '1px 5px', borderRadius: '4px', background: '#fef3c7', border: '1px solid #f59e0b', color: '#b45309', fontSize: '9px', fontWeight: 900 }}>
                      🏅 DS: B{Number(loft.doubleStampIdx) + 1}
                    </span>
                  )}
                  {out && <div style={{ fontSize: '10px', fontWeight: 800, color: '#dc2626' }}>🚫 {relStatus.cancelReason || 'Cancelled'}</div>}
                  {isPostponed && <div style={{ fontSize: '10px', fontWeight: 800, color: '#1d4ed8' }}>🌧️ Rain Postponed → {loft.rescheduledDate}</div>}
                </td>
                {Array.from({ length: totalBirds }, (_, i) => renderBirdCell(loft, i, out, releaseTime, borderLine))}
                <td className="sticky-total" style={{ padding: '8px 12px', borderLeft: '1.5px solid #cbd5e1', fontWeight: 900, fontSize: '12px', textAlign: 'center', whiteSpace: 'nowrap', background: isPrizeWinner ? '#dcfce7' : rowBg, color: out ? '#dc2626' : '#065f46' }}>
                  {out ? '❌ OUT' : formatHrsMins(loft.liveTotal)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
