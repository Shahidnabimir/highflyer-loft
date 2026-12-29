import React, { useState } from 'react';
import { getAuth } from 'firebase/auth';
import { s } from './styles.js';
import { getTourneyStatus, getReleaseStatus, getLoftTimes, calcBirdMinutes, calcBestBirdsTotal, formatHrsMins, formatTime12h } from './tournamentUtils.js';
import MunsifGate from './MunsifGate.jsx';
import LoftDetailModal from './LoftDetailModal.jsx';
import { printFinalScorecard } from './printFinalScorecard.js';

const getOrdinal = (n) => {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  if (n % 10 === 1) return `${n}st`;
  if (n % 10 === 2) return `${n}nd`;
  if (n % 10 === 3) return `${n}rd`;
  return `${n}th`;
};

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

  const extraPrizes = (tournament.extraPrizes || []).map((p) => String(p || '').trim()).filter(Boolean);
  const totalPrizePositions = 3 + extraPrizes.length;
  const activeLeaders = sorted.filter((l) => !getReleaseStatus(tournament, l).isCancelled && l.liveTotal > 0).slice(0, 3);
  const cleanRules = (tournament.underRules || '').replace(/Piegon/gi, 'Pigeon').replace(/Federarion/gi, 'Federation');
  const windowStr = tournament.matchEndDate && tournament.matchEndDate !== tournament.matchDate
    ? `${tournament.matchDate} → ${tournament.matchEndDate}` : tournament.matchDate;
  const fallbackPrize = tournament.bahadurPigeon || tournament.bahadurPigeonPrize;
  const firstBahadur = tournament.firstBahadurPrize || fallbackPrize;
  const lastBahadur = tournament.lastBahadurPrize || fallbackPrize;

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

      {/* Top Navigation & Share Bar */}
      <div style={{ ...s.row, justifyContent: 'space-between', marginBottom: '10px', flexWrap: 'wrap', gap: '6px' }}>
        <button type="button" style={s.darkBtn} onClick={onBack}>← Back to Tournaments</button>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <button type="button" onClick={handleShareLive} style={{ ...s.greenBtn, background: 'linear-gradient(135deg, #059669 0%, #047857 100%)', color: '#fff', fontWeight: 800, boxShadow: '0 2px 8px rgba(5,150,105,0.3)' }}>
            {copiedLink ? '✅ Link Copied!' : '📲 Share Live Link'}
          </button>
          {isAdmin && <button type="button" style={{ ...s.darkBtn, background: '#b45309', color: '#fff' }} onClick={() => setAdminEditMode(true)}>🛠️ Admin Edit</button>}
          {isViewer && (isEnded || hasCompletedLoft) && <button type="button" style={s.greenBtn} onClick={() => printFinalScorecard(tournament)}>📄 Final PDF</button>}
        </div>
      </div>

      {/* UNIFIED CHAMPIONSHIP HERO & DETAILS BOARD */}
      <div style={{
        background: 'linear-gradient(145deg, #022c22 0%, #064e3b 52%, #0f172a 100%)',
        border: '2px solid #f59e0b',
        borderRadius: '16px',
        padding: '16px',
        marginBottom: '14px',
        color: '#ffffff',
        boxShadow: '0 10px 26px rgba(2, 44, 34, 0.32)',
        textAlign: 'center'
      }}>
        {/* Top Status & Loft Count Row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '6px' }}>
          {isEnded ? (
            <span style={{ background: '#fbbf24', color: '#022c22', fontSize: '10.5px', fontWeight: 900, padding: '4px 12px', borderRadius: '999px', letterSpacing: '0.6px' }}>
              🏁 FINAL OFFICIAL RESULTS
            </span>
          ) : (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(239, 68, 68, 0.22)', border: '1px solid #ef4444', color: '#fca5a5', fontSize: '10.5px', fontWeight: 900, padding: '4px 12px', borderRadius: '999px', letterSpacing: '0.6px' }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#ef4444', display: 'inline-block', animation: 'livePulse 1.2s infinite' }} />
              {isMatchDay ? 'LIVE CHAMPIONSHIP SCOREBOARD' : 'UPCOMING TOURNAMENT'}
            </span>
          )}
          <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#a7f3d0', background: 'rgba(255,255,255,0.08)', padding: '4px 10px', borderRadius: '999px' }}>
            🏠 {sorted.length} {sorted.length === 1 ? 'Loft' : 'Lofts'} • 🎯 Best {countedBirds}/{totalBirds} Birds
          </span>
        </div>

        {/* Bold Red Tournament Name */}
        <h1 style={{
          margin: '4px 0 4px',
          fontFamily: "'Oswald', 'Segoe UI', sans-serif",
          fontSize: '26px',
          fontWeight: 900,
          letterSpacing: '1px',
          textTransform: 'uppercase',
          color: '#ff4d4d',
          textShadow: '0 3px 10px rgba(0,0,0,0.65)',
          lineHeight: 1.15
        }}>
          🏆 {tournament.name || 'High-Flyer Tournament'}
        </h1>

        {/* Under Rules Directly Beneath Tournament Name */}
        {cleanRules && (
          <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#6ee7b7', marginBottom: '12px', letterSpacing: '0.3px' }}>
            📜 Under Rules: <span style={{ color: '#ffffff' }}>{cleanRules}</span>
          </div>
        )}

        {/* Organizers Pills */}
        {(tournament.organiser || tournament.organiser2) && (
          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
            {tournament.organiser && (
              <span style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(251,191,36,0.45)', borderRadius: '999px', padding: '4px 12px', fontSize: '11.5px', fontWeight: 700, color: '#fef3c7' }}>
                🏆 Org 1: {tournament.organiser}{tournament.phone ? ` (📞 ${tournament.phone})` : ''}
              </span>
            )}
            {(tournament.organiser2 || tournament.phone2) && (
              <span style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(251,191,36,0.45)', borderRadius: '999px', padding: '4px 12px', fontSize: '11.5px', fontWeight: 700, color: '#fef3c7' }}>
                🤝 Org 2: {tournament.organiser2 || '-'}{tournament.phone2 ? ` (📞 ${tournament.phone2})` : ''}
              </span>
            )}
          </div>
        )}

        {/* Match Schedule & Fee Info Bar */}
        <div style={{
          background: 'rgba(0, 0, 0, 0.28)',
          border: '1px solid rgba(255, 255, 255, 0.14)',
          borderRadius: '10px',
          padding: '8px 10px',
          fontSize: '11.5px',
          color: '#e2e8f0',
          lineHeight: 1.65,
          marginBottom: '10px'
        }}>
          <div>
            {windowStr && <span>📅 Window: <strong>{windowStr}</strong> • </span>}
            <span>🕊️ Lofts: <strong>{sorted.length}</strong> • </span>
            <span>💰 Fee/Loft: <strong style={{ color: '#fbbf24' }}>₹{tournament.feePerLoft || '0'}</strong></span>
          </div>
          <div>
            <span>🦅 Birds: <strong>{totalBirds} Total ({countedBirds === totalBirds ? `All ${totalBirds} Counted` : `Best ${countedBirds} Counted`})</strong></span>
            {tournament.releaseTime && <span> • ⏰ Udaan: <strong style={{ color: '#6ee7b7' }}>{formatTime12h(tournament.releaseTime)}</strong></span>}
            {tournament.borderLine && <span> • Border: <strong>{formatTime12h(tournament.borderLine)}</strong></span>}
            {tournament.endTime && <span> • Cut-off: <strong>{formatTime12h(tournament.endTime)}</strong></span>}
          </div>
        </div>

        {/* Prize Money Showcase Strip (1st, 2nd, 3rd + All Extra Positions) */}
        <div style={{
          background: 'linear-gradient(90deg, rgba(245,158,11,0.18) 0%, rgba(251,191,36,0.28) 50%, rgba(245,158,11,0.18) 100%)',
          border: '1px solid rgba(251, 191, 36, 0.5)',
          borderRadius: '10px',
          padding: '8px 10px',
          fontSize: '11.5px',
          fontWeight: 800,
          color: '#fef3c7',
          lineHeight: 1.65
        }}>
          <div>
            💰 Prizes: 🥇 1st: <strong style={{ color: '#fbbf24' }}>{tournament.prize1 || '-'}</strong> | 🥈 2nd: <strong style={{ color: '#fff' }}>{tournament.prize2 || '-'}</strong> | 🥉 3rd: <strong style={{ color: '#fcd34d' }}>{tournament.prize3 || '-'}</strong>
            {extraPrizes.map((p, idx) => (
              <span key={idx}> | 🏅 {getOrdinal(idx + 4)}: <strong style={{ color: '#ffffff' }}>{p}</strong></span>
            ))}
          </div>
          {(firstBahadur || lastBahadur) && (
            <div style={{ color: '#6ee7b7', marginTop: '2px' }}>
              🥇 1st Bahadur: <strong style={{ color: '#fff' }}>{firstBahadur || '-'}</strong> | 🦅 Last Bahadur: <strong style={{ color: '#fbbf24' }}>{lastBahadur || '-'}</strong>
            </div>
          )}
        </div>

        {/* Top 3 Live Leaders Mini Podium */}
        {activeLeaders.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${activeLeaders.length}, 1fr)`, gap: '8px', marginTop: '12px', textAlign: 'left' }}>
            {activeLeaders.map((leader, idx) => {
              const medals = ['🥇 1ST LEADER', '🥈 2ND PLACE', '🥉 3RD PLACE'];
              const borderColors = ['#fbbf24', '#cbd5e1', '#d97706'];
              return (
                <div key={leader.id} onClick={() => setSelectedLoft({ ...leader, rank: idx + 1, out: false })} style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: `1.5px solid ${borderColors[idx]}`,
                  borderRadius: '10px',
                  padding: '8px',
                  cursor: 'pointer'
                }}>
                  <div style={{ fontSize: '9.5px', fontWeight: 900, color: borderColors[idx], letterSpacing: '0.5px' }}>{medals[idx]}</div>
                  <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', margin: '2px 0' }}>
                    {leader.loftName}
                  </div>
                  <div style={{ fontSize: '13.5px', fontWeight: 900, color: '#6ee7b7' }}>
                    ⏱ {formatHrsMins(leader.liveTotal)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>


            {/* CHAMPIONSHIP SCOREBOARD TABLE */}
      <div style={{ background: '#ffffff', borderRadius: '12px', border: '1.5px solid #cbd5e1', boxShadow: '0 6px 18px rgba(15, 23, 42, 0.09)', overflowX: 'auto', padding: '6px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11.5px', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: 'linear-gradient(90deg, #022c22 0%, #064e3b 100%)', color: '#fbbf24' }}>
              <th style={{ padding: '9px 10px', whiteSpace: 'nowrap', fontWeight: 800, letterSpacing: '0.4px' }}>LOFT OWNER</th>
              {Array.from({ length: totalBirds }, (_, i) => (
                <th key={i} style={{ padding: '9px 6px', borderLeft: '1px solid rgba(255,255,255,0.15)', textAlign: 'center', whiteSpace: 'nowrap', color: '#ffffff', fontWeight: 800 }}>
                  B{i + 1}
                </th>
              ))}
              <th style={{ padding: '9px 10px', borderLeft: '1.5px solid #f59e0b', background: '#0f172a', color: '#fbbf24', textAlign: 'center', whiteSpace: 'nowrap', fontWeight: 900 }}>
                BEST {countedBirds}
              </th>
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

              return (
                <tr key={loft.id} style={{ borderBottom: '1px solid #e2e8f0', background: rowBg, color: '#0f172a' }}>
                  <td onClick={() => setSelectedLoft({ ...loft, rank: rank + 1, out })} style={{ padding: '8px 10px', cursor: 'pointer', whiteSpace: 'nowrap', lineHeight: 1.3 }}>
                    <strong style={{ fontSize: '12.5px', color: isPrizeWinner ? '#064e3b' : '#0f172a' }}>{badge} {loft.loftName}</strong>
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
                  <td style={{ padding: '7px 10px', borderLeft: '1px solid #cbd5e1', fontWeight: 900, fontSize: '12px', textAlign: 'center', whiteSpace: 'nowrap', background: isPrizeWinner ? '#dcfce7' : undefined, color: out ? '#dc2626' : '#065f46' }}>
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
