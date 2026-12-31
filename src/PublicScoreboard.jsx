import React, { useState, useEffect } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus, getReleaseStatus } from './tournamentUtils.js';
import BroadcastHeader from './BroadcastHeader.jsx';
import TournamentCard from './TournamentCard.jsx';
import LiveScoreboard from './LiveScoreboard.jsx';

const isTournamentDone = (t) => {
  const { isEnded } = getTourneyStatus(t);
  if (isEnded) return true;
  const endStr = t.matchEndDate || t.matchDate || '';
  const todayStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  if (endStr && todayStr < endStr) return false;
  const activeLofts = (t.lofts || []).filter((l) => !getReleaseStatus(t, l).isCancelled && !(l.rescheduledDate && !l.birdsLocked));
  return activeLofts.length > 0 && activeLofts.every((l) => Boolean(l.birdsLocked));
};


export default function PublicScoreboard({ initialId, db }) {
  const [list, setList] = useState([]);
  const [view, setView] = useState('live');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeId, setActiveId] = useState(initialId || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return onSnapshot(collection(db, 'tournaments'), (snap) => {
      setList(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [db]);

  const goApp = () => { window.location.href = window.location.origin; };
  const active = list.find((t) => t.id === activeId);
  const qStr = searchQuery.trim().toLowerCase();

  const counts = list.reduce(
    (acc, t) => {
      const done = isTournamentDone(t);
      const { isMatchDay } = getTourneyStatus(t);
      if (done) acc.completed += 1;
      else if (isMatchDay) acc.live += 1;
      else acc.upcoming += 1;
      return acc;
    },
    { live: 0, upcoming: 0, completed: 0 }
  );

  const filtered = list.filter((t) => {
    const done = isTournamentDone(t);
    const { isMatchDay, matchYear } = getTourneyStatus(t);
    if (view === 'live' && (done || !isMatchDay)) return false;
    if (view === 'upcoming' && (done || isMatchDay)) return false;
    if (view === 'completed' && !done) return false;

    if (!qStr) return true;
    const matchName = (t.name || '').toLowerCase().includes(qStr);
    const matchRules = (t.underRules || '').toLowerCase().includes(qStr);
    const matchOrg = [t.organiser, t.organiser2].some((o) => (o || '').toLowerCase().includes(qStr));
    const matchDate = `${matchYear || ''} ${t.matchDate || t.startDate || ''}`.toLowerCase().includes(qStr);
    const matchLoft = (t.lofts || []).some((l) => (l.loftName || '').toLowerCase().includes(qStr) || (l.ustad || '').toLowerCase().includes(qStr));
    return matchName || matchRules || matchOrg || matchDate || matchLoft;
  });

  const tabBtn = (id) => ({
    flex: 1, padding: '10px 8px', borderRadius: '9px', border: view === id ? '1.5px solid #f59e0b' : '1px solid transparent', cursor: 'pointer',
    fontWeight: 800, fontSize: '12px', transition: 'all 0.2s',
    background: view === id ? 'linear-gradient(135deg, #022c22 0%, #064e3b 100%)' : 'transparent',
    color: view === id ? '#fbbf24' : '#334155',
  });

  return (
    <div style={{ ...s.pageBg, background: '#f1f5f9', minHeight: '100vh', fontFamily: "'Inter', 'Segoe UI', Roboto, sans-serif" }}>
      <BroadcastHeader onLogin={goApp} />

      <main style={{ maxWidth: '1080px', margin: '0 auto', padding: '14px 12px' }}>
        {active ? (
          <LiveScoreboard tournament={active} user={null} onBack={() => setActiveId(null)} />
        ) : (
          <>
            {/* Segmented Tab Switcher + Global Search */}
            <div style={{ background: '#ffffff', borderRadius: '14px', padding: '10px', border: '1px solid #cbd5e1', boxShadow: '0 4px 12px rgba(15, 23, 42, 0.05)', marginBottom: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', gap: '6px', background: '#e2e8f0', padding: '4px', borderRadius: '11px' }}>
                <button type="button" style={tabBtn('live')} onClick={() => setView('live')}>🔴 Live ({counts.live})</button>
                <button type="button" style={tabBtn('upcoming')} onClick={() => setView('upcoming')}>📅 Upcoming ({counts.upcoming})</button>
                <button type="button" style={tabBtn('completed')} onClick={() => setView('completed')}>🏆 Completed ({counts.completed})</button>
              </div>

              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`🔍 Search ${view} tournaments, council, organizer, loft, or year...`}
                  style={{ width: '100%', boxSizing: 'border-box', padding: '9px 34px 9px 12px', borderRadius: '9px', border: '1.5px solid #cbd5e1', fontSize: '12.5px', fontWeight: 600, color: '#0f172a', background: '#f8fafc', outline: 'none' }}
                />
                {searchQuery && (
                  <button type="button" onClick={() => setSearchQuery('')} style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', border: 'none', background: '#cbd5e1', color: '#0f172a', borderRadius: '50%', width: '20px', height: '20px', fontSize: '11px', fontWeight: 900, cursor: 'pointer' }}>
                    ✕
                  </button>
                )}
              </div>
            </div>

            {loading && <div style={{ ...s.card, textAlign: 'center', fontWeight: 700, color: '#064e3b' }}>🕊️ Loading Live Telemetry...</div>}
            {!loading && filtered.length === 0 && (
              <div style={{ ...s.card, textAlign: 'center', color: '#64748b', padding: '24px' }}>
                No {view} tournaments found{searchQuery ? ` matching "${searchQuery}"` : ''}.
              </div>
            )}
            {!loading && filtered.map((t) => <TournamentCard key={t.id} t={t} onSelect={(item) => setActiveId(item.id)} />)}
          </>
        )}
      </main>
    </div>
  );
}
