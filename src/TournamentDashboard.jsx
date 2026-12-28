import React, { useState, useEffect } from 'react';
import { getFirestore, collection, addDoc, doc, updateDoc, deleteDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { getTourneyStatus } from './tournamentUtils.js';
import { sendNewTournamentAlert } from './tournamentEmailHelper.js';
import TournamentMenuBox from './TournamentMenuBox.jsx';
import TournamentForm from './TournamentForm.jsx';
import OrganiserRequestForm from './OrganiserRequestForm.jsx';
import TournamentCard from './TournamentCard.jsx';
import TournamentBoard from './TournamentBoard.jsx';
import LiveScoreboard from './LiveScoreboard.jsx';
import MunsifPortalView from './MunsifPortalView.jsx';
import HomeEntryPortal from './HomeEntryPortal.jsx';
import CompletedFilterBar from './CompletedFilterBar.jsx';

const ADMIN_EMAIL = 'zoho5780@gmail.com';

export default function TournamentDashboard({ user, userProfile }) {
  const db = getFirestore();
  const curYear = new Date().getFullYear();
  const [list, setList] = useState([]);
  const [view, setView] = useState('live');
  const [year, setYear] = useState(curYear);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeId, setActiveId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(null);
  const [munsifMode, setMunsifMode] = useState(false);

  useEffect(() => onSnapshot(collection(db, 'tournaments'), (snap) => setList(snap.docs.map((d) => ({ id: d.id, ...d.data() })))), [db]);

  const myEmail = (user?.email || '').toLowerCase().trim();
  const myIds = [user?.uid, userProfile?.legacyUid, myEmail].filter(Boolean);
  const isAdmin = userProfile?.role === 'admin' || myEmail === ADMIN_EMAIL;
  const remaining = Number(userProfile?.tournamentsAllowed ?? 0);
  const canOrganise = isAdmin || (Boolean(userProfile?.isOrganiser) && remaining > 0);

  const isMyOrg = (t) => {
    if (isAdmin) return true;
    if (myIds.includes(t.organizerUid) || myIds.includes(t.createdBy)) return true;
    const pMail = (t.partnerEmail || '').toLowerCase().trim();
    return Boolean(myEmail && pMail && pMail === myEmail);
  };

  const mine = list.filter(isMyOrg);
  const hasOrganiserRights = canOrganise || mine.length > 0;

  const handleSaveTournament = async (formData) => {
    if (!canOrganise) return alert('Your tournament quota has ended. Request Admin approval for another tournament.');
    try {
      const docRef = await addDoc(collection(db, 'tournaments'), { ...formData, createdBy: user?.uid || '', creatorEmail: myEmail, createdAt: serverTimestamp() });
      if (!isAdmin && user?.uid && remaining < 999) {
        const next = Math.max(0, remaining - 1);
        await updateDoc(doc(db, 'users', user.uid), { tournamentsAllowed: next, isOrganiser: next > 0 });
        if (next === 0) await updateDoc(doc(db, 'organiser_requests', user.uid), { status: 'used' }).catch(() => {});
      }
      if (!isAdmin) sendNewTournamentAlert(formData, myEmail);
      setCreating(false); setView('mine'); setActiveId(docRef.id);
    } catch (err) { alert('Error creating tournament: ' + err.message); }
  };

  const handleUpdateTournament = async (formData) => {
    if (!editing?.id) return;
    if (!isAdmin && getTourneyStatus(editing).isRegClosed) { setEditing(null); return alert('Registration date has ended. Only Admin can edit this tournament.'); }
    try { await updateDoc(doc(db, 'tournaments', editing.id), { ...formData, updatedAt: serverTimestamp() }); setEditing(null); } catch (err) { alert('Error updating tournament: ' + err.message); }
  };

  const handleDeleteTournament = async (id) => {
    const target = list.find((t) => t.id === id);
    if (!target || (!isAdmin && getTourneyStatus(target).isRegClosed)) return alert('Registration date has ended. Only Admin can delete this tournament.');
    if (!window.confirm('Are you sure you want to permanently delete this tournament?')) return;
    try { await deleteDoc(doc(db, 'tournaments', id)); setEditing(null); setActiveId(null); } catch (err) { alert('Error deleting tournament: ' + err.message); }
  };

  const active = list.find((t) => t.id === activeId);
  if (active) {
    if (editing && editing.id === active.id) return <TournamentForm user={user} initial={editing} onSave={handleUpdateTournament} onCancel={() => setEditing(null)} />;
    if (munsifMode) return <LiveScoreboard tournament={active} user={user} userProfile={userProfile} munsifOnly={true} onBack={() => { setMunsifMode(false); setActiveId(null); }} />;
    return isMyOrg(active) && view === 'mine'
      ? <TournamentBoard tournament={active} user={user} onBack={() => { setEditing(null); setActiveId(null); }} onEdit={(t) => setEditing(t)} onDelete={handleDeleteTournament} />
      : <LiveScoreboard tournament={active} user={user} userProfile={userProfile} munsifOnly={false} onBack={() => setActiveId(null)} />;
  }

  const availableYears = Array.from(new Set([curYear, curYear - 1, curYear - 2, ...list.map((t) => getTourneyStatus(t).matchYear)])).sort((a, b) => b - a);
  const qStr = searchQuery.trim().toLowerCase();

  const filtered = list.filter((t) => {
    if (view === 'mine') return isMyOrg(t);
    const { isMatchDay, isEnded, matchYear } = getTourneyStatus(t);
    if (view === 'live') return isMatchDay && !isEnded;
    if (view === 'upcoming') return !isMatchDay && !isEnded;
    if (!isEnded || matchYear !== year) return false;
    if (!qStr) return true;
    const matchName = (t.name || '').toLowerCase().includes(qStr);
    const matchLoft = (t.lofts || []).some((l) => (l.loftName || '').toLowerCase().includes(qStr) || (l.ustad || '').toLowerCase().includes(qStr));
    return matchName || matchLoft;
  });

  return (
    <div>
      <TournamentMenuBox view={view} setView={(v) => { setCreating(false); setEditing(null); setMunsifMode(false); setSearchQuery(''); setView(v); }} year={year} setYear={setYear} onOrganise={() => setCreating((c) => !c)} myCount={mine.length} hasOrganiserRights={hasOrganiserRights} />
      {creating && (canOrganise ? <TournamentForm user={user} onSave={handleSaveTournament} onCancel={() => setCreating(false)} /> : <OrganiserRequestForm user={user} onClose={() => setCreating(false)} />)}
      {view === 'completed' && <CompletedFilterBar year={year} setYear={setYear} searchQuery={searchQuery} setSearchQuery={setSearchQuery} years={availableYears} />}
      {view === 'home_entry' && hasOrganiserRights ? <HomeEntryPortal tournaments={list} isMyOrg={isMyOrg} />
        : view === 'munsif' ? <MunsifPortalView user={user} tournaments={list} canOrganise={hasOrganiserRights} onOpenTourney={(id) => { setMunsifMode(true); setActiveId(id); }} />
        : filtered.length === 0 ? <div style={{ padding: '20px', textAlign: 'center', color: '#64748b', background: '#fff', borderRadius: '10px' }}>No tournaments found in this tab.</div>
        : filtered.map((t) => <TournamentCard key={t.id} t={t} onSelect={(item) => { setMunsifMode(false); setActiveId(item.id); }} />)}
    </div>
  );
}
