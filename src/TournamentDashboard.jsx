import React from 'react';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus, getLoftTimes, calcBestBirdsTotal, formatTime12h } from './tournamentUtils.js';
import TournamentControls from './TournamentControls.jsx';
import BatchMunsifAssign from './BatchMunsifAssign.jsx';
import LoftFlightCard from './LoftFlightCard.jsx';

export default function TournamentBoard({ tournament, user, onBack, onEdit, onDelete }) {
  const db = getFirestore();
  const authUser = user || getAuth().currentUser;
  const uid = authUser?.uid;
  const email = (authUser?.email || '').toLowerCase();
  const isAdmin = email === 'zoho5780@gmail.com';
  const owner = tournament.organizerUid || tournament.createdBy || tournament.userId;
  const isPartner = Boolean(email && tournament.partnerEmail && email === tournament.partnerEmail.toLowerCase().trim());
  const isOwner = Boolean(isAdmin || isPartner || (uid && (!owner || uid === owner)));
  const { badge, isRegClosed, isMatchDay, isEnded } = getTourneyStatus(tournament);

  const totalBirds = Number(tournament.totalBirds || tournament.birdsCount) || 7;
  const countedBirds = Math.min(Number(tournament.countedBirds) || totalBirds, totalBirds);

  const windowStr = tournament.matchEndDate && tournament.matchEndDate !== tournament.matchDate
    ? `${tournament.matchDate} → ${tournament.matchEndDate}` : tournament.matchDate;
  const fallbackPrize = tournament.bahadurPigeon || tournament.bahadurPigeonPrize;
  const firstPrize = tournament.firstBahadurPrize || fallbackPrize;
  const lastPrize = tournament.lastBahadurPrize || fallbackPrize;

  const handleEditClick = () => {
    if (typeof onEdit === 'function') onEdit(tournament);
    else alert('Edit handler not connected. Please refresh the app.');
  };

  const handleDeleteClick = async () => {
    if (typeof onDelete === 'function') {
      await onDelete(tournament.id);
      return;
    }
    if (!window.confirm('Are you sure you want to permanently delete this tournament?')) return;
    try {
      await deleteDoc(doc(db, 'tournaments', tournament.id));
      if (typeof onBack === 'function') onBack();
    } catch (err) {
      alert('Error deleting tournament: ' + err.message);
    }
  };

  const handleLogLanding = async (loftId, idx, timeStr, gpsInfo) => {
    const updatedLofts = (tournament.lofts || []).map((l) => {
      if (l.id !== loftId) return l;
      const birds = [...(l.birds || [])];
      const gpsChecks = [...(l.gpsChecks || Array(birds.length).fill(null))];
      birds[idx] = timeStr;
      gpsChecks[idx] = gpsInfo;
      const { releaseTime, borderLine } = getLoftTimes(tournament, l);
      const { totalMinutes } = calcBestBirdsTotal(birds, releaseTime, borderLine, tournament.endTime, countedBirds);
      return { ...l, birds, gpsChecks, totalMinutes };
    });
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: updatedLofts });
  };

  const removeLoft = async (loftId) => {
    if (!window.confirm('Remove this loft from the tournament?')) return;
    const filtered = (tournament.lofts || []).filter((l) => l.id !== loftId);
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: filtered });
  };

  const loftsWithLiveTotals = (tournament.lofts || []).map((l) => {
    const { releaseTime, borderLine } = getLoftTimes(tournament, l);
    const { totalMinutes } = calcBestBirdsTotal(l.birds || [], releaseTime, borderLine, tournament.endTime, countedBirds);
    return { ...l, totalMinutes };
  });

  const sorted = [...loftsWithLiveTotals].sort((a, b) => (b.totalMinutes || 0) - (a.totalMinutes || 0));

  return (
    <div style={{ color: '#0f172a' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '8px', flexWrap: 'wrap' }}>
        <button type="button" style={{ ...s.darkBtn, width: 'auto', padding: '8px 14px', fontSize: '12px' }} onClick={onBack}>
          ← Back to Tournaments
        </button>
        {(isAdmin || (isOwner && !isRegClosed)) && (
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" style={{ ...s.darkBtn, width: 'auto', padding: '8px 14px', fontSize: '12px', background: '#1e3a8a', color: '#fff' }} onClick={handleEditClick}>
              ✏️ Edit
            </button>
            <button type="button" style={{ width: 'auto', padding: '8px 14px', fontSize: '12px', fontWeight: 700, borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', cursor: 'pointer' }} onClick={handleDeleteClick}>
              🗑️ Delete
            </button>
          </div>
        )}
      </div>

      <div style={{ ...s.card, borderTop: '5px solid #dc2626', background: 'linear-gradient(180deg, #fff5f5 0%, #ffffff 42%)', color: '#0f172a', marginBottom: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', flexWrap: 'wrap', borderBottom: '1px solid #fecaca', paddingBottom: '8px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 900, color: '#dc2626', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              {tournament.name}
            </h2>
            <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#065f46', marginTop: '3px' }}>
              📜 Under Rules: {tournament.underRules || '-'}
            </div>
            <div style={{ fontSize: '12px', color: '#334155', marginTop: '2px' }}>
              🏆 Organiser: <strong>{tournament.organiser || '-'}</strong>{tournament.phone ? ` • 📞 ${tournament.phone}` : ''}
            </div>
          </div>
          <span style={{ padding: '4px 10px', borderRadius: '12px', fontSize: '10px', fontWeight: 800, background: isEnded ? '#1e293b' : '#16a34a', color: '#fff' }}>
            {badge}
          </span>
        </div>

        <div style={{ fontSize: '12px', marginTop: '8px', color: '#1e293b', lineHeight: 1.6 }}>
          <div>
            <strong>📅 Window:</strong> {windowStr} | <strong>🕊️ Lofts:</strong> {(tournament.lofts || []).length} |{' '}
            <strong>🦅 Birds:</strong> {totalBirds} Total ({countedBirds === totalBirds ? `All ${totalBirds} Counted` : `Best ${countedBirds} Counted`})
          </div>
          <div>
            <strong>⏰ Udaan:</strong> {formatTime12h(tournament.releaseTime)} | <strong>Border:</strong> {formatTime12h(tournament.borderLine)} | <strong>Cut-off:</strong> {formatTime12h(tournament.endTime)}
          </div>
          <div style={{ marginTop: '4px', padding: '6px 8px', background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
            <div><strong>💰 Prizes:</strong> 🥇 1st: <strong>{tournament.prize1 || '-'}</strong> | 🥈 2nd: <strong>{tournament.prize2 || '-'}</strong> | 🥉 3rd: <strong>{tournament.prize3 || '-'}</strong></div>
            {(firstPrize || lastPrize) && (
              <div style={{ color: '#b91c1c', marginTop: '2px' }}>
                🥇 <strong>1st Bahadur Prize:</strong> <strong>{firstPrize || '-'}</strong> | 🦅 <strong>Last Bahadur Prize:</strong> <strong>{lastPrize || '-'}</strong>
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gap: '10px', marginBottom: '12px' }}>
        <TournamentControls tournament={tournament} isOwner={isOwner} />
        {isOwner && <BatchMunsifAssign tournament={tournament} />}
      </div>

      {sorted.length === 0 ? (
        <div style={{ ...s.card, textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
          No lofts added yet. Tap <strong>+ Add Loft</strong> above to register the first loft.
        </div>
      ) : (
        sorted.map((loft, rank) => (
          <LoftFlightCard
            key={loft.id}
            loft={loft}
            rank={rank}
            tournament={tournament}
            isOwner={isOwner}
            canEdit={isOwner && isMatchDay && !isEnded}
            isRegClosed={isRegClosed}
            onLogLanding={handleLogLanding}
            onRemove={isOwner && !isRegClosed ? removeLoft : null}
          />
        ))
      )}
    </div>
  );
}
