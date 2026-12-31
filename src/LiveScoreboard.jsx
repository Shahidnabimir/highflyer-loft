import React, { useState } from 'react';
import { getAuth } from 'firebase/auth';
import { s } from './styles.js';
import { getReleaseStatus, getLoftTimes, calcBirdMinutes, formatHrsMins, formatTime12h } from './tournamentUtils.js';
import { useLiveTelemetry } from './useLiveTelemetry.js';
import ScoreboardHero from './ScoreboardHero.jsx';
import LiveTelemetryBar from './LiveTelemetryBar.jsx';
import MunsifGate from './MunsifGate.jsx';
import LoftDetailModal from './LoftDetailModal.jsx';
import { printFinalScorecard } from './printFinalScorecard.js';

export default function LiveScoreboard({ tournament, user, munsifOnly = false, onBack }) {
  const [selectedLoft, setSelectedLoft] = useState(null);
  const [adminEditMode, setAdminEditMode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const telemetry = useLiveTelemetry(tournament);

  if (!tournament) return null;

  let authUser = user;
  if (!authUser) { try { authUser = getAuth().currentUser; } catch (_) { authUser = null; } }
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

  const { sorted, totalBirds, countedBirds, isMatchDay, isFinalCompleted, showLiveTelemetry, sky, birdsReleased, birdsInAir, recentArrivals } = telemetry;
  const hasCompletedLoft = (tournament.lofts || []).some((l) => l.birdsLocked && (l.totalMinutes || 0) > 0);
  const totalPrizePositions = 3 + (tournament.extraPrizes || []).map((p) => String(p || '').trim()).filter(Boolean).length;

  const handleShare = () => {
    const liveUrl = `${window.location.origin}/?live=${tournament.id}`;
    const msg = `🏆 *${(tournament.name || 'Live Tournament').toUpperCase()}* — Scoreboard\n🕊️ Watch real-time bird timings & standings:\n${liveUrl}`;
    if (navigator.share) { navigator.share({ title: tournament.name, text: msg, url: liveUrl }).catch(() => {}); }
    else if (navigator.clipboard) { navigator.clipboard.writeText(liveUrl); setCopiedLink(true); setTimeout(() => setCopiedLink(false), 2500); }
  };

  return (
    <div style={{ fontFamily: "'Inter', 'Segoe UI', Roboto, sans-serif", fontVariantNumeric: 'tabular-nums', maxWidth: '1080px', margin: '0 auto' }}>
      <style>{`
        @import url('https://googleapis.com');
        @keyframes roofBlink { 0%, 100% { background-color: #fee2e2; color: #b91c1c; } 50% { background-color: #dc2626; color: #ffffff; } }
        @keyframes livePulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.4; transform: scale(1.25); } }
        .sticky-loft { position: sticky; left: 0; z-index: 2; }
        .sticky-total { position: sticky; right: 0; z-index: 2; }
      `}</style>

      <div style={{ ...s.row, justifyContent: 'space-between', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
        <button type="button" style={s.darkBtn} onClick={onBack}>← Back to Tournaments</button>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" onClick={handleShare} style={{ ...s.greenBtn, background: 'linear-gradient(135deg, #059669 0%, #047857 100%)', color: '#fff', fontWeight: 800 }}>
            {copiedLink ? '✅ Link Copied!' : '📲 Share Live Link'}
          </button>
          {isAdmin && <button type="button" style={{ ...s.darkBtn, background: '#b45309', color: '#fff' }} onClick={() => setAdminEditMode(true)}>🛠️ Admin Edit</button>}
          {isViewer && (isFinalCompleted || hasCompletedLoft) && <button type="button" style={s.greenBtn} onClick={() => printFinalScorecard(tournament)}>📄 Final PDF</button>}
        </div>
      </div>

      <ScoreboardHero tournament={tournament} sorted={sorted} totalBirds={totalBirds} countedBirds={countedBirds} isMatchDay={isMatchDay} isFinalCompleted={isFinalCompleted} onSelectLoft={setSelectedLoft} />
      <LiveTelemetryBar show={showLiveTelemetry} sky={sky} birdsReleased={birdsReleased} birdsInAir={birdsInAir} recentArrivals={recentArrivals} />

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

              return (
                <tr key={loft.id} style={{ borderBottom: '1px solid #e2e8f0', background: rowBg, color: '#0f172a' }}>
                  <td className="sticky-loft" onClick={() => setSelectedLoft({ ...loft, rank: rank + 1, out })} style={{ padding: '9px 12px', cursor: 'pointer', whiteSpace: 'nowrap', lineHeight: 1.35, background: rowBg, borderRight: '1px solid #e2e8f0' }}>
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
                      <td key={i} style={{ padding: '7px 8px', borderLeft: '1px solid #e2e8f0', textAlign: 'center', whiteSpace: 'nowrap', background: isDropped ? '#fffbeb' : undefined, animation: isRoofBlinking ? 'roofBlink 1s infinite' : undefined }}>
                        {out ? <span style={{ color: '#dc2626', fontSize: '10px', fontWeight: 700 }}>OUT</span>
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
