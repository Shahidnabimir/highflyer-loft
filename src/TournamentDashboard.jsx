import React, { useState, useEffect } from 'react';
import { getFirestore, collection, addDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus } from './tournamentUtils.js';
import TournamentMenuBox from './TournamentMenuBox.jsx';
import TournamentForm from './TournamentForm.jsx';
import TournamentCard from './TournamentCard.jsx';
import TournamentBoard from './TournamentBoard.jsx';

export default function TournamentDashboard({ user }) {
  const db = getFirestore();
  const [list, setList] = useState([]);
  const [view, setView] = useState('live');
  const [year, setYear] = useState(new Date().getFullYear());
  const [creating, setCreating] = useState(false);
  const [active, setActive] = useState(null);

  useEffect(() => {
    return onSnapshot(collection(db, 'tournaments'), (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setList(items);
      if (active) setActive(items.find((i) => i.id === active.id) || null);
    });
  }, [db, active?.id]);

  const handleCreate = async (data) => {
    await addDoc(collection(db, 'tournaments'), { ...data, createdAt: serverTimestamp() });
    setCreating(false);
  };

  if (active) {
    return <TournamentBoard tournament={active} user={user} onBack={() => setActive(null)} />;
  }

  const filtered = list.filter((t) => {
    if (!t.matchDate?.startsWith(String(year))) return false;
    const { isMatchDay, isEnded } = getTourneyStatus(t);
    if (view === 'live') return isMatchDay && !isEnded;
    if (view === 'upcoming') return !isMatchDay && !isEnded;
    return isEnded;
  });

  return (
    <div>
      <TournamentMenuBox
        view={view} setView={setView} year={year} setYear={setYear}
        onOrganise={() => setCreating(!creating)}
      />
      {creating && <TournamentForm user={user} onSave={handleCreate} onCancel={() => setCreating(false)} />}
      {!creating && filtered.length === 0 && (
        <div style={{ ...s.card, textAlign: 'center', color: '#64748b' }}>
          No {view} tournaments found for {year}.
        </div>
      )}
      {!creating && filtered.map((t) => <TournamentCard key={t.id} t={t} onSelect={setActive} />)}
    </div>
  );
}
