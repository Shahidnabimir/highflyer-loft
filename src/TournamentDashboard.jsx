import React, { useState, useEffect } from 'react';
import emailjs from '@emailjs/browser';
import { getFirestore, collection, addDoc, doc, updateDoc, deleteDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { getTourneyStatus, formatTime12h } from './tournamentUtils.js';
import TournamentMenuBox from './TournamentMenuBox.jsx';
import TournamentForm from './TournamentForm.jsx';
import OrganiserRequestForm from './OrganiserRequestForm.jsx';
import TournamentCard from './TournamentCard.jsx';
import TournamentBoard from './TournamentBoard.jsx';
import LiveScoreboard from './LiveScoreboard.jsx';
import MunsifPortalView from './MunsifPortalView.jsx';

const ADMIN_EMAIL = 'zoho5780@gmail.com';
const EMAILJS_SERVICE_ID = 'service_s2m1xaf';
const EMAILJS_TEMPLATE_ID = 'template_cbkwzvn';
const EMAILJS_PUBLIC_KEY = 'f5-_hqgKBMHPvfz2L';

export default function TournamentDashboard({ user, userProfile }) {
  const db = getFirestore();
  const [list, setList] = useState([]);
  const [view, setView] = useState('live');
  const [year, setYear] = useState(new Date().getFullYear());
  const [activeId, setActiveId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(null);
  const [munsifMode, setMunsifMode] = useState(false);

  useEffect(() => {
    return onSnapshot(collection(db, 'tournaments'), (snap) => {
      setList(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }, [db]);

  const myEmail = (user?.email || '').toLowerCase().trim();
  const myUid = (user?.uid || '').toLowerCase().trim();
  const myIds = [user?.uid, userProfile?.legacyUid, myEmail].filter(Boolean);
  const isAdmin = userProfile?.role === 'admin' || myEmail === ADMIN_EMAIL;
  const remaining = Number(userProfile?.tournamentsAllowed ?? 0);
  const canOrganise = isAdmin || (Boolean(userProfile?.isOrganiser) && remaining > 0);
  const isMyOrg = (t) => isAdmin || myIds.includes(t.organizerUid) || myIds.includes(t.createdBy);
  const mine = list.filter(isMyOrg);

  const munsifCount = list.reduce((sum, t) => {
    const matches = (t.lofts || []).filter((l) => [myEmail, myUid].includes((l.munsifId || '').toLowerCase().trim()));
    return sum + matches.length;
  }, 0);
  const canAccessMunsif = canOrganise || mine.length > 0 || munsifCount > 0;

  const handleSaveTournament = async (formData) => {
    if (!canOrganise) return alert('Your tournament quota has ended. Request Admin approval for another tournament.');
    try {
      const docRef = await addDoc(collection(db, 'tournaments'), {
        ...formData,
        createdBy: user?.uid || '',
        creatorEmail: myEmail,
        createdAt: serverTimestamp()
      });

      if (!isAdmin && user?.uid && remaining < 999) {
        const next = Math.max(0, remaining - 1);
        await updateDoc(doc(db, 'users', user.uid), { tournamentsAllowed: next, isOrganiser: next > 0 });
        if (next === 0) {
          await updateDoc(doc(db, 'organiser_requests', user.uid), { status: 'used' }).catch(() => {});
        }
      }

      if (!isAdmin) {
        const createdTime = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
        const tourneyAlert = [
          '🏆 HIGH-FLYER LOFT — NEW TOURNAMENT CREATED',
          '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
          `   • Tournament Name  : ${formData.name}`,
          `   • Organiser 1      : ${formData.organiser} (${formData.phone})`,
          `   • Organiser 2      : ${formData.organiser2 || '-'} (${formData.phone2 || '-'})`,
          `   • Organiser 3      : ${formData.organiser3 || '-'} (${formData.phone3 || '-'})`,
          `   • Entry Fee / Loft : ${formData.feePerLoft || '-'}`,
          `   • Match Window     : ${formData.matchDate} → ${formData.matchEndDate}`,
          `   • Udaan / Cut-Off  : ${formatTime12h(formData.releaseTime)} / ${formatTime12h(formData.endTime)}`,
          `   • Created By Gmail : ${myEmail} at ${createdTime}`,
          '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'
        ].join('\n');

        emailjs.send(
          EMAILJS_SERVICE_ID,
          EMAILJS_TEMPLATE_ID,
          { to_email: ADMIN_EMAIL, email: ADMIN_EMAIL, otp_code: tourneyAlert, otp: tourneyAlert, passcode: tourneyAlert, message: tourneyAlert },
          { publicKey: EMAILJS_PUBLIC_KEY }
        ).catch(() => {});
      }

      setCreating(false);
      setActiveId(docRef.id);
    } catch (err) {
      alert('Error creating tournament: ' + err.message);
    }
  };


  const handleUpdateTournament = async (formData) => {
    if (!editing?.id) return;
    try {
      await updateDoc(doc(db, 'tournaments', editing.id), { ...formData, updatedAt: serverTimestamp() });
      setEditing(null);
    } catch (err) {
      alert('Error updating tournament: ' + err.message);
    }
  };

  const handleDeleteTournament = async (id) => {
    if (!id) return;
    if (!window.confirm('Are you sure you want to permanently delete this tournament?')) return;
    try {
      await deleteDoc(doc(db, 'tournaments', id));
      setEditing(null);
      setActiveId(null);
    } catch (err) {
      alert('Error deleting tournament: ' + err.message);
    }
  };

  const active = list.find((t) => t.id === activeId);
  if (active) {
    if (editing && editing.id === active.id) {
      return <TournamentForm user={user} initial={editing} onSave={handleUpdateTournament} onCancel={() => setEditing(null)} />;
    }
    if (munsifMode) {
      return <LiveScoreboard tournament={active} user={user} userProfile={userProfile} onBack={() => { setMunsifMode(false); setActiveId(null); }} />;
    }
    return isMyOrg(active) ? (
      <TournamentBoard
        tournament={active}
        user={user}
        onBack={() => { setEditing(null); setActiveId(null); }}
        onEdit={(t) => setEditing(t)}
        onDelete={handleDeleteTournament}
      />
    ) : (
      <LiveScoreboard tournament={active} user={user} userProfile={userProfile} onBack={() => setActiveId(null)} />
    );
  }

  const filtered = list.filter((t) => {
    if (view === 'mine') return isMyOrg(t);
    const { isMatchDay, isEnded, matchYear } = getTourneyStatus(t);
    if (view === 'live') return isMatchDay && !isEnded;
    if (view === 'upcoming') return !isMatchDay && !isEnded;
    return isEnded && matchYear === year;
  });

  return (
    <div>
      <TournamentMenuBox
        view={view}
        setView={(v) => { setCreating(false); setEditing(null); setMunsifMode(false); setView(v); }}
        year={year}
        setYear={setYear}
        onOrganise={() => setCreating((c) => !c)}
        myCount={mine.length}
        munsifCount={munsifCount}
        canAccessMunsif={canAccessMunsif}
      />
      {creating && (canOrganise
        ? <TournamentForm user={user} onSave={handleSaveTournament} onCancel={() => setCreating(false)} />
        : <OrganiserRequestForm user={user} onClose={() => setCreating(false)} />
      )}
      {view === 'munsif' ? (
        <MunsifPortalView
          user={user}
          tournaments={list}
          canOrganise={canOrganise || mine.length > 0}
          isMyOrg={isMyOrg}
          onOpenTourney={(id) => { setMunsifMode(true); setActiveId(id); }}
          onRequestOrganise={() => { setView('live'); setCreating(true); }}
        />
      ) : filtered.length === 0 ? (
        <div style={{ padding: '20px', textAlign: 'center', color: '#64748b', background: '#fff', borderRadius: '10px' }}>
          No tournaments found in this tab.
        </div>
      ) : (
        filtered.map((t) => <TournamentCard key={t.id} t={t} onSelect={(item) => { setMunsifMode(false); setActiveId(item.id); }} />)
      )}
    </div>
  );
}
