import React, { useState } from 'react';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus, getLoftTimes, calcBestBirdsTotal } from './tournamentUtils.js';
import TournamentBoardHeader from './TournamentBoardHeader.jsx';
import TournamentControls from './TournamentControls.jsx';
import BatchMunsifAssign from './BatchMunsifAssign.jsx';
import MyLoftsPanel from './MyLoftsPanel.jsx';

export default function TournamentBoard({ tournament, user, onBack, onEdit, onDelete }) {
  const [showLofts, setShowLofts] = useState(false);
  const [showBatchMunsif, setShowBatchMunsif] = useState(false);
  if (!tournament) return <div style={{ ...s.card, textAlign: 'center', color: '#475569' }}>Loading tournament...</div>;

  const db = getFirestore();
  const authUser = user || getAuth().currentUser;
  const uid = authUser?.uid;
  const email = (authUser?.email || '').toLowerCase();
  const isAdmin = email === 'zoho5780@gmail.com';
  const owner = tournament.organizerUid || tournament.createdBy || tournament.userId;
  const isPartner = Boolean(email && tournament.partnerEmail && email === tournament.partnerEmail.toLowerCase().trim());
  const isOwner = Boolean(isAdmin || isPartner || (uid && (!owner || uid === owner)));
  const { isRegClosed, isMatchDay, isEnded } = getTourneyStatus(tournament);

  const totalBirds = Number(tournament.totalBirds || tournament.birdsCount) || 7;
  const countedBirds = Math.min(Number(tournament.countedBirds) || totalBirds, totalBirds);

  const handleDeleteClick = async () => {
    if (typeof onDelete === 'function') return onDelete(tournament.id);
    if (!window.confirm('Are you sure you want to permanently delete this tournament?')) return;
    await deleteDoc(doc(db, 'tournaments', tournament.id));
    onBack?.();
  };

  const handleLogLanding = async (loftId, idx, timeStr, gpsInfo) => {
    const updatedLofts = (tournament.lofts || []).map((l) => {
      if (l.id !== loftId) return l;
      const birds = [...(l.birds || [])], gpsChecks = [...(l.gpsChecks || Array(birds.length).fill(null))];
      birds[idx] = timeStr; gpsChecks[idx] = gpsInfo;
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

      <TournamentBoardHeader tournament={tournament} totalBirds={totalBirds} countedBirds={countedBirds} />

      {/* Upper Row: + Add Loft (Left) & + Add Munsif (Right) */}
      {isOwner && (
        <div style={{ marginBottom: '10px' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <TournamentControls tournament={tournament} isOwner={isOwner} />
            <button
              type="button"
              onClick={() => setShowBatchMunsif((v) => !v)}
              style={{ flex: 1, minWidth: '145px', padding: '10px 12px', borderRadius: '10px', border: showBatchMunsif ? '2px solid #065f46' : '1px solid #cbd5e1', background: showBatchMunsif ? '#065f46' : '#f8fafc', color: showBatchMunsif ? '#fff' : '#0f172a', fontWeight: 800, fontSize: '12.5px', cursor: 'pointer' }}
            >
              {showBatchMunsif ? '✕ Close Add Munsif' : '🛡️ Add Munsif'}
            </button>
          </div>
          {showBatchMunsif && <div style={{ marginTop: '8px' }}><BatchMunsifAssign tournament={tournament} /></div>}
        </div>
      )}

      {/* Lower Bar: My Lofts (Count) -> Opens Loft Grid & Selected Loft Details Below */}
      <button
        type="button"
        onClick={() => setShowLofts((v) => !v)}
        style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: showLofts ? '2px solid #1e3a8a' : '1px solid #cbd5e1', background: showLofts ? '#1e3a8a' : '#fff', color: showLofts ? '#fff' : '#0f172a', fontWeight: 800, fontSize: '13.5px', cursor: 'pointer', marginBottom: '6px' }}
      >
        🕊️ My Lofts ({sorted.length}) {showLofts ? '▲' : '▼'}
      </button>

      <MyLoftsPanel sorted={sorted} tournament={tournament} showList={showLofts} setShowList={setShowLofts} isOwner={isOwner} canEdit={isOwner && isMatchDay && !isEnded} isRegClosed={isRegClosed} onLogLanding={handleLogLanding} onRemove={removeLoft} />
    </div>
  );
}
