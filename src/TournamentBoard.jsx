import React from 'react';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus, calcBirdMinutes } from './tournamentUtils.js';
import TournamentControls from './TournamentControls.jsx';

export default function TournamentBoard({ tournament, user, onBack }) {
  const db = getFirestore();
  const isOwner = user?.uid === (tournament.organizerUid || tournament.createdBy);
  const { badge, isRegClosed, isMatchDay, isEnded } = getTourneyStatus(tournament);

  const updateTime = async (loftId, idx, val) => {
    const updatedLofts = (tournament.lofts || []).map((l) => {
      if (l.id !== loftId) return l;
      const birds = [...l.birds];
      birds[idx] = val;
      const totalMinutes = birds.reduce(
        (sum, t) => sum + calcBirdMinutes(tournament.releaseTime, tournament.borderLine, tournament.endTime, t), 0
      );
      return { ...l, birds, totalMinutes };
    });
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: updatedLofts });
  };

  const removeLoft = async (loftId) => {
    const filtered = (tournament.lofts || []).filter((l) => l.id !== loftId);
    await updateDoc(doc(db, 'tournaments', tournament.id), { lofts: filtered });
  };

  const sorted = [...(tournament.lofts || [])].sort((a, b) => (b.totalMinutes || 0) - (a.totalMinutes || 0));

  return (
    <div>
      <button style={s.darkBtn} onClick={onBack}>← Back to Tournaments</button>
      <div style={s.card}>
        <h2>{tournament.name} ({badge})</h2>
        <p><strong>Rules:</strong> Release {tournament.releaseTime} | Border {tournament.borderLine} | End {tournament.endTime} | Birds: {tournament.birdsCount}</p>
        <p><strong>Prizes:</strong> 1st: {tournament.prize1 || '-'} | 2nd: {tournament.prize2 || '-'} | 3rd: {tournament.prize3 || '-'}</p>
      </div>
      <TournamentControls tournament={tournament} isOwner={isOwner} />
      {sorted.map((loft, rank) => (
        <div key={loft.id} style={s.card}>
          <div style={{ ...s.row, justifyContent: 'space-between' }}>
            <strong>#{rank + 1} {loft.loftName} ({loft.ownerName || 'Flyer'})</strong>
            <strong>Total: {loft.totalMinutes} mins</strong>
          </div>
          <div style={{ ...s.row, flexWrap: 'wrap', marginTop: '8px' }}>
            {loft.birds.map((time, i) => (
              <input key={i} type="time" style={{ ...s.input, width: '110px' }} value={time}
                disabled={!isOwner || !isMatchDay || isEnded} onChange={(e) => updateTime(loft.id, i, e.target.value)} />
            ))}
          </div>
          {isOwner && !isRegClosed && (
            <button style={{ ...s.logoutBtn, marginTop: '8px' }} onClick={() => removeLoft(loft.id)}>Remove Loft</button>
          )}
        </div>
      ))}
    </div>
  );
}
