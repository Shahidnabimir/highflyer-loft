import React, { useState } from 'react';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { useLiveTelemetry } from './useLiveTelemetry.js';
import ScoreboardHero from './ScoreboardHero.jsx';
import LiveTelemetryBar from './LiveTelemetryBar.jsx';
import ScoreboardTable from './ScoreboardTable.jsx';
import RainShowerOverlay from './RainShowerOverlay.jsx';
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
  if (!authUser) {
    try { authUser = getAuth().currentUser; } catch (_) { authUser = null; }
  }
  const uid = authUser?.uid || '';
  const email = (authUser?.email || '').toLowerCase();
  const isAdmin = email === 'zoho5780@gmail.com';
  const isOrganiser = Boolean(
    isAdmin ||
    (uid && [tournament.organizerUid, tournament.createdBy].includes(uid)) ||
    (email && tournament.partnerEmail && email === tournament.partnerEmail.toLowerCase().trim())
  );
  const isMunsif = (tournament.lofts || []).some((l) =>
    [email, uid.toLowerCase()].includes((l.munsifId || '').trim().toLowerCase())
  );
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

  const { sorted, totalBirds, countedBirds, isMatchDay, isFinalCompleted, isRainCancelled, showLiveTelemetry, birdsReleased, birdsInAir, recentArrivals } = telemetry;
  const hasCompletedLoft = (tournament.lofts || []).some((l) => l.birdsLocked && (l.totalMinutes || 0) > 0);


    const handleShare = () => {
    const liveUrl = `${window.location.origin}/?live=${tournament.id}`;
    const msg = `🏆 *${(tournament.name || 'Live Tournament').toUpperCase()}* — Scoreboard\n🕊️ Watch real-time bird timings & standings:\n${liveUrl}`;
    if (navigator.share) {
      navigator.share({ title: tournament.name, text: msg, url: liveUrl }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(liveUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleToggleRain = async () => {
    try {
      const db = getFirestore();
      await updateDoc(doc(db, 'tournaments', tournament.id), {
        rainCancelled: !isRainCancelled,
        rainReason: !isRainCancelled ? 'Match Halted / Cancelled Due to Rain' : '',
      });
    } catch (err) {
      alert('Failed to update rain status: ' + err.message);
    }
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
          {isAdmin && (
            <>
              <button type="button" onClick={handleToggleRain} style={{ ...s.darkBtn, background: isRainCancelled ? '#059669' : '#1d4ed8', color: '#fff', fontWeight: 800 }}>
                {isRainCancelled ? '☀️ Clear Rain Status' : '🌧️ Mark Rain / Cancel'}
              </button>
              <button type="button" style={{ ...s.darkBtn, background: '#b45309', color: '#fff' }} onClick={() => setAdminEditMode(true)}>
                🛠️ Admin Edit
              </button>
            </>
          )}
          {isViewer && (isFinalCompleted || hasCompletedLoft) && (
            <button type="button" style={s.greenBtn} onClick={() => printFinalScorecard(tournament)}>📄 Final PDF</button>
          )}
        </div>
      </div>

      <ScoreboardHero tournament={tournament} sorted={sorted} totalBirds={totalBirds} countedBirds={countedBirds} isMatchDay={isMatchDay} isFinalCompleted={isFinalCompleted} isRainCancelled={isRainCancelled} onSelectLoft={setSelectedLoft} />

      {isRainCancelled && (
        <div style={{ position: 'relative', overflow: 'hidden', background: 'linear-gradient(90deg, #0f172a 0%, #1d4ed8 50%, #0f172a 100%)', border: '2px solid #93c5fd', borderRadius: '12px', padding: '16px', marginBottom: '12px', color: '#ffffff', textAlign: 'center', boxShadow: '0 6px 18px rgba(29, 78, 216, 0.3)' }}>
          <RainShowerOverlay />
          <div style={{ position: 'relative', zIndex: 2 }}>
            <div style={{ fontSize: '15.5px', fontWeight: 900, letterSpacing: '0.4px' }}>
              🌧️ TOURNAMENT HALTED / CANCELLED DUE TO RAIN
            </div>
            <div style={{ fontSize: '12px', color: '#dbeafe', marginTop: '4px', fontWeight: 600 }}>
              Official flight timings are paused due to live rain conditions.
            </div>
          </div>
        </div>
      )}

      <LiveTelemetryBar show={showLiveTelemetry} birdsReleased={birdsReleased} birdsInAir={birdsInAir} recentArrivals={recentArrivals} />
      <ScoreboardTable tournament={tournament} sorted={sorted} totalBirds={totalBirds} countedBirds={countedBirds} onSelectLoft={setSelectedLoft} />

      <LoftDetailModal loft={selectedLoft} tournament={tournament} totalBirds={totalBirds} countedBirds={countedBirds} onClose={() => setSelectedLoft(null)} />
    </div>
  );
}
