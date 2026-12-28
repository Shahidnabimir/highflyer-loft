import React, { useState, useEffect } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus } from './tournamentUtils.js';
import TournamentCard from './TournamentCard.jsx';
import LiveScoreboard from './LiveScoreboard.jsx';
import CompletedFilterBar from './CompletedFilterBar.jsx';

export default function PublicScoreboard({ initialId, db }) {
  const curYear = new Date().getFullYear();
  const [list, setList] = useState([]);
  const [view, setView] = useState('live');
  const [year, setYear] = useState(curYear);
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
  const availableYears = Array.from(new Set([curYear, 2026, 2025, 2024, 2023, ...list.map((t) => getTourneyStatus(t).matchYear)])).sort((a, b) => a - b);
  const qStr = searchQuery.trim().toLowerCase();

  const filtered = list.filter((t) => {
    const { isMatchDay, isEnded, matchYear } = getTourneyStatus(t);
    if (view === 'live') return isMatchDay && !isEnded;
    if (view === 'upcoming') return !isMatchDay && !isEnded;
    if (!isEnded || matchYear !== year) return false;
    if (!qStr) return true;
    return (t.name || '').toLowerCase().includes(qStr) || (t.lofts || []).some((l) => (l.loftName || '').toLowerCase().includes(qStr) || (l.ustad || '').toLowerCase().includes(qStr));
  });

  const tabBtn = (id) => ({
    flex: 1, padding: '10px 6px', borderRadius: '8px', border: 'none', cursor: 'pointer',
    fontWeight: 'bold', fontSize: '12px', background: view === id ? '#16a34a' : '#e2e8f0',
    color: view === id ? '#fff' : '#1e293b'
  });

  return (
    <div style={s.pageBg}>
      <header style={{ background: '#064e3b', color: '#fff', padding: '12px 16px' }}>
        <div style={{ maxWidth: 960, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
          <strong style={{ fontSize: 15 }}>🕊️ High-Flyer Loft — Live Scoreboard</strong>
          <button type="button" onClick={goApp} style={{ ...s.greenBtn, width: 'auto', padding: '6px 12px', fontSize: 12 }}>Loft Login</button>
        </div>
      </header>

      <main style={{ maxWidth: 960, margin: '0 auto', padding: '14px 12px' }}>
        {active ? (
          <LiveScoreboard tournament={active} user={null} onBack={() => setActiveId(null)} />
        ) : (
          <>
            <div style={{ ...s.card, background: '#f0fdf4', borderLeft: '4px solid #16a34a', fontSize: '12px', color: '#14532d', marginBottom: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span>🕊️ <strong>Want to manage your Breeding Loft, Flying Records, or Organise Tournaments?</strong></span>
              <button type="button" onClick={goApp} style={{ ...s.greenBtn, width: 'auto', padding: '6px 12px', fontSize: '11.5px' }}>Open Full Loft App →</button>
            </div>

            <div style={{ ...s.card, display: 'flex', gap: 6, marginBottom: 12 }}>
              <button type="button" style={tabBtn('live')} onClick={() => { setSearchQuery(''); setView('live'); }}>🔴 Live Tournament</button>
              <button type="button" style={tabBtn('upcoming')} onClick={() => { setSearchQuery(''); setView('upcoming'); }}>📅 Upcoming</button>
              <button type="button" style={tabBtn('completed')} onClick={() => setView('completed')}>🏆 Completed</button>
            </div>

            {view === 'completed' && <CompletedFilterBar year={year} setYear={setYear} searchQuery={searchQuery} setSearchQuery={setSearchQuery} years={availableYears} />}
            {loading && <div style={{ ...s.card, textAlign: 'center' }}>Loading Tournaments...</div>}
            {!loading && filtered.length === 0 && <div style={{ ...s.card, textAlign: 'center', color: '#64748b' }}>No {view} tournaments found.</div>}
            {!loading && filtered.map((t) => <TournamentCard key={t.id} t={t} onSelect={(item) => setActiveId(item.id)} />)}
          </>
        )}
      </main>
    </div>
  );
}
