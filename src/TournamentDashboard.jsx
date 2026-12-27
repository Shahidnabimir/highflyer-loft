import React from 'react';
import React from 'react';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus, getLoftTimes, calcBestBirdsTotal } from './tournamentUtils.js';
import TournamentBoardHeader from './TournamentBoardHeader.jsx';
import TournamentControls from './TournamentControls.jsx';
import BatchMunsifAssign from './BatchMunsifAssign.jsx';
import LoftFlightCard from './LoftFlightCard.jsx';

export default function TournamentBoard({ tournament, tourney, selectedTournament, user, onBack, onEdit, onDelete }) {
  const activeTourney = tournament || tourney || selectedTournament;
  if (!activeTourney) {
    return (
      <div style={{ ...s.card, textAlign: 'center', color: '#475569', padding: '20px' }}>
        Loading tournament details...
      </div>
    );
  }

  const db = getFirestore();
  const authUser = user || getAuth().currentUser;
  const uid = authUser?.uid;
  const email = (authUser?.email || '').toLowerCase();
  const isAdmin = email === 'zoho5780@gmail.com';
  const owner = activeTourney.organizerUid || activeTourney.createdBy || activeTourney.userId;
  const isPartner = Boolean(email && activeTourney.partnerEmail && email === activeTourney.partnerEmail.toLowerCase().trim());
  const isOwner = Boolean(isAdmin || isPartner || (uid && (!owner || uid === owner)));
  const { badge, isRegClosed, isMatchDay, isEnded } = getTourneyStatus(activeTourney);

  const totalBirds = Number(activeTourney.totalBirds || activeTourney.birdsCount) || 7;
  const countedBirds = Math.min(Number(activeTourney.countedBirds) || totalBirds, totalBirds);



  const handleDeleteClick = async () => {
    if (typeof onDelete === 'function') return onDelete(tournament.id);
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
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: (tournament.lofts || []).filter((l) => l.id !== loftId) });
  };

  const sorted = (tournament.lofts || []).map((l) => {
    const { releaseTime, borderLine } = getLoftTimes(tournament, l);
    const { totalMinutes } = calcBestBirdsTotal(l.birds || [], releaseTime, borderLine, tournament.endTime, countedBirds);
    return { ...l, totalMinutes };
  }).sort((a, b) => (b.totalMinutes || 0) - (a.totalMinutes || 0));

  return (
    <div style={{ color: '#0f172a' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '8px', flexWrap: 'wrap' }}>
        <button type="button" style={{ ...s.darkBtn, width: 'auto', padding: '8px 14px', fontSize: '12px' }} onClick={onBack}>← Back to Tournaments</button>
        {(isAdmin || (isOwner && !isRegClosed)) && (
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" style={{ ...s.darkBtn, width: 'auto', padding: '8px 14px', fontSize: '12px', background: '#1e3a8a', color: '#fff' }} onClick={() => onEdit?.(tournament)}>✏️ Edit</button>
            <button type="button" style={{ width: 'auto', padding: '8px 14px', fontSize: '12px', fontWeight: 700, borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', cursor: 'pointer' }} onClick={handleDeleteClick}>🗑️ Delete</button>
          </div>
        )}
      </div>

      <TournamentBoardHeader tournament={tournament} badge={badge} isEnded={isEnded} totalBirds={totalBirds} countedBirds={countedBirds} />

      <div style={{ display: 'grid', gap: '10px', marginBottom: '12px' }}>
        <TournamentControls tournament={tournament} isOwner={isOwner} />
        {isOwner && <BatchMunsifAssign tournament={tournament} />}
      </div>

      {sorted.length === 0 ? (
        <div style={{ ...s.card, textAlign: 'center', color: '#64748b', fontSize: '13px' }}>No lofts added yet. Tap <strong>+ Add Loft</strong> above to register the first loft.</div>
      ) : (
        sorted.map((loft, rank) => (
          <LoftFlightCard key={loft.id} loft={loft} rank={rank} tournament={tournament} isOwner={isOwner} canEdit={isOwner && isMatchDay && !isEnded} onLogLanding={handleLogLanding} onRemove={isOwner && !isRegClosed ? removeLoft : null} />
        ))
      )}
    </div>
  );
}
