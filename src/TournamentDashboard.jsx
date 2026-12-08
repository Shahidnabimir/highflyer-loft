import React, { useState, useEffect } from 'react';
import { getFirestore, collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus } from './tournamentUtils.js';
import TournamentMenuBox from './TournamentMenuBox.jsx';
import TournamentForm from './TournamentForm.jsx';
import TournamentCard from './TournamentCard.jsx';
import TournamentBoard from './TournamentBoard.jsx';

export default function TournamentDashboard({ user }) {
  const db = getFirestore();
  const [list, setList] = useState([]);
  const [view, setView] = useState('upcoming');
  const [year, setYear] = useState(new Date().getFullYear());
  const [editing, setEditing] = useState(null);
  const [active, setActive] = useState(null);

  useEffect(() => {
    return onSnapshot(collection(db, 'tournaments'), (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setList(items);
      if (active) setActive(items.find((i) => i.id === active.id) || null);
    });
  }, [db, active?.id]);

  const handleSave = async (data) => {
    try {
      if (data.id) {
        const { id, ...rest } = data;
        await updateDoc(doc(db, 'tournaments', id), rest);
      } else {
        await addDoc(collection(db, 'tournaments'), { ...data, createdAt: serverTimestamp() });
      }
      setYear(Number(data.matchDate.slice(0, 4)));
      setView(getTourneyStatus(data).isMatchDay ? 'live' : 'upcoming');
      setEditing(null);
    } catch (err) {
      alert('Error saving tournament: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this tournament permanently?')) {
      await deleteDoc(doc(db, 'tournaments', id));
    }
  };

  if (active) return <TournamentBoard tournament={active} user={user} onBack={() => setActive(null)} />;

  const filtered = list.filter((t) => {
    if (!t.matchDate?.startsWith(String(year))) return false;
    const { isMatchDay, isEnded } = getTourneyStatus(t);
    if (view === 'live') return isMatchDay && !isEnded;
    if (view === 'upcoming') return !isMatchDay && !isEnded;
    return isEnded;
  });

  return (
    <div>
      <TournamentMenuBox view={view} setView={setView} year={year} setYear={setYear} onOrganise={() => setEditing(editing ? null : {})} />
      {editing && <TournamentForm user={user} initial={editing.id ? editing : null} onSave={handleSave} onCancel={() => setEditing(null)} />}
      {!editing && filtered.length === 0 && (
        <div style={{ ...s.card, textAlign: 'center', color: '#64748b' }}>No {view} tournaments found for {year}.</div>
      )}
      {!editing && filtered.map((t) => (
        <TournamentCard key={t.id} t={t} user={user} onSelect={setActive} onEdit={setEditing} onDelete={handleDelete} />
      ))}
    </div>
  );
}
