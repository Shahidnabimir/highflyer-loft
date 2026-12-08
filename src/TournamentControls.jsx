import React, { useState } from 'react';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus } from './tournamentUtils.js';

export default function TournamentControls({ tournament, isOwner }) {
  const db = getFirestore();
  const [loftName, setLoftName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const { isRegClosed } = getTourneyStatus(tournament);

  if (!isOwner) return null;

  if (isRegClosed) {
    return (
      <div style={{ ...s.card, background: '#f1f5f9', color: '#475569' }}>
        <strong>Registration Permanently Locked:</strong> Roster changes closed after {tournament.regEndDate}.
      </div>
    );
  }

  const addLoft = async (e) => {
    e.preventDefault();
    if (!loftName.trim()) return;
    const newLoft = {
      id: Date.now().toString(),
      loftName: loftName.trim(),
      ownerName: ownerName.trim(),
      birds: Array(tournament.birdsCount || 7).fill(''),
      totalMinutes: 0
    };
    await updateDoc(doc(db, 'tournaments', tournament.id), {
      lofts: [...(tournament.lofts || []), newLoft]
    });
    setLoftName('');
    setOwnerName('');
  };

  return (
    <form onSubmit={addLoft} style={s.card}>
      <h4 style={{ margin: '0 0 8px 0' }}>Register Loft (Locks after {tournament.regEndDate})</h4>
      <div style={s.row}>
        <input style={s.input} placeholder="Loft Name *" value={loftName} onChange={(e) => setLoftName(e.target.value)} required />
        <input style={s.input} placeholder="Flyer Name" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
        <button type="submit" style={s.greenBtn}>+ Add Loft</button>
      </div>
    </form>
  );
}
