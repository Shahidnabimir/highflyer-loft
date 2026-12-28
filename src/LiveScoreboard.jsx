import React, { useState } from 'react';
import { getAuth } from 'firebase/auth';
import { s } from './styles.js';
import { getTourneyStatus, getReleaseStatus, getLoftTimes, calcBirdMinutes, calcBestBirdsTotal, formatHrsMins, formatTime12h } from './tournamentUtils.js';
import MunsifGate from './MunsifGate.jsx';
import TournamentBoardHeader from './TournamentBoardHeader.jsx';
import LoftDetailModal from './LoftDetailModal.jsx';
import { printFinalScorecard } from './printFinalScorecard.js';

export default function LiveScoreboard({ tournament, user, munsifOnly = false, onBack }) {
  const [selectedLoft, setSelectedLoft] = useState(null);
  const [adminEditMode, setAdminEditMode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const totalBirds = Number(tournament.totalBirds || tournament.birdsCount) || 7;
  const countedBirds = Math.min(Number(tournament.countedBirds) || totalBirds, totalBirds);

  const authUser = user || getAuth().currentUser;
  const uid = authUser?.uid || '';
  const email = (authUser?.email || '').toLowerCase();
  const isAdmin = email === 'zoho5780@gmail.com';
  const isOrganiser = Boolean(isAdmin || (uid && [tournament.organizerUid, tournament.createdBy].includes(uid)) || (email && tournament.partnerEmail && email === tournament.partnerEmail.toLowerCase().trim()));
  const isMunsif = (tournament.lofts || []).some((l) => [email, uid.toLowerCase()].includes((l.munsifId || '').trim().toLowerCase()));
  const isViewer = !isOrganiser && !isMunsif;

  if (munsifOnly || adminEditMode) {
    return (
      <div>
        <div style={{ marginBottom: '8px' }}>
          <button type="button" style={s.darkBtn} onClick={() => (adminEditMode ? setAdminEditMode(false) : onBack())}>
            ← {adminEditMode ? 'Back to Live Scoreboard' : 'Back to Munsif Portal'}
          </button>
        </div>
        <MunsifGate tournament={tournament} user={user} />
      </div>
    );
  }

  const { isEnded, isMatchDay } = getTourneyStatus(tournament);
  const hasCompletedLoft = (tournament.lofts || []).some((l) => l.birdsLocked && (l.totalMinutes || 0) > 0);
  const sorted = (tournament.lofts || []).map((l) => {
    const { releaseTime, borderLine } = getLoftTimes(tournament, l);
    const { totalMinutes, countedSet } = calcBestBirdsTotal(l.birds || [], releaseTime, borderLine, tournament.endTime, countedBirds);
    return { ...l, liveTotal: totalMinutes, countedSet };
  }).sort((a, b) => {
    const aOut = getReleaseStatus(tournament, a).isCancelled ? 1 : 0;
    const bOut = getReleaseStatus(tournament, b).isCancelled ? 1 : 0;
    return aOut !== bOut ? aOut - bOut : b.liveTotal - a.liveTotal;
  });

  const activeLeaders = sorted.filter((l) => !getReleaseStatus(tournament, l).isCancelled && l.liveTotal > 0).slice(0, 3);

  const handleShareLive = () => {
    const liveUrl = `${window.location.origin}/?live=${tournament.id}`;
    const msg = `🏆 *${(tournament.name || 'Live Tournament').toUpperCase()}* — Live Scoreboard\n🕊️ Watch real-time bird timings & standings:\n${liveUrl}`;
    if (navigator.share) {
      navigator.share({ title: tournament.name, text: msg, url: liveUrl }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(liveUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };


    return (
    <div style={{ fontFamily: "'Inter', 'Segoe UI', Roboto, sans-serif", fontVariantNumeric: 'tabular-nums' }}>
      <style>{`
        @import url('https://googleapis.com');
        @keyframes roofBlink { 0%, 100% { background-color: #fee2e2; color: #b91c1c; } 50% { background-color: #dc2626; color: #ffffff; } }
        @keyframes livePulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.4; transform: scale(1.25); } }
      `}</style>

      <div style={{ ...s.row, justifyContent: 'space-between', marginBottom: '10px', flexWrap: 'wrap', gap: '6px' }}>
        <button type="button" style={s.darkBtn} onClick={onBack}>← Back to Tournaments</button>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <button type="button" onClick={handleShareLive} style={{ ...s.greenBtn, background: '#059669', color: '#fff', fontWeight: 800 }}>
            {copiedLink ? '✅ Link Copied!' : '📲 Share Live Link'}
          </button>
          {isAdmin && <button type="button" style={{ ...s.darkBtn, background: '#b45309', color: '#fff' }} onClick={() => setAdminEditMode(true)}>🛠️ Admin Edit</button>}
          {isViewer && (isEnded || hasCompletedLoft) && <button type="button" style={s.greenBtn} onClick={() => printFinalScorecard(tournament)}>📄 Final PDF</button>}
        </div>
      </div>

      <div style={{
        background: 'linear-gradient(135deg, #022c22 0%, #064e3b 55%, #0f172a 100%)',
        border: '1.5px solid #f59e0b',
        borderRadius: '14px',
        padding: '14px 16px',
        marginBottom: '12px',
        color: '#ffffff',
        boxShadow: '0 8px 20px rgba(2, 44, 34, 0.25)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
          {isEnded ? (
            <span style={{ background: '#fbbf24', color: '#022c22', fontSize: '10.5px', fontWeight: 900, padding: '3px 10px', borderRadius: '999px', letterSpacing: '0.6px' }}>
              🏁 FINAL OFFICIAL RESULTS
            </span>
          ) : (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(239, 68, 68, 0.2)', border: '1px solid #ef4444', color: '#fca5a5', fontSize: '10.5px', fontWeight: 900, padding: '3px 10px', borderRadius: '999px', letterSpacing: '0.6px' }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#ef4444', display: 'inline-block', animation: 'livePulse 1.2s infinite' }} />
              {isMatchDay ? 'LIVE CHAMPIONSHIP SCOREBOARD' : 'UPCOMING TOURNAMENT'}
            </span>
          )}
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#a7f3d0' }}>
            🏠 {sorted.length} Lofts • 🎯 Best {countedBirds} of {totalBirds} Birds
          </span>
        </div>

        <h1 style={{
          margin: '0 0 4px',
          fontFamily: "'Oswald', 'Segoe UI', sans-serif",
          fontSize: '23px',
          fontWeight: 700,
          letterSpacing: '0.8px',
          textTransform: 'uppercase',
          color: '#fbbf24',
          textShadow: '0 2px 6px rgba(0,0,0,0.45)',
          lineHeight: 1.15
        }}>
          🏆 {tournament.name || 'High-Flyer Tournament'}
        </h1>

        {(tournament.clubName || tournament.organizerName || tournament.district) && (
          <div style={{ fontSize: '12px', color: '#d1fae5', fontWeight: 600, marginBottom: activeLeaders.length > 0 ? '12px' : '2px' }}>
            {tournament.clubName || tournament.organizerName ? `Organized by ${tournament.clubName || tournament.organizerName}` : ''}
            {tournament.district ? ` • 📍 ${tournament.district}` : ''}
          </div>
        )}

        {activeLeaders.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${activeLeaders.length}, 1fr)`, gap: '8px', marginTop: '10px' }}>
            {activeLeaders.map((leader, idx) => {
              const medals = ['🥇 1ST', '🥈 2ND', '🥉 3RD'];
              const borderColors = ['#fbbf24', '#cbd5e1', '#d97706'];
              return (
                <div key={leader.id} onClick={() => setSelectedLoft({ ...leader, rank: idx + 1, out: false })} style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: `1px solid ${borderColors[idx]}`,
                  borderRadius: '10px',
                  padding: '8px',
                  cursor: 'pointer'
                }}>
                  <div style={{ fontSize: '10px', fontWeight: 900, color: borderColors[idx], letterSpacing: '0.5px' }}>{medals[idx]}</div>
                  <div style={{ fontSize: '12px', fontWeight: 800, color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', margin: '2px 0' }}>
                    {leader.loftName}
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 900, color: '#6ee7b7' }}>
                    ⏱ {formatHrsMins(leader.liveTotal)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <TournamentBoardHeader tournament={tournament} totalBirds={totalBirds} countedBirds={countedBirds} />


            <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #cbd5e1', boxShadow: '0 4px 14px rgba(15, 23, 42, 0.08)', overflowX: 'auto', padding: '6px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11.5px', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: 'linear-gradient(90deg, #022c22 0%, #064e3b 100%)', color: '#fbbf24' }}>
              <th style={{ padding: '8px 10px', whiteSpace: 'nowrap', fontWeight: 800, letterSpacing: '0.4px' }}>LOFT OWNER</th>
              {Array.from({ length: totalBirds }, (_, i) => (
                <th key={i} style={{ padding: '8px 6px', borderLeft: '1px solid rgba(255,255,255,0.15)', textAlign: 'center', whiteSpace: 'nowrap', color: '#ffffff', fontWeight: 800 }}>
                  B{i + 1}
                </th>
              ))}
              <th style={{ padding: '8px 10px', borderLeft: '1px solid #f59e0b', background: '#0f172a', color: '#fbbf24', textAlign: 'center', whiteSpace: 'nowrap', fontWeight: 900 }}>
                BEST {countedBirds}
              </th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((loft, rank) => {
              const relStatus = getReleaseStatus(tournament, loft);
              const out = relStatus.isCancelled;
              const isPostponed = Boolean(!out && loft.rescheduledDate && !loft.birdsLocked);
              const isTop3 = !out && !isPostponed && rank < 3 && loft.liveTotal > 0;
              const { releaseTime, borderLine } = getLoftTimes(tournament, loft);
              const badge = out ? '❌' : isPostponed ? '🌧️' : rank === 0 && isTop3 ? '🥇' : rank === 1 && isTop3 ? '🥈' : rank === 2 && isTop3 ? '🥉' : `#${rank + 1}`;
              const rowBg = out ? '#fef2f2' : isPostponed ? '#eff6ff' : rank === 0 && isTop3 ? '#fefce8' : isTop3 ? '#f0fdf4' : rank % 2 === 1 ? '#f8fafc' : '#ffffff';

              return (
                <tr key={loft.id} style={{ borderBottom: '1px solid #e2e8f0', background: rowBg, color: '#0f172a' }}>
                  <td onClick={() => setSelectedLoft({ ...loft, rank: rank + 1, out })} style={{ padding: '7px 10px', cursor: 'pointer', whiteSpace: 'nowrap', lineHeight: 1.3 }}>
                    <strong style={{ fontSize: '12px', color: isTop3 ? '#064e3b' : '#0f172a' }}>{badge} {loft.loftName}</strong>
                    {loft.district && <span style={{ fontSize: '10px', color: '#64748b', marginLeft: '4px' }}>({loft.district})</span>}
                    {out && <div style={{ fontSize: '10px', fontWeight: 800, color: '#dc2626' }}>🚫 {relStatus.cancelReason || 'Cancelled'}</div>}
                    {isPostponed && <div style={{ fontSize: '10px', fontWeight: 800, color: '#1d4ed8' }}>🌧️ Rain Postponed → {loft.rescheduledDate}</div>}
                  </td>
                  {Array.from({ length: totalBirds }, (_, i) => {
                    const time = loft.birds?.[i], firstTime = loft.firstRoofTimes?.[i], st = loft.birdStatuses?.[i];
                    const mins = calcBirdMinutes(releaseTime, borderLine, tournament.endTime, time);
                    const isDropped = mins > 0 && !loft.countedSet.has(i);
                    const isRoofBlinking = Boolean(!out && !time && firstTime && st !== 'FLEW_AGAIN' && st !== 'FALCON' && st !== 'WRONG_LANDING');
                    return (
                      <td key={i} style={{ padding: '6px', borderLeft: '1px solid #e2e8f0', textAlign: 'center', whiteSpace: 'nowrap', background: isDropped ? '#fffbeb' : undefined, animation: isRoofBlinking ? 'roofBlink 1s infinite' : undefined }}>
                        {out ? <span style={{ color: '#dc2626', fontSize: '10px' }}>OUT</span>
                          : st === 'FALCON' ? <span style={{ color: '#dc2626', fontWeight: 700, fontSize: '10px' }}>🦅 FALCON</span>
                          : st === 'WRONG_LANDING' ? <span style={{ color: '#dc2626', fontWeight: 700, fontSize: '10px' }}>🚫 WRONG</span>
                          : st === 'FLEW_AGAIN' ? <span style={{ color: '#d97706', fontWeight: 700, fontSize: '10px' }}>🔄 FLEW</span>
                          : time === 'VOID' ? <span style={{ color: '#dc2626', fontWeight: 700, fontSize: '10px' }}>VOID</span>
                          : time ? <><strong style={{ fontSize: '11px' }}>{formatTime12h(time)}</strong> <span style={{ fontSize: '9.5px', color: isDropped ? '#b45309' : '#15803d', fontWeight: 700 }}>({mins > 0 ? `${formatHrsMins(mins)}${isDropped ? ' SKIP' : ''}` : 'CUT'})</span></>
                          : isRoofBlinking ? <span style={{ fontSize: '10px', fontWeight: 900 }}>🔴 ROOF {formatTime12h(firstTime)}</span>
                          : <span style={{ color: '#94a3b8' }}>-</span>}
                      </td>
                    );
                  })}
                  <td style={{ padding: '6px 8px', borderLeft: '1px solid #cbd5e1', fontWeight: 900, fontSize: '11.5px', textAlign: 'center', whiteSpace: 'nowrap', color: out ? '#dc2626' : '#166534' }}>
                    {out ? '❌ OUT' : formatHrsMins(loft.liveTotal)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <LoftDetailModal loft={selectedLoft} tournament={tournament} totalBirds={totalBirds} countedBirds={countedBirds} onClose={() => setSelectedLoft(null)} />
    </div>
  );
}
