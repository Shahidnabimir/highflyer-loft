import React, { useState, useEffect } from 'react';
import { getFirestore, collection, addDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { s } from './styles.js';
import TournamentForm from './TournamentForm.jsx';
import TournamentCard from './TournamentCard.jsx';
import TournamentBoard from './TournamentBoard.jsx';

export default function TournamentDashboard({ user }) {
  const db = getFirestore();
  const [list, setList] = useState([]);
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

  return (
    <div>
      <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h2 style={{ margin: 0 }}>Tournaments</h2>
        {!creating && (
          <button style={s.greenBtn} onClick={() => setCreating(true)}>+ Organise New Tournament</button>
        )}
      </div>
      {creating && <TournamentForm user={user} onSave={handleCreate} onCancel={() => setCreating(false)} />}
      {list.map((t) => <TournamentCard key={t.id} t={t} onSelect={setActive} />)}
    </div>
  );
}
