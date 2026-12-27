import React, { useState, useEffect } from 'react';
import { getFirestore, collection, onSnapshot, query, orderBy, doc, deleteDoc } from 'firebase/firestore';
import { s } from './styles.js';
import { getTourneyStatus } from './tournamentUtils.js';
import TournamentForm from './TournamentForm.jsx';
import TournamentBoard from './TournamentBoard.jsx';

export default function TournamentDashboard({ user, userProfile }) {
  const db = getFirestore();
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingTourney, setEditingTourney] = useState(null);

  useEffect(() => {
    const q = query(collection(db, 'tournaments'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setTournaments(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, () => setLoading(false));
    return () => unsub();
  }, [db]);

  const activeTourney = tournaments.find((t) => t.id === selectedId) || null;

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to permanently delete this tournament?')) return;
    await deleteDoc(doc(db, 'tournaments', id));
    if (selectedId === id) setSelectedId(null);
  };

  if (showForm || editingTourney) {
    return (
      <TournamentForm
        existingTournament={editingTourney}
        onSaved={() => { setShowForm(false); setEditingTourney(null); }}
        onCancel={() => { setShowForm(false); setEditingTourney(null); }}
      />
    );
  }

  if (activeTourney) {
    return (
      <TournamentBoard
        tournament={activeTourney}
        user={user}
        onBack={() => setSelectedId(null)}
        onEdit={(t) => setEditingTourney(t)}
        onDelete={handleDelete}
      />
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '8px', flexWrap: 'wrap' }}>
        <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 900, color: '#064e3b' }}>🏆 Live &amp; Upcoming Tournaments</h3>
        <button type="button" style={{ ...s.greenBtn, width: 'auto', padding: '9px 14px', fontSize: '12px' }} onClick={() => setShowForm(true)}>
          + Organise Tournament
        </button>
      </div>

      {loading ? (
        <div style={{ ...s.card, textAlign: 'center', color: '#475569' }}>Loading tournaments...</div>
      ) : tournaments.length === 0 ? (
        <div style={{ ...s.card, textAlign: 'center', color: '#64748b' }}>No tournaments found. Tap <strong>+ Organise Tournament</strong> to create one.</div>
      ) : (
        tournaments.map((t) => {
          const { badge, isEnded } = getTourneyStatus(t);
          const tot = Number(t.totalBirds || t.birdsCount) || 7;
          const cnt = Math.min(Number(t.countedBirds) || tot, tot);
          return (
            <div key={t.id} onClick={() => setSelectedId(t.id)} style={{ ...s.card, cursor: 'pointer', borderLeft: '5px solid #dc2626', marginBottom: '10px', color: '#0f172a' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <strong style={{ fontSize: '16px', color: '#dc2626', textTransform: 'uppercase' }}>{t.name}</strong>
                <span style={{ padding: '3px 9px', borderRadius: '10px', fontSize: '10px', fontWeight: 800, background: isEnded ? '#1e293b' : '#16a34a', color: '#fff' }}>{badge}</span>
              </div>
              {t.underRules && <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#065f46', marginTop: '2px' }}>📜 Under Rules: {t.underRules}</div>}
              <div style={{ fontSize: '12px', color: '#334155', marginTop: '4px' }}>
                📅 {t.matchDate} | 🕊️ {(t.lofts || []).length} Lofts | 🦅 {tot} Birds (Best {cnt}) | 💰 Fee: ₹{t.feePerLoft || '0'}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
