import React, { useState, useEffect } from 'react';
import { getAuth } from 'firebase/auth';
import { getFirestore, collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus } from './tournamentUtils.js';
import TournamentMenuBox from './TournamentMenuBox.jsx';
import TournamentForm from './TournamentForm.jsx';
import TournamentCard from './TournamentCard.jsx';
import TournamentBoard from './TournamentBoard.jsx';
import LiveScoreboard from './LiveScoreboard.jsx';

export default function TournamentDashboard({ user }) {
  const db = getFirestore();
  const uid = user?.uid || getAuth().currentUser?.uid;
  const [list, setList] = useState([]);
  const [view, setView] = useState('live');
  const [year, setYear] = useState(new Date().getFullYear());
  const [editing, setEditing] = useState(null);
  const [activeId, setActiveId] = useState(null);

  useEffect(() => {
    return onSnapshot(collection(db, 'tournaments'), (snap) => {
      const seen = new Set();
      setList(snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((i) => (seen.has(i.id) ? false : seen.add(i.id))));
    });
  }, [db]);

  const handleSave = async (data) => {
    try {
      if (data.id) {
        const { id, ...rest } = data;
        await updateDoc(doc(db, 'tournaments', id), rest);
      } else {
        const ref = await addDoc(collection(db, 'tournaments'), { ...data, createdAt: serverTimestamp() });
        setActiveId(ref.id);
      }
      setView('mine');
      setEditing(null);
    } catch (err) {
      alert('Error saving tournament: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this tournament permanently?')) {
      try { await deleteDoc(doc(db, 'tournaments', id)); setActiveId(null); } catch (err) { alert(err.message); }
    }
  };

  const active = list.find((t) => t.id === activeId);
  if (active && !editing) {
    return view === 'mine'
      ? <TournamentBoard tournament={active} user={user} onBack={() => setActiveId(null)} onEdit={setEditing} onDelete={handleDelete} />
      : <LiveScoreboard tournament={active} onBack={() => setActiveId(null)} />;
  }

  const myList = list.filter((t) => uid && (t.organizerUid === uid || t.createdBy === uid));
  const filtered = view === 'mine' ? myList : list.filter((t) => {
    if (!t.matchDate?.startsWith(String(year))) return false;
    const { isMatchDay, isEnded } = getTourneyStatus(t);
    if (view === 'live') return isMatchDay && !isEnded;
    if (view === 'upcoming') return !isMatchDay && !isEnded;
    return isEnded;
  });

  return (
    <div>
      <TournamentMenuBox view={view} setView={setView} year={year} setYear={setYear} myCount={myList.length}
        onOrganise={() => { setActiveId(null); setEditing(editing ? null : {}); }} />
      {editing && <TournamentForm user={user} initial={editing.id ? editing : null} onSave={handleSave} onCancel={() => setEditing(null)} />}
      {!editing && filtered.length === 0 && (
        <div style={{ ...s.card, textAlign: 'center', color: '#64748b' }}>No {view} tournaments found.</div>
      )}
      {!editing && filtered.map((t) => <TournamentCard key={t.id} t={t} onSelect={(item) => setActiveId(item.id)} />)}
    </div>
  );
}

