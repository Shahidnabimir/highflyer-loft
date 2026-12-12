import React, { useState, useEffect } from 'react';
import { getFirestore, collection, addDoc, doc, updateDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { getTourneyStatus } from './tournamentUtils.js';
import TournamentMenuBox from './TournamentMenuBox.jsx';
import TournamentForm from './TournamentForm.jsx';
import OrganiserRequestForm from './OrganiserRequestForm.jsx';
import TournamentCard from './TournamentCard.jsx';
import TournamentBoard from './TournamentBoard.jsx';
import LiveScoreboard from './LiveScoreboard.jsx';

export default function TournamentDashboard({ user, userProfile }) {
  const db = getFirestore();
  const [list, setList] = useState([]);
  const [view, setView] = useState('live');
  const [year, setYear] = useState(new Date().getFullYear());
  const [activeId, setActiveId] = useState(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    return onSnapshot(collection(db, 'tournaments'), (snap) => {
      setList(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }, [db]);

  const myIds = [user?.uid, userProfile?.legacyUid, (user?.email || '').toLowerCase()].filter(Boolean);
  const isAdmin = userProfile?.role === 'admin' || (user?.email || '').toLowerCase() === 'zoho5780@gmail.com';
  const remaining = Number(userProfile?.tournamentsAllowed ?? 0);
  const canOrganise = isAdmin || (Boolean(userProfile?.isOrganiser) && remaining > 0);
  const isMyOrg = (t) => isAdmin || myIds.includes(t.organizerUid) || myIds.includes(t.createdBy);

  const handleSaveTournament = async (formData) => {
    try {
      const docRef = await addDoc(collection(db, 'tournaments'), {
        ...formData,
        createdBy: user?.uid || '',
        createdAt: serverTimestamp()
      });
      if (!isAdmin && user?.uid && remaining < 999) {
        const next = Math.max(0, remaining - 1);
        await updateDoc(doc(db, 'users', user.uid), { tournamentsAllowed: next, isOrganiser: next > 0 });
      }
      setCreating(false);
      setActiveId(docRef.id);
    } catch (err) {
      alert('Error creating tournament: ' + err.message);
    }
  };

  const active = list.find((t) => t.id === activeId);
  if (active) {
    return isMyOrg(active)
      ? <TournamentBoard tournament={active} user={user} onBack={() => setActiveId(null)} />
      : <LiveScoreboard tournament={active} user={user} userProfile={userProfile} onBack={() => setActiveId(null)} />;
  }

  const mine = list.filter(isMyOrg);
  const filtered = list.filter((t) => {
    if (view === 'mine') return isMyOrg(t);
    const { isMatchDay, isEnded, matchYear } = getTourneyStatus(t);
    if (view === 'live') return isMatchDay && !isEnded;
    if (view === 'upcoming') return !isMatchDay && !isEnded;
    return isEnded && matchYear === year;
  });

  return (
    <div>
      <TournamentMenuBox view={view} setView={setView} year={year} setYear={setYear} onOrganise={() => setCreating(!creating)} myCount={mine.length} />
      {creating && (canOrganise
        ? <TournamentForm user={user} onSave={handleSaveTournament} onCancel={() => setCreating(false)} />
        : <OrganiserRequestForm user={user} onClose={() => setCreating(false)} />
      )}
      {filtered.length === 0 ? (
        <div style={{ padding: '20px', textAlign: 'center', color: '#64748b', background: '#fff', borderRadius: '10px' }}>No tournaments found in this tab.</div>
      ) : (
        filtered.map((t) => <TournamentCard key={t.id} t={t} onSelect={(item) => setActiveId(item.id)} />)
      )}
    </div>
  );
}
