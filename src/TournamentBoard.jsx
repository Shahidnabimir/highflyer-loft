import React from 'react';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus, calcBirdMinutes } from './tournamentUtils.js';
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
  const isOwner = Boolean(isAdmin || (uid && (!owner || uid === owner)));
  const { badge, isRegClosed, isMatchDay, isEnded } = getTourneyStatus(tournament);
  const windowStr = tournament.matchEndDate && tournament.matchEndDate !== tournament.matchDate
    ? `${tournament.matchDate} → ${tournament.matchEndDate}` : tournament.matchDate;

  const handleEditClick = () => {
    if (typeof onEdit === 'function') {
      onEdit(tournament);
    } else {
      alert('Edit handler not connected. Please refresh the app.');
    }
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
      const birds = [...l.birds], gpsChecks = [...(l.gpsChecks || Array(birds.length).fill(null))];
      birds[idx] = timeStr; gpsChecks[idx] = gpsInfo;
      const totalMinutes = birds.reduce((sum, t) => sum + calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, t), 0);
      return { ...l, birds, gpsChecks, totalMinutes };
    });
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: updatedLofts });
  };

  const removeLoft = async (loftId) => {
    if (!window.confirm('Remove this loft from the tournament?')) return;
    const filtered = (tournament.lofts || []).filter((l) => l.id !== loftId);
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: filtered });
  };

  const sorted = [...(tournament.lofts || [])].sort((a, b) => (b.totalMinutes || 0) - (a.totalMinutes || 0));

  return (
    <div>
      <button type="button" style={s.darkBtn} onClick={onBack}>← Back to Tournaments</button>
      <div style={s.card}>
        <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <h2 style={{ margin: 0 }}>{tournament.name} ({badge})</h2>
          {isOwner && !isRegClosed && (
            <div style={s.row}>
              <button type="button" style={{ ...s.darkBtn, padding: '6px 12px', fontSize: '12px' }} onClick={handleEditClick}>✏️ Edit</button>
              <button type="button" style={{ ...s.logoutBtn, padding: '6px 12px', fontSize: '12px' }} onClick={handleDeleteClick}>🗑️ Delete</button>
            </div>
          )}
        </div>
        <p><strong>Window:</strong> {windowStr} | <strong>Udaan:</strong> {tournament.releaseTime} | <strong>Border:</strong> {tournament.borderLine} | <strong>Cut-off:</strong> {tournament.endTime}</p>
        <p><strong>Prizes:</strong> 1st: {tournament.prize1 || '-'} | 2nd: {tournament.prize2 || '-'} | 3rd: {tournament.prize3 || '-'}</p>
      </div>
      <TournamentControls tournament={tournament} isOwner={isOwner} />
      {isOwner && <BatchMunsifAssign tournament={tournament} />}
      {sorted.map((loft, rank) => (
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
      ))}
    </div>
  );
}
