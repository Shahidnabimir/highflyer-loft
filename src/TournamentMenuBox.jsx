import React from 'react';
import { s } from './styles.js';

export default function TournamentMenuBox({ view, setView, onOrganise, myCount, hasOrganiserRights = false }) {
  const tabs = [
    { id: 'mine', label: `📋 My Tournaments (${myCount})` },
    { id: 'live', label: '🔴 Live' },
    { id: 'upcoming', label: '📅 Upcoming' },
    { id: 'completed', label: '🏆 Completed' }
  ];

  const pill = (active) => ({
    flex: '1 1 22%', padding: '8px 4px', borderRadius: '8px', border: 'none', cursor: 'pointer',
    fontWeight: 'bold', fontSize: '11px',
    background: active ? '#16a34a' : '#e2e8f0', color: active ? '#fff' : '#1e293b'
  });

  return (
    <div style={{ ...s.card, padding: '14px', marginBottom: '12px' }}>
      <div style={{ ...s.row, justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '6px' }}>
        <strong style={{ fontSize: '16px', color: '#0f172a' }}>🏆 Tournament Hub</strong>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <button
            type="button"
            style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #1e3a8a', background: view === 'munsif' ? '#1e3a8a' : '#eff6ff', color: view === 'munsif' ? '#fff' : '#1e3a8a', fontWeight: 800, fontSize: '11px', cursor: 'pointer' }}
            onClick={() => setView(view === 'munsif' ? 'live' : 'munsif')}
          >
            🛡️ Munsif Portal
          </button>
          {hasOrganiserRights && (
            <button
              type="button"
              style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #d97706', background: view === 'home_entry' ? '#d97706' : '#fffbeb', color: view === 'home_entry' ? '#fff' : '#b45309', fontWeight: 800, fontSize: '11px', cursor: 'pointer' }}
              onClick={() => setView(view === 'home_entry' ? 'live' : 'home_entry')}
            >
              🏠 Home Entry
            </button>
          )}
          <button type="button" style={{ ...s.greenBtn, padding: '6px 12px', fontSize: '11px' }} onClick={onOrganise}>
            + Organise
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        {tabs.map((t) => (
          <button key={t.id} type="button" style={pill(view === t.id)} onClick={() => setView(t.id)}>{t.label}</button>
        ))}
      </div>
    </div>
  );
}
