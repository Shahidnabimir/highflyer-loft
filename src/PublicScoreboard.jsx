import React, { useState, useEffect } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus } from './tournamentUtils.js';
import TournamentCard from './TournamentCard.jsx';
import LiveScoreboard from './LiveScoreboard.jsx';
import CompletedFilterBar from './CompletedFilterBar.jsx';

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

  const filtered = list.filter((t) => {
    const { isMatchDay, isEnded, matchYear } = getTourneyStatus(t);
    if (view === 'live') return isMatchDay && !isEnded;
    if (view === 'upcoming') return !isMatchDay && !isEnded;
    if (!isEnded) return false;
    if (!qStr) return true;
    const matchName = (t.name || '').toLowerCase().includes(qStr);
    const matchYearStr = String(matchYear || '').includes(qStr);
    const matchDateStr = String(t.matchDate || t.startDate || '').toLowerCase().includes(qStr);
    const matchLoft = (t.lofts || []).some((l) => (l.loftName || '').toLowerCase().includes(qStr) || (l.ustad || '').toLowerCase().includes(qStr));
    return matchName || matchYearStr || matchDateStr || matchLoft;
  });

  const tabBtn = (id) => ({
    flex: 1, padding: '10px 6px', borderRadius: '8px', border: view === id ? '1.5px solid #f59e0b' : 'none', cursor: 'pointer',
    fontWeight: 800, fontSize: '12px',
    background: view === id ? 'linear-gradient(135deg, #022c22 0%, #064e3b 100%)' : '#e2e8f0',
    color: view === id ? '#fbbf24' : '#1e293b'
  });

  return (
    <div style={s.pageBg}>
      <header style={{ background: 'linear-gradient(90deg, #022c22 0%, #064e3b 100%)', borderBottom: '2px solid #f59e0b', color: '#fff', padding: '12px 16px' }}>
        <div style={{ maxWidth: 960, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
          <strong style={{ fontSize: 15, color: '#fbbf24' }}>🕊️ High-Flyer Loft — Live Scoreboard</strong>
          <button type="button" onClick={goApp} style={{ ...s.greenBtn, width: 'auto', padding: '6px 14px', fontSize: '12px', fontWeight: 800 }}>Loft Login</button>
        </div>
      </header>

      <main style={{ maxWidth: 960, margin: '0 auto', padding: '14px 12px' }}>
        {active ? (
          <LiveScoreboard tournament={active} user={null} onBack={() => setActiveId(null)} />
        ) : (
          <>
            <div style={{ ...s.card, display: 'flex', gap: 6, marginBottom: 12 }}>
              <button type="button" style={tabBtn('live')} onClick={() => { setSearchQuery(''); setView('live'); }}>🔴 Live Tournament</button>
              <button type="button" style={tabBtn('upcoming')} onClick={() => { setSearchQuery(''); setView('upcoming'); }}>📅 Upcoming</button>
              <button type="button" style={tabBtn('completed')} onClick={() => setView('completed')}>🏆 Completed</button>
            </div>

            {view === 'completed' && <CompletedFilterBar searchQuery={searchQuery} setSearchQuery={setSearchQuery} />}
            {loading && <div style={{ ...s.card, textAlign: 'center' }}>Loading Tournaments...</div>}
            {!loading && filtered.length === 0 && <div style={{ ...s.card, textAlign: 'center', color: '#64748b' }}>No {view} tournaments found.</div>}
            {!loading && filtered.map((t) => <TournamentCard key={t.id} t={t} onSelect={(item) => setActiveId(item.id)} />)}
          </>
        )}
      </main>
    </div>
  );
}
