import React from 'react';
import { s } from './styles.js';

export default function TournamentMenuBox({ view, setView, year, setYear, onOrganise, myCount }) {
  const years = Array.from({ length: 5 }, (_, i) => 2024 + i);
  const currentIdx = Math.max(0, years.indexOf(year));
  const tabs = [
    { id: 'mine', label: `📋 My Tournaments (${myCount})` },
    { id: 'live', label: '🔴 Live' },
    { id: 'upcoming', label: '📅 Upcoming' },
    { id: 'completed', label: '🏆 Completed' }
  ];

  const copyUniversalLink = () => {
    const link = `${window.location.origin}/?scores=1`;
    navigator.clipboard?.writeText(`🕊️ High-Flyer Loft — Live, Ongoing & Completed Tournaments (No Login Needed):\n${link}`);
    alert('Universal Public Scoreboard link copied! Share it on WhatsApp for all viewers.');
  };

  const pill = (active) => ({
    flex: '1 1 22%', padding: '8px 4px', borderRadius: '8px', border: 'none', cursor: 'pointer',
    fontWeight: 'bold', fontSize: '11px',
    background: active ? '#16a34a' : '#e2e8f0', color: active ? '#fff' : '#1e293b'
  });

  return (
    <div style={{ ...s.card, padding: '14px', marginBottom: '14px' }}>
      <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '6px' }}>
        <strong style={{ fontSize: '16px' }}>🏆 Tournament Hub</strong>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button type="button" style={{ ...s.darkBtn, padding: '6px 10px', fontSize: '11px' }} onClick={copyUniversalLink}>📲 Public Link</button>
          <button type="button" style={{ ...s.greenBtn, padding: '6px 10px', fontSize: '11px' }} onClick={onOrganise}>+ Organise</button>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        {tabs.map((t) => (
          <button key={t.id} style={pill(view === t.id)} onClick={() => setView(t.id)}>{t.label}</button>
        ))}
      </div>

      {view === 'completed' && (
        <div style={{ ...s.row, alignItems: 'center', gap: '10px', marginTop: '12px', paddingTop: '10px', borderTop: '1px solid #e2e8f0' }}>
          <span style={{ fontSize: '12px', fontWeight: 'bold', minWidth: '75px' }}>Year: {year}</span>
          <input type="range" min={0} max={years.length - 1} value={currentIdx} onChange={(e) => setYear(years[Number(e.target.value)])} style={{ flex: 1, accentColor: '#16a34a', cursor: 'pointer' }} />
        </div>
      )}
    </div>
  );
}
