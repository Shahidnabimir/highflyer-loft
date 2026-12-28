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

  const { isEnded } = getTourneyStatus(tournament);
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

  return (
    <div>
      <style>{`@keyframes roofBlink { 0%, 100% { background-color: #fee2e2; color: #b91c1c; } 50% { background-color: #dc2626; color: #ffffff; } }`}</style>

      <div style={{ ...s.row, justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
        <button type="button" style={s.darkBtn} onClick={onBack}>← Back to Tournaments</button>
        {isAdmin && <button type="button" style={{ ...s.darkBtn, background: '#b45309', color: '#fff' }} onClick={() => setAdminEditMode(true)}>🛠️ Admin Edit Live Scores</button>}
        {isViewer && (isEnded || hasCompletedLoft) && <button type="button" style={s.greenBtn} onClick={() => printFinalScorecard(tournament)}>📄 Download Final Scorecard (PDF)</button>}
      </div>

      <TournamentBoardHeader tournament={tournament} totalBirds={totalBirds} countedBirds={countedBirds} />

      <div style={{ background: '#fff', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)', overflowX: 'auto', padding: '6px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11.5px', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: '#1e3a8a', color: '#fff' }}>
              <th style={{ padding: '6px 8px', whiteSpace: 'nowrap' }}>Loft Owner</th>
              {Array.from({ length: totalBirds }, (_, i) => <th key={i} style={{ padding: '6px', borderLeft: '1px solid #3b82f6', textAlign: 'center', whiteSpace: 'nowrap' }}>B{i + 1}</th>)}
              <th style={{ padding: '6px 8px', borderLeft: '1px solid #3b82f6', background: '#0f172a', textAlign: 'center', whiteSpace: 'nowrap' }}>Best {countedBirds}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((loft, rank) => {
              const relStatus = getReleaseStatus(tournament, loft);
              const out = relStatus.isCancelled;
              const isPostponed = Boolean(!out && loft.rescheduledDate && !loft.birdsLocked);
              const isTop3 = !out && !isPostponed && rank < 3 && loft.liveTotal > 0;
              const { releaseTime, borderLine } = getLoftTimes(tournament, loft);
              const badge = out ? '❌' : isPostponed ? '🌧️' : rank === 0 && isTop3 ? '🥇1' : rank === 1 && isTop3 ? '🥈2' : rank === 2 && isTop3 ? '🥉3' : `#${rank + 1}`;
              return (
                <tr key={loft.id} style={{ borderBottom: '1px solid #cbd5e1', background: out ? '#fef2f2' : isPostponed ? '#eff6ff' : isTop3 ? '#dcfce7' : '#fff', color: '#0f172a' }}>
                  <td onClick={() => setSelectedLoft({ ...loft, rank: rank + 1, out })} style={{ padding: '6px 8px', cursor: 'pointer', whiteSpace: 'nowrap', lineHeight: 1.25 }}>
                    <strong style={{ fontSize: '12px', color: isTop3 ? '#14532d' : '#0f172a' }}>{badge} {loft.loftName}</strong>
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
                      <td key={i} style={{ padding: '5px 6px', borderLeft: '1px solid #e2e8f0', textAlign: 'center', whiteSpace: 'nowrap', background: isDropped ? '#fffbeb' : undefined, animation: isRoofBlinking ? 'roofBlink 1s infinite' : undefined }}>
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
